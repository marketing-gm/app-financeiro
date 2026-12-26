import type { Rule502030 } from "@/server/dashboard/queries";
import { formatBRL } from "@/lib/finance/money";

type Tone = "ok" | "warn" | "bad";

const PILL_CLASS: Record<Tone, string> = {
  ok: "bg-success/15 text-success",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  bad: "bg-destructive/15 text-destructive",
};

const pct = (value: string | null) => Number(value ?? 0);
const fmt = (value: number) => value.toLocaleString("pt-BR");

type Slice = { key: string; value: number; stroke: string; opacity?: string };

// Anel dividido em fatias. Cada fatia é uma volta parcial do mesmo círculo;
// `total` é o que fecha a volta (100% da renda, ou mais se as saídas passaram).
function Ring({
  slices,
  total,
  radius,
  strokeWidth,
}: {
  slices: Slice[];
  total: number;
  radius: number;
  strokeWidth: number;
}) {
  const circumference = 2 * Math.PI * radius;
  const visible = slices.filter((slice) => slice.value > 0);
  // Um respiro entre fatias, só quando há mais de uma.
  const gap = visible.length > 1 ? 0.8 : 0;
  // Onde cada fatia começa: a soma do comprimento das anteriores.
  const lengths = visible.map((slice) => (slice.value / total) * circumference);

  return (
    <>
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        className="stroke-muted"
      />
      {visible.map((slice, index) => {
        const start = lengths
          .slice(0, index)
          .reduce((sum, length) => sum + length, 0);
        const dash = Math.max(0, lengths[index] - gap);
        return (
          <circle
            key={slice.key}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-start}
            className={`${slice.stroke} ${slice.opacity ?? ""}`}
          />
        );
      })}
    </>
  );
}

// Regra 50/20/30 num único gráfico de rosca. O anel de fora mostra como a renda
// líquida foi distribuída; o de dentro, a divisão do método, para comparar.
// Regra do 100%: exatamente no limite = atingido; só acima = ultrapassado.
// O desenho é só visual; os percentuais e os status vêm do banco.
export function Rule502030({ rule }: { rule: Rule502030 }) {
  const items = [
    {
      key: "expenses",
      label: "Despesas",
      hint: "Limite de 50%",
      target: 50,
      amount: rule.expenses,
      value: pct(rule.pctExpenses),
      stroke: "stroke-flow-expense",
      dot: "bg-flow-expense",
      status:
        rule.expensesStatus === "above"
          ? "Ultrapassou o limite de 50%"
          : pct(rule.pctExpenses) === 50
            ? "Limite de 50% atingido"
            : "Dentro do limite de 50%",
      tone: (rule.expensesStatus === "above" ? "bad" : "ok") as Tone,
    },
    {
      key: "financing",
      label: "Financiamentos e dívidas",
      hint: "Limite de 20%",
      target: 20,
      amount: rule.financing,
      value: pct(rule.pctFinancing),
      stroke: "stroke-flow-financing",
      dot: "bg-flow-financing",
      status:
        rule.financingStatus === "above"
          ? "Ultrapassou o limite de 20%"
          : pct(rule.pctFinancing) === 20
            ? "Limite de 20% atingido"
            : "Dentro do limite de 20%",
      tone: (rule.financingStatus === "above" ? "bad" : "ok") as Tone,
    },
    {
      key: "investments",
      label: "Aportes e investimentos",
      hint: "Mínimo de 30%",
      target: 30,
      amount: rule.investments,
      value: pct(rule.pctInvestments),
      stroke: "stroke-flow-invest",
      dot: "bg-flow-invest",
      status:
        rule.investmentsStatus === "at_or_above_minimum"
          ? "Mínimo de 30% cumprido"
          : "Abaixo do mínimo de 30%",
      tone: (rule.investmentsStatus === "at_or_above_minimum"
        ? "ok"
        : "warn") as Tone,
    },
  ];

  const used = items.reduce((sum, item) => sum + item.value, 0);
  // O que não foi para nenhuma faixa; some se as saídas passaram da renda.
  const free = Math.max(0, Math.round((100 - used) * 100) / 100);
  const total = Math.max(100, used);

  const actual: Slice[] = [
    ...items.map((item) => ({
      key: item.key,
      value: item.value,
      stroke: item.stroke,
    })),
    { key: "free", value: free, stroke: "stroke-border" },
  ];
  const method: Slice[] = items.map((item) => ({
    key: item.key,
    value: item.target,
    stroke: item.stroke,
    opacity: "opacity-45",
  }));

  const summary = [
    ...items.map((item) => `${item.label} ${fmt(item.value)}%`),
    ...(free > 0 ? [`livre ${fmt(free)}%`] : []),
  ].join(", ");

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:gap-10">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <div className="relative aspect-square w-56 max-w-full">
          <svg
            viewBox="0 0 100 100"
            className="size-full -rotate-90"
            role="img"
            aria-label={`Distribuição da renda líquida: ${summary}.`}
          >
            <Ring
              slices={actual}
              total={total}
              radius={44.5}
              strokeWidth={10}
            />
            <Ring slices={method} total={100} radius={32.5} strokeWidth={5} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-muted-foreground text-[11px]">
              Renda líquida
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {formatBRL(rule.netIncome)}
            </span>
          </div>
        </div>
        <p className="text-muted-foreground max-w-56 text-center text-xs">
          Anel de fora: como a renda foi usada. Anel de dentro: o método,
          50/20/30.
        </p>
      </div>

      <ul className="flex w-full min-w-0 flex-1 flex-col divide-y">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3 first:pt-0"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`size-3 shrink-0 rounded-sm ${item.dot}`}
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-muted-foreground text-xs">
                  {item.hint}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="text-base font-semibold tabular-nums">
                  {fmt(item.value)}%
                </span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {formatBRL(item.amount)}
                </span>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${PILL_CLASS[item.tone]}`}
              >
                {item.status}
              </span>
            </div>
          </li>
        ))}
        {free > 0 && (
          <li className="flex items-center justify-between gap-4 py-3 last:pb-0">
            <div className="flex items-center gap-2.5">
              <span
                className="bg-border size-3 shrink-0 rounded-sm"
                aria-hidden="true"
              />
              <span className="text-muted-foreground text-sm">
                Livre, sem destino
              </span>
            </div>
            <span className="text-muted-foreground text-base font-semibold tabular-nums">
              {fmt(free)}%
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}
