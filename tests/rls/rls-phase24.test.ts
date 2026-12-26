import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";

// Migration 0033: onboarding obrigatório. Conta nova entra com o onboarding
// pendente; a pessoa só mexe no próprio estado e o campo é sempre um objeto.

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

let userA: string;
let userB: string;

async function createUser(email: string) {
  const {
    rows: [user],
  } = await pool!.query(
    `insert into auth.users (email) values ($1) returning id`,
    [email]
  );
  return user.id as string;
}

async function as(c: PoolClient, user: string) {
  await c.query(
    `select set_config('request.jwt.claims', $1, true),
            set_config('request.headers', '{}', true)`,
    [JSON.stringify({ sub: user })]
  );
}

async function scenario(
  user: string,
  fn: (client: PoolClient) => Promise<void>
) {
  const client = await pool!.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await as(client, user);
    await fn(client);
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
}

describe.skipIf(!databaseUrl)("Onboarding (migration 0033)", () => {
  beforeAll(async () => {
    userA = await createUser("onb-a@teste.com");
    userB = await createUser("onb-b@teste.com");
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("conta nova nasce com o onboarding pendente", async () => {
    await scenario(userA, async (c) => {
      const { rows } = await c.query(
        `select onboarding_completed_at, onboarding from user_preferences`
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].onboarding_completed_at).toBeNull();
      expect(rows[0].onboarding).toEqual({});
    });
  });

  it("a pessoa guarda o passo e conclui o próprio onboarding", async () => {
    await scenario(userA, async (c) => {
      await c.query(
        `update user_preferences set onboarding = $1 where user_id = $2`,
        [JSON.stringify({ step: "contas", members: "solo" }), userA]
      );
      const done = await c.query(
        `update user_preferences set onboarding_completed_at = now()
          where user_id = $1`,
        [userA]
      );
      expect(done.rowCount).toBe(1);
      const { rows } = await c.query(
        `select onboarding_completed_at, onboarding from user_preferences`
      );
      expect(rows[0].onboarding_completed_at).not.toBeNull();
      expect(rows[0].onboarding).toEqual({ step: "contas", members: "solo" });
    });
  });

  it("ninguém mexe no onboarding de outra pessoa", async () => {
    await scenario(userA, async (c) => {
      const result = await c.query(
        `update user_preferences set onboarding_completed_at = now()
          where user_id = $1`,
        [userB]
      );
      expect(result.rowCount).toBe(0);
      const { rows } = await c.query(
        `select user_id from user_preferences where user_id = $1`,
        [userB]
      );
      expect(rows).toHaveLength(0);
    });
    const { rows } = await pool!.query(
      `select onboarding_completed_at from user_preferences where user_id = $1`,
      [userB]
    );
    expect(rows[0].onboarding_completed_at).toBeNull();
  });

  it("o estado guardado é sempre um objeto", async () => {
    await scenario(userA, async (c) => {
      await c.query("savepoint s");
      await expect(
        c.query(`update user_preferences set onboarding = '[]'::jsonb`)
      ).rejects.toThrow(/check constraint/);
      await c.query("rollback to savepoint s");
    });
  });
});
