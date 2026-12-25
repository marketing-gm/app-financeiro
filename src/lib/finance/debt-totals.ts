import { decimalToCents } from "@/lib/finance/money";

// Os totais do topo da tela de Dívidas (usados também pela IA).

type DebtRow = {
  status: string;
  currentBalance: string;
  paidAmount: string;
  kind?: string | null;
  contemplatedAt?: string | null;
};

const isOpen = (d: DebtRow) => !["settled", "canceled"].includes(d.status);
// Consórcio ainda não contemplado é compromisso de pagar, não dívida: não
// entra no saldo devedor nem nos passivos.
const isCommitment = (d: DebtRow) =>
  d.kind === "consortium" && !d.contemplatedAt;

export function debtTotals(debts: DebtRow[]) {
  return {
    balanceCents: debts
      .filter((d) => isOpen(d) && !isCommitment(d))
      .reduce((acc, d) => acc + decimalToCents(d.currentBalance), 0n),
    commitmentCents: debts
      .filter((d) => isOpen(d) && isCommitment(d))
      .reduce((acc, d) => acc + decimalToCents(d.currentBalance), 0n),
    paidCents: debts.reduce((acc, d) => acc + decimalToCents(d.paidAmount), 0n),
  };
}
