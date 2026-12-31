import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";

// Migration 0035: compromissos do período (despesas previstas + parcelas de
// dívidas, financiamentos e consórcios). Só leitura, isolada por espaço.

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

let owner: string;
let ownerWs: string;
let stranger: string;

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

async function scenario(
  user: string,
  fn: (client: PoolClient) => Promise<void>
) {
  const client = await pool!.connect();
  try {
    await client.query("begin");
    await client.query("set local role authenticated");
    await client.query(
      `select set_config('request.jwt.claims', $1, true),
              set_config('request.headers', '{}', true)`,
      [JSON.stringify({ sub: user })]
    );
    await fn(client);
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
}

async function add(
  nature: string,
  status: string,
  planned: string,
  month: string,
  extra: { actual?: string; closedByPayoff?: boolean; project?: boolean } = {}
) {
  await pool!.query(
    `insert into transactions
       (workspace_id, nature, description, status, planned_amount,
        actual_amount, competence_month, due_date, purpose_classification,
        closed_by_payoff)
     values ($1, $2::transaction_nature, 'x', $3, $4, $5, $6, $6,
             case when $2::transaction_nature in ('debt_payment', 'consumer_financing')
                  then 'personal_consumption'::purpose_classification end,
             $7)`,
    [
      ownerWs,
      nature,
      status,
      planned,
      extra.actual ?? null,
      month,
      extra.closedByPayoff ?? false,
    ]
  );
}

const range = [`2026-12-01`, `2026-12-01`];

describe.skipIf(!databaseUrl)(
  "Compromissos do período (migration 0035)",
  () => {
    beforeAll(async () => {
      [owner, ownerWs] = await createUser("compromissos-a@teste.com");
      [stranger] = await createUser("compromissos-b@teste.com");

      // Dezembro: despesas, parcelas abertas, paga e parcial.
      await add("consumer_expense", "planned", "500.00", "2026-12-01");
      await add("consumer_expense", "canceled", "999.00", "2026-12-01");
      await add("debt_payment", "pending", "1200.00", "2026-12-01"); // consórcio
      await add("debt_payment", "realized", "400.00", "2026-12-01", {
        actual: "400.00",
      });
      await add("debt_payment", "partially_realized", "300.00", "2026-12-01", {
        actual: "100.00",
      });
      await add("debt_payment", "canceled", "777.00", "2026-12-01");
      await add("debt_payment", "planned", "555.00", "2026-12-01", {
        closedByPayoff: true,
      });
      // Outro mês: não entra em dezembro; atrasada de novembro conta à parte.
      await add("debt_payment", "planned", "250.00", "2027-01-01");
      await add("debt_payment", "overdue", "850.00", "2026-11-01");
      await add("debt_payment", "realized", "100.00", "2026-11-01", {
        actual: "100.00",
      });
    });

    afterAll(async () => {
      await pool?.query(`delete from transactions where workspace_id = $1`, [
        ownerWs,
      ]);
      await pool?.end();
    });

    it("soma despesas e parcelas do mês, sem cancelados nem quitadas", async () => {
      await scenario(owner, async (c) => {
        const { rows } = await c.query(
          `select * from commitments_summary($1, $2, $3)`,
          [ownerWs, ...range]
        );
        expect(rows[0]).toEqual({
          expenses_planned: "500.00",
          installments_planned: "1900.00", // 1200 + 400 + 300
          installments_paid: "500.00", // 400 + 100
          installments_open_count: 2,
          installments_open_amount: "1400.00", // 1200 + (300 - 100)
          installments_late_count: 1,
          installments_late_amount: "850.00",
        });
      });
    });

    it("parcelas atrasadas só contam as de meses anteriores ao período", async () => {
      await scenario(owner, async (c) => {
        const { rows } = await c.query(
          `select installments_late_count, installments_open_count
           from commitments_summary($1, '2026-11-01', '2026-11-01')`,
          [ownerWs]
        );
        // Em novembro a atrasada é do próprio período (aberta), não "anterior".
        expect(rows[0]).toEqual({
          installments_late_count: 0,
          installments_open_count: 1,
        });
      });
    });

    it("outra pessoa não enxerga os compromissos do espaço", async () => {
      await scenario(stranger, async (c) => {
        const { rows } = await c.query(
          `select * from commitments_summary($1, $2, $3)`,
          [ownerWs, ...range]
        );
        expect(rows[0].expenses_planned).toBe("0.00");
        expect(rows[0].installments_planned).toBe("0.00");
        expect(rows[0].installments_open_count).toBe(0);
      });
    });

    it("visitante sem login não executa a função", async () => {
      const client = await pool!.connect();
      try {
        await client.query("begin");
        await client.query("set local role anon");
        await expect(
          client.query(`select * from commitments_summary($1, $2, $3)`, [
            ownerWs,
            ...range,
          ])
        ).rejects.toThrow(/permission denied/);
      } finally {
        await client.query("rollback").catch(() => {});
        client.release();
      }
    });
  }
);
