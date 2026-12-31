import { CalendarClock } from "lucide-react";

import { decimalToCents, formatBRL, formatCentsBRL } from "@/lib/finance/money";
import {
  EXPENSE_STATUS_LABELS,
  formatDateBR,
  STATUS_BADGE_VARIANTS,
} from "@/lib/finance/labels";
import type { DebtInstallmentRow } from "@/server/transactions/queries";
import { Badge } from "@/components/ui/badge";
import { TransactionActions } from "@/components/transactions/transaction-actions";
import type { Option } from "./expense-dialog";

const OPEN_STATUSES = ["planned", "pending", "overdue", "partially_realized"];

function Row({
  row,
  accounts,
}: {
  row: DebtInstallmentRow;
  accounts: Option[];
}) {
  const paid = row.status === "realized";
  const title = row.liabilityName ?? row.description;
  const detail = row.installmentNumber
    ? `parcela ${row.installmentNumber}/${row.installmentCount}`
    : row.debtPaymentKind === "payoff"
      ? "quitação"
      : row.debtPaymentKind === "extra"
        ? "amortização"
        : null;

  return (
    <li className="flex items-center gap-2 py-2 pr-1.5 pl-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline gap-2">
          <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium break-words">
            {title}
          </span>
          <span className="text-sm font-semibold tabular-nums">
            {formatBRL(paid ? row.actualAmount : row.plannedAmount)}
          </span>
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <Badge
            variant={STATUS_BADGE_VARIANTS[row.status]}
            className="px-1.5 py-0 text-[11px]"
          >
            {row.status === "partially_realized"
              ? "Parcial"
              : EXPENSE_STATUS_LABELS[row.status]}
          </Badge>
          {detail && <span className="whitespace-nowrap">{detail}</span>}
          <span className="whitespace-nowrap">
            vence {formatDateBR(row.dueDate)}
          </span>
          {row.isConsortium && (
            <Badge variant="outline" className="px-1.5 py-0 text-[11px]">
              Consórcio
            </Badge>
          )}
        </div>
      </div>
      <TransactionActions
        row={row}
        kind="expense"
        accounts={accounts}
        compact
      />
    </li>
  );
}

// Parcelas de dívidas, financiamentos e consórcios. Ficam à parte dos totais
// de despesas (são outra natureza e não entram nos 50% da regra), mas
// precisam estar à vista: é fácil planejar o mês só com as despesas e
// esquecer uma parcela que vence.
export function DebtInstallments({
  rows,
  month,
  accounts,
  plannedCents,
  paidCents,
  expensesPlannedCents,
}: {
  rows: DebtInstallmentRow[];
  month: string;
  accounts: Option[];
  // Totais do mês vindos do banco (monthly_cashflow).
  plannedCents: bigint;
  paidCents: bigint;
  expensesPlannedCents: bigint;
}) {
  if (rows.length === 0) return null;

  const monthStart = `${month}-01`;
  const late = rows.filter((r) => r.competenceMonth < monthStart);
  const current = rows.filter((r) => r.competenceMonth >= monthStart);
  const toPay = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  const toPayCents = toPay.reduce(
    (acc, r) =>
      acc +
      decimalToCents(r.plannedAmount ?? "0") -
      (r.status === "partially_realized"
        ? decimalToCents(r.actualAmount ?? "0")
        : 0n),
    0n
  );

  return (
    <section
      aria-label="Parcelas de dívidas, financiamentos e consórcios"
      className="flex flex-col gap-1.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-md">
          <CalendarClock className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Parcelas a pagar</h2>
          <p className="text-muted-foreground text-xs">
            Dívidas, financiamentos e consórcios
          </p>
        </div>
        {toPay.length > 0 && (
          <span className="text-xs font-medium tabular-nums">
            {toPay.length} em aberto · {formatCentsBRL(toPayCents)}
          </span>
        )}
      </div>

      <div className="bg-card divide-y rounded-lg border">
        {late.length > 0 && (
          <div>
            <p className="text-destructive px-3 pt-2 text-xs font-medium">
              Atrasadas de meses anteriores
            </p>
            <ul className="divide-y">
              {late.map((row) => (
                <Row key={row.id} row={row} accounts={accounts} />
              ))}
            </ul>
          </div>
        )}
        {current.length > 0 && (
          <ul className="divide-y">
            {current.map((row) => (
              <Row key={row.id} row={row} accounts={accounts} />
            ))}
          </ul>
        )}
        <dl className="bg-muted/40 grid grid-cols-2 gap-x-3 gap-y-1 px-3 py-2 text-xs">
          <dt className="text-muted-foreground">Parcelas previstas no mês</dt>
          <dd className="text-right font-medium tabular-nums">
            {formatCentsBRL(plannedCents)}
          </dd>
          <dt className="text-muted-foreground">Parcelas já pagas</dt>
          <dd className="text-right font-medium tabular-nums">
            {formatCentsBRL(paidCents)}
          </dd>
          <dt className="font-medium">
            A pagar no mês (despesas + parcelas, previsto)
          </dt>
          <dd className="text-right font-semibold tabular-nums">
            {formatCentsBRL(expensesPlannedCents + plannedCents)}
          </dd>
        </dl>
      </div>
      <p className="text-muted-foreground text-xs">
        As parcelas não entram nos totais de despesas acima nem nos 50% da regra
        50/20/30; aparecem aqui para você não esquecê-las.
      </p>
    </section>
  );
}
