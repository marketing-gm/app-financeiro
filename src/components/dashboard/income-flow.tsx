import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import type { DashboardSummary } from "@/server/dashboard/queries";
import { decimalToCents, formatBRL, formatCentsBRL } from "@/lib/finance/money";
import { Card } from "@/components/ui/card";
import { Meter } from "./panel";

// Abertura do Dashboard: quanto sobrou, o que entrou e saiu (realizado ×
// previsto) e, embaixo, para onde foi a receita.
export function IncomeFlow({ summary }: { summary: DashboardSummary }) {
  const free = decimalToCents(summary.freeCash);
  const income = Number(summary.netIncomeActual);
  const outflows = Number(summary.outflowsActual);
  // A barra representa a receita; se as saídas passam dela, representa as saídas.
  const scale = Math.max(income, outflows);

  const segments = [
    {
      label: "Despesas",
      value: summary.expensesActual,
      color: "bg-flow-expense",
    },
    {
      label: "Financiamentos",
      value: summary.financingActual,
      color: "bg-flow-financing",
    },
    {
      label: "Dívidas",
      value: summary.debtPaymentsActual,
      color: "bg-flow-debt",
    },
    {
      label: "Aportes",
      value: summary.contributionsActual,
      color: "bg-flow-invest",
    },
  ];

  const headline =
    scale === 0
      ? "Nada realizado neste período"
      : free < 0n
        ? "As saídas passaram da receita em"
        : "Sobrou no período";

  // Só acima do previsto é estouro; igual é o previsto atingido.
  const outflowsOver =
    decimalToCents(summary.outflowsActual) >
    decimalToCents(summary.outflowsPlanned);

  const stats = [
    {
      label: "Receita recebida",
      icon: ArrowUpRight,
      iconClass: "bg-success/15 text-success",
      actual: summary.netIncomeActual,
      planned: summary.netIncomePlanned,
      color: "bg-success",
    },
    {
      label: "Saídas pagas",
      icon: ArrowDownRight,
      iconClass: "bg-flow-expense/15 text-flow-expense",
      actual: summary.outflowsActual,
      planned: summary.outflowsPlanned,
      color: outflowsOver ? "bg-destructive" : "bg-flow-expense",
    },
  ];

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="grid grid-cols-1 gap-6 p-5 md:p-6 lg:grid-cols-5 lg:gap-8">
        <div className="flex flex-col justify-center gap-1 lg:col-span-2">
          <h2 className="text-muted-foreground text-sm">{headline}</h2>
          <p
            className={`text-4xl font-semibold tracking-tight tabular-nums md:text-5xl ${
              free < 0n ? "text-destructive" : ""
            }`}
          >
            {formatCentsBRL(free < 0n ? -free : free)}
          </p>
          <p className="text-muted-foreground text-xs">
            Receita recebida menos saídas pagas, incluindo financiamentos,
            dívidas e aportes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex size-7 items-center justify-center rounded-full ${stat.iconClass}`}
                  aria-hidden="true"
                >
                  <stat.icon className="size-4" />
                </span>
                <span className="text-muted-foreground text-sm">
                  {stat.label}
                </span>
              </div>
              <span className="text-2xl font-semibold tabular-nums">
                {formatBRL(stat.actual)}
              </span>
              <Meter
                value={stat.actual}
                max={stat.planned}
                className={stat.color}
                label={`${stat.label}: realizado sobre o previsto`}
              />
              <span className="text-muted-foreground text-xs tabular-nums">
                de {formatBRL(stat.planned)} previstos
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-muted/40 flex flex-col gap-3 border-t p-5 md:px-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">Para onde foi a receita</h3>
          <span className="text-muted-foreground text-xs tabular-nums">
            Saldo operacional (receitas menos despesas):{" "}
            <span
              className={`font-medium whitespace-nowrap ${
                Number(summary.operatingBalance) < 0
                  ? "text-destructive"
                  : "text-foreground"
              }`}
            >
              {formatBRL(summary.operatingBalance)}
            </span>
          </span>
        </div>

        <div
          className="bg-muted flex h-3 w-full gap-px overflow-hidden rounded-full"
          aria-hidden="true"
        >
          {segments.map(
            (segment) =>
              Number(segment.value) > 0 && (
                <div
                  key={segment.label}
                  className={segment.color}
                  style={{ width: `${(Number(segment.value) / scale) * 100}%` }}
                />
              )
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
          {segments.map((segment) => (
            <div key={segment.label} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground flex items-center gap-2 text-xs">
                <span
                  className={`size-2.5 rounded-sm ${segment.color}`}
                  aria-hidden="true"
                />
                {segment.label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums">
                {formatBRL(segment.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
