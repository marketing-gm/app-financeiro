import { CalendarClock, TriangleAlert } from "lucide-react";

import { decimalToCents, formatBRL, formatCentsBRL } from "@/lib/finance/money";
import type { Commitments } from "@/server/dashboard/queries";
import { Panel } from "./panel";

// Junta as despesas previstas com as parcelas de dívidas, financiamentos e
// consórcios, que ficam fora dos totais de despesas mas precisam ser pagas.
// Some quando não há nenhuma parcela, para não ocupar espaço à toa.
export function CommitmentsCard({
  commitments,
  title,
  description,
  month,
}: {
  commitments: Commitments | null;
  title: string;
  description?: string;
  // "YYYY-MM": mês que o link "Ver parcelas" abre na aba Despesas.
  month: string;
}) {
  if (!commitments) return null;
  const hasInstallments =
    decimalToCents(commitments.installmentsPlanned) > 0n ||
    commitments.lateCount > 0;
  if (!hasInstallments) return null;

  const total =
    decimalToCents(commitments.expensesPlanned) +
    decimalToCents(commitments.installmentsPlanned);

  const rows = [
    { label: "Despesas previstas", value: commitments.expensesPlanned },
    {
      label: "Parcelas previstas",
      hint: "dívidas, financiamentos e consórcios",
      value: commitments.installmentsPlanned,
    },
  ];

  return (
    <Panel
      title={title}
      description={description}
      href={`/despesas?mes=${month}`}
      linkLabel="Ver parcelas"
    >
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between">
            <dt className="min-w-0">
              {row.label}
              {row.hint && (
                <span className="text-muted-foreground block text-xs sm:ml-2 sm:inline">
                  {row.hint}
                </span>
              )}
            </dt>
            <dd className="font-medium whitespace-nowrap tabular-nums">
              {formatBRL(row.value)}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between border-t pt-2">
          <dt className="font-semibold">Total previsto a pagar</dt>
          <dd className="font-semibold whitespace-nowrap tabular-nums">
            {formatCentsBRL(total)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-col gap-1.5 text-xs">
        {commitments.lateCount > 0 && (
          <p className="text-destructive flex items-start gap-1.5 font-medium">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>
              {commitments.lateCount}{" "}
              {commitments.lateCount === 1
                ? "parcela atrasada"
                : "parcelas atrasadas"}{" "}
              de meses anteriores ·{" "}
              <span className="tabular-nums">
                {formatBRL(commitments.lateAmount)}
              </span>
            </span>
          </p>
        )}
        <p className="text-muted-foreground flex items-start gap-1.5">
          <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            {commitments.openCount === 0 ? (
              "Todas as parcelas do período estão pagas."
            ) : (
              <>
                {commitments.openCount}{" "}
                {commitments.openCount === 1
                  ? "parcela em aberto"
                  : "parcelas em aberto"}{" "}
                ·{" "}
                <span className="tabular-nums">
                  {formatBRL(commitments.openAmount)}
                </span>{" "}
                a pagar
              </>
            )}
          </span>
        </p>
      </div>
    </Panel>
  );
}
