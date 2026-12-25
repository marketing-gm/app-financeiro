import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";

// Migration 0031: consórcio. Antes da contemplação o saldo é compromisso e
// não entra nos passivos; depois, passa a contar como dívida.

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

const CLIENT = "client-f23";

let userId: string;
let workspaceId: string;

async function createUser(email: string) {
  const {
    rows: [user],
  } = await pool!.query(
    `insert into auth.users (email) values ($1) returning id`,
    [email]
  );
  const {
    rows: [ws],
  } = await pool!.query(`select id from workspaces where owner_id = $1`, [
    user.id,
  ]);
  return [user.id as string, ws.id as string];
}

async function claims(
  c: PoolClient,
  payload: Record<string, unknown>,
  headers: Record<string, string> = {}
) {
  await c.query(
    `select set_config('request.jwt.claims', $1, true),
            set_config('request.headers', $2, true)`,
    [JSON.stringify(payload), JSON.stringify(headers)]
  );
}

const asPerson = (c: PoolClient, user = userId) => claims(c, { sub: user });

async function asAi(c: PoolClient, client = CLIENT, user = userId) {
  const action = randomUUID();
  await claims(
    c,
    { sub: user, client_id: client },
    { "x-ai-action": action, "x-ai-tool": "teste" }
  );
  return action;
}

async function scenario(fn: (client: PoolClient) => Promise<void>) {
  const client = await pool!.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await asPerson(client);
    await fn(client);
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
}

async function refused(c: PoolClient, sql: string, params: unknown[] = []) {
  await c.query("savepoint s");
  try {
    const result = await c.query(sql, params);
    await c.query("release savepoint s");
    return result.rowCount === 0 ? "nada" : "aceito";
  } catch (error) {
    await c.query("rollback to savepoint s");
    return (error as Error).message;
  }
}

async function one(c: PoolClient, sql: string, params: unknown[] = []) {
  return (await c.query(sql, params)).rows[0];
}

const undo = (c: PoolClient, action: string) =>
  refused(c, `select undo_ai_action($1)`, [action]);

// Uma ação completa da IA, depois volta a agir a pessoa.
async function aiDoes(c: PoolClient, fn: () => Promise<unknown>) {
  const action = await asAi(c);
  await fn();
  await c.query(`select seal_ai_action($1, 'teste')`, [action]);
  await asPerson(c);
  return action;
}

const newLiability = async (c: PoolClient, kind: string, balance: string) =>
  (
    await one(
      c,
      `insert into liabilities (workspace_id, kind, name, purpose_classification,
         original_amount, current_balance, created_by)
       values ($1, $2, 'Carta', 'investment', $3, $3, $4) returning id`,
      [workspaceId, kind, balance, userId]
    )
  ).id as string;

const liabilitiesTotal = async (c: PoolClient) =>
  (
    await one(c, `select total_liabilities from net_worth_current($1)`, [
      workspaceId,
    ])
  ).total_liabilities;

describe.skipIf(!databaseUrl)("Consórcio", () => {
  beforeAll(async () => {
    [userId, workspaceId] = await createUser("owner-f23@teste.com");
    await pool!.query(
      `insert into ai_connections
         (user_id, workspace_id, client_id, client_name, can_write)
       values ($1, $2, $3, 'Muse', true)`,
      [userId, workspaceId, CLIENT]
    );
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("só pesa nos passivos depois da contemplação", async () => {
    await scenario(async (c) => {
      await newLiability(c, "debt", "1000.00");
      const consortium = await newLiability(c, "consortium", "50000.00");
      expect(await liabilitiesTotal(c)).toBe("1000.00");
      await c.query(
        `update liabilities set contemplated_at = '2027-05-10' where id = $1`,
        [consortium]
      );
      expect(await liabilitiesTotal(c)).toBe("51000.00");
      await c.query(
        `update liabilities set contemplated_at = null where id = $1`,
        [consortium]
      );
      expect(await liabilitiesTotal(c)).toBe("1000.00");
    });
  });

  it("dívida comum não tem contemplação", async () => {
    await scenario(async (c) => {
      const debt = await newLiability(c, "debt", "1000.00");
      expect(
        await refused(
          c,
          `update liabilities set contemplated_at = '2027-05-10' where id = $1`,
          [debt]
        )
      ).toMatch(/contemplated_only_consortium/);
      expect(
        await refused(
          c,
          `update liabilities set kind = 'outro' where id = $1`,
          [debt]
        )
      ).toMatch(/check/);
    });
  });

  it("a IA marca a contemplação e o desfazer volta ao compromisso", async () => {
    await scenario(async (c) => {
      const consortium = await newLiability(c, "consortium", "50000.00");
      const action = await aiDoes(c, () =>
        c.query(
          `update liabilities set contemplated_at = '2027-05-10' where id = $1`,
          [consortium]
        )
      );
      expect(await liabilitiesTotal(c)).toBe("50000.00");
      expect(await undo(c, action)).toBe("aceito");
      expect(await liabilitiesTotal(c)).toBe("0.00");
    });
  });
});
