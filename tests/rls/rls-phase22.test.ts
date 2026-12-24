import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";

// Pagar mais numa conta que já foi paga: os pagamentos somam, o planejado
// fica e o desfazer da IA devolve o estado de antes.

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

const CLIENT = "client-f22";
const READER = "client-f22-leitura";

let userId: string;
let workspaceId: string;
let categoryId: string;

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

const newPaidExpense = async (c: PoolClient, planned: string, paid: string) =>
  (
    await one(
      c,
      `insert into transactions (workspace_id, nature, description, category_id,
         planned_amount, actual_amount, competence_month, due_date,
         realized_date, status, created_by)
       values ($1, 'consumer_expense', 'Uber', $2, $3, $4, '2027-03-01',
         '2027-03-10', '2027-03-10', 'realized', $5) returning id`,
      [workspaceId, categoryId, planned, paid, userId]
    )
  ).id as string;

const state = (c: PoolClient, id: string) =>
  one(
    c,
    `select status, actual_amount, planned_amount,
            (select count(*)::int from transaction_installments
              where transaction_id = $1) as parts
       from transactions where id = $1`,
    [id]
  );

// O mesmo que a ação do servidor faz (addPaymentToPaid).
async function payMore(
  c: PoolClient,
  id: string,
  extra: string,
  hadParts: boolean,
  already: string
) {
  if (!hadParts) {
    await c.query(
      `insert into transaction_installments
         (workspace_id, transaction_id, amount, paid_at, created_by)
       values ($1, $2, $3, '2027-03-10', $4)`,
      [workspaceId, id, already, userId]
    );
  }
  await c.query(
    `insert into transaction_installments
       (workspace_id, transaction_id, amount, paid_at, created_by)
     values ($1, $2, $3, '2027-03-15', $4)`,
    [workspaceId, id, extra, userId]
  );
  await c.query(`update transactions set status = 'realized' where id = $1`, [
    id,
  ]);
}

describe.skipIf(!databaseUrl)("Pagar mais numa conta já paga", () => {
  beforeAll(async () => {
    [userId, workspaceId] = await createUser("owner-f22@teste.com");
    categoryId = (
      await pool!.query(
        `select id from categories where workspace_id = $1 and kind = 'expense'
          limit 1`,
        [workspaceId]
      )
    ).rows[0].id;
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

  it("soma o pagamento a mais, mantém pago e o planejado", async () => {
    await scenario(async (c) => {
      const id = await newPaidExpense(c, "20.00", "20.00");
      await payMore(c, id, "15.00", false, "20.00");
      expect(await state(c, id)).toMatchObject({
        status: "realized",
        actual_amount: "35.00",
        planned_amount: "20.00",
        parts: 2,
      });
      await payMore(c, id, "5.00", true, "0");
      expect(await state(c, id)).toMatchObject({
        status: "realized",
        actual_amount: "40.00",
        parts: 3,
      });
    });
  });

  it("pago abaixo do planejado continua pago ao pagar mais", async () => {
    await scenario(async (c) => {
      const id = await newPaidExpense(c, "100.00", "60.00");
      await payMore(c, id, "10.00", false, "60.00");
      expect(await state(c, id)).toMatchObject({
        status: "realized",
        actual_amount: "70.00",
        planned_amount: "100.00",
      });
    });
  });

  it("a IA paga a mais e o desfazer devolve o estado de antes", async () => {
    await scenario(async (c) => {
      const id = await newPaidExpense(c, "20.00", "20.00");
      const action = await aiDoes(c, () =>
        payMore(c, id, "15.00", false, "20.00")
      );
      expect(await state(c, id)).toMatchObject({
        status: "realized",
        actual_amount: "35.00",
      });
      expect(await undo(c, action)).toBe("aceito");
      const back = await state(c, id);
      expect(back).toMatchObject({
        status: "realized",
        actual_amount: "20.00",
        planned_amount: "20.00",
        parts: 0,
      });
    });
  });
});
