import type { Rule502030 } from "@/server/dashboard/queries";
import { formatBRL } from "@/lib/finance/money";

type Tone = "ok" | "warn" | "bad";

const PILL_CLASS: Record<Tone, string> = {
  ok: "bg-success/15 text-success",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  bad: "bg-destructive/15 text-destructive",
};

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Anel de progresso: o círculo inteiro é a meta da faixa (50%, 20% ou 30%).
// Anel completo = limite atingido (ou mínimo cumprido); só passar do limite
// pinta de vermelho. O desenho é só visual; os status vêm do banco.
function Ring({
  pct,
  target,
  stroke,
  over,
  label,
}: {
  pct: number;
  target: number;
  stroke: string;
  over: boolean;
  label: string;
}) {
  const fraction = Math.max(0, Math.min(1, pct / target));
  return (
    <div className="relative aspect-square w-full max-w-32 shrink-0">
      <svg
        viewBox="0 0 100 100"
        className="size-full -rotate-90"
        role="img"
        aria-label={label}
      >
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          className="stroke-muted"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          className={over ? "stroke-destructive" : stroke}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl leading-none font-semibold tabular-nums">
          {pct.toLocaleString("pt-BR")}%
        </span>
        <span className="text-muted-foreground mt-1 text-[11px]">da renda</span>
      </div>
    </div>
  );
}

// Três anéis, um por faixa da regra. Regra do 100%: exatamente no limite =
// atingido; só acima = ultrapassado.
export function Rule502030({ rule }: { rule: Rule502030 }) {
  const items = [
    {
      label: "Despesas",
      hint: "Limite de 50%",
      target: 50,
      amount: rule.expenses,
      pct: rule.pctExpenses,
      stroke: "stroke-flow-expense",
      status:
        rule.expensesStatus === "above"
          ? "Ultrapassou o limite de 50%"
          : Number(rule.pctExpenses) === 50
            ? "Limite de 50% atingido"
            : "Dentro do limite de 50%",
      tone: (rule.expensesStatus === "above" ? "bad" : "ok") as Tone,
    },
    {
      label: "Financiamentos e dívidas",
      hint: "Limite de 20%",
      target: 20,
      amount: rule.financing,
      pct: rule.pctFinancing,
      stroke: "stroke-flow-financing",
      status:
        rule.financingStatus === "above"
          ? "Ultrapassou o limite de 20%"
          : Number(rule.pctFinancing) === 20
            ? "Limite de 20% atingido"
            : "Dentro do limite de 20%",
      tone: (rule.financingStatus === "above" ? "bad" : "ok") as Tone,
    },
    {
      label: "Aportes e investimentos",
      hint: "Mínimo de 30%",
      target: 30,
      amount: rule.investments,
      pct: rule.pctInvestments,
      stroke: "stroke-flow-invest",
      status:
        rule.investmentsStatus === "at_or_above_minimum"
          ? "Mínimo de 30% cumprido"
          : "Abaixo do mínimo de 30%",
      tone: (rule.investmentsStatus === "at_or_above_minimum"
        ? "ok"
        : "warn") as Tone,
    },
  ];

  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-3">
      {items.map((item) => {
        const pct = Number(item.pct ?? 0);
        return (
          <li key={item.label} className="flex flex-col items-center gap-3">
            <Ring
              pct={pct}
              target={item.target}
              stroke={item.stroke}
              over={item.tone === "bad"}
              label={`${item.label}: ${pct.toLocaleString("pt-BR")}% da renda. ${item.hint}.`}
            />
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="text-sm font-medium">{item.label}</span>
              <span className="text-base font-semibold tabular-nums">
                {formatBRL(item.amount)}
              </span>
              <span className="text-muted-foreground text-xs">{item.hint}</span>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${PILL_CLASS[item.tone]}`}
            >
              {item.status}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
