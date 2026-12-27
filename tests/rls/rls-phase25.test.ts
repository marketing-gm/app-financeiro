import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";

// Migration 0034: registro de erros do sistema (sininho). Só o administrador
// da plataforma lê e marca como resolvido; ninguém logado grava; o servidor
// (service_role) grava e agrupa erros iguais.

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

let admin: string;
let regular: string;

async function createUser(email: string) {
  const {
    rows: [user],
  } = await pool!.query(
    `insert into auth.users (email) values ($1) returning id`,
    [email]
  );
  return user.id as string;
}

async function scenario(
  role: "authenticated" | "anon" | "service_role",
  user: string | null,
  fn: (client: PoolClient) => Promise<void>
) {
  const client = await pool!.connect();
  try {
    await client.query("begin");
    await client.query(`set local role ${role}`);
    await client.query(
      `select set_config('request.jwt.claims', $1, true),
              set_config('request.headers', '{}', true)`,
      [JSON.stringify(user ? { sub: user } : {})]
    );
    await fn(client);
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
}

async function logOne(c: PoolClient, message = "Error: falha", path = "/x") {
  await c.query(
    `select public.log_error($1, 'server', 'render:/x', $2, 'stack', $3, null)`,
    [`fp-${message}`, message, path]
  );
}

describe.skipIf(!databaseUrl)("Registro de erros (migration 0034)", () => {
  beforeAll(async () => {
    admin = await createUser("erros-admin@teste.com");
    regular = await createUser("erros-comum@teste.com");
    await pool!.query(`insert into platform_admins (user_id) values ($1)`, [
      admin,
    ]);
  });

  afterAll(async () => {
    await pool?.query(`delete from error_events`);
    await pool?.end();
  });

  it("o servidor grava e erros iguais são somados", async () => {
    // Fora de scenario(): precisa confirmar a transação para ler depois.
    const client = await pool!.connect();
    try {
      await client.query("begin");
      await client.query("set local role service_role");
      await logOne(client);
      await logOne(client);
      await logOne(client, "Error: outra");
      await client.query("commit");
    } finally {
      client.release();
    }
    // Lido como dono do banco: o service_role de teste não tem as permissões
    // padrão do Supabase, e o que importa é o que a função gravou.
    const { rows } = await pool!.query(
      `select message, occurrences from error_events order by message`
    );
    expect(rows).toEqual([
      { message: "Error: falha", occurrences: 2 },
      { message: "Error: outra", occurrences: 1 },
    ]);
    await pool!.query(`delete from error_events`);
  });

  it("administrador lê e marca como resolvido", async () => {
    await pool!.query(
      `select public.log_error('fp-adm','server','l','Error: adm',null,null,null)`
    );
    await scenario("authenticated", admin, async (c) => {
      const { rows } = await c.query(
        `select id from error_events where fingerprint = 'fp-adm'`
      );
      expect(rows).toHaveLength(1);
      const done = await c.query(
        `update error_events set resolved_at = now() where id = $1`,
        [rows[0].id]
      );
      expect(done.rowCount).toBe(1);
    });
    await pool!.query(`delete from error_events where fingerprint = 'fp-adm'`);
  });

  it("quem não é administrador não vê nem altera nada", async () => {
    await pool!.query(
      `select public.log_error('fp-x','server','l','Error: x',null,null,null)`
    );
    await scenario("authenticated", regular, async (c) => {
      const { rows } = await c.query(`select id from error_events`);
      expect(rows).toHaveLength(0);
      const update = await c.query(
        `update error_events set resolved_at = now()`
      );
      expect(update.rowCount).toBe(0);
      const { rows: admins } = await c.query(
        `select public.is_platform_admin() as ok`
      );
      expect(admins[0].ok).toBe(false);
    });
    await pool!.query(`delete from error_events where fingerprint = 'fp-x'`);
  });

  it("ninguém logado grava, apaga ou edita o conteúdo", async () => {
    for (const user of [admin, regular]) {
      await scenario("authenticated", user, async (c) => {
        await c.query("savepoint s");
        await expect(
          c.query(
            `insert into error_events (fingerprint, source, location, message)
             values ('f', 'server', 'l', 'm')`
          )
        ).rejects.toThrow(/permission denied/);
        await c.query("rollback to savepoint s");
        await expect(
          c.query(`update error_events set message = 'forjado'`)
        ).rejects.toThrow(/permission denied/);
        await c.query("rollback to savepoint s");
        await expect(c.query(`delete from error_events`)).rejects.toThrow(
          /permission denied/
        );
        await c.query("rollback to savepoint s");
        await expect(
          c.query(
            `select public.log_error('f','server','l','m',null,null,null)`
          )
        ).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("visitante sem login não acessa nada", async () => {
    await scenario("anon", null, async (c) => {
      await c.query("savepoint s");
      await expect(c.query(`select * from error_events`)).rejects.toThrow(
        /permission denied/
      );
      await c.query("rollback to savepoint s");
      await expect(c.query(`select * from platform_admins`)).rejects.toThrow(
        /permission denied/
      );
    });
  });

  it("a lista de administradores não é legível pela API", async () => {
    await scenario("authenticated", admin, async (c) => {
      await expect(c.query(`select * from platform_admins`)).rejects.toThrow(
        /permission denied/
      );
    });
  });

  it("erro que volta a acontecer reabre o que estava resolvido", async () => {
    await pool!.query(
      `select public.log_error('fp-r','server','l','Error: r',null,null,null)`
    );
    await pool!.query(
      `update error_events set resolved_at = now() where fingerprint = 'fp-r'`
    );
    await pool!.query(
      `select public.log_error('fp-r','server','l','Error: r',null,null,null)`
    );
    const { rows } = await pool!.query(
      `select resolved_at, occurrences from error_events where fingerprint = 'fp-r'`
    );
    expect(rows[0].resolved_at).toBeNull();
    expect(rows[0].occurrences).toBe(2);
    await pool!.query(`delete from error_events where fingerprint = 'fp-r'`);
  });

  it("guarda no máximo 500 tipos de erro e descarta o que passou de 90 dias", async () => {
    await pool!.query(
      `insert into error_events (fingerprint, source, location, message, last_seen_at)
       select 'm' || g, 'server', 'l', 'm', now() - (g || ' seconds')::interval
         from generate_series(1, 510) g`
    );
    await pool!.query(
      `insert into error_events (fingerprint, source, location, message, last_seen_at)
       values ('velho', 'server', 'l', 'm', now() - interval '91 days')`
    );
    await pool!.query(
      `select public.log_error('novo','server','l','Error: novo',null,null,null)`
    );
    const { rows } = await pool!.query(
      `select count(*)::int as n,
              bool_or(fingerprint = 'velho') as tem_velho,
              bool_or(fingerprint = 'novo') as tem_novo
         from error_events`
    );
    expect(rows[0].n).toBeLessThanOrEqual(500);
    expect(rows[0].tem_velho).toBe(false);
    expect(rows[0].tem_novo).toBe(true);
    await pool!.query(`delete from error_events`);
  });
});
