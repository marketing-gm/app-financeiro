import type { AccountType } from "@/lib/validation/finance";

// O que a página entrega ao assistente: o estado real do espaço, já filtrado
// (sem itens arquivados). Os números que liberam o "Continuar" saem daqui.
export type WizardData = {
  firstName: string;
  workspaceName: string;
  accounts: {
    id: string;
    name: string;
    type: AccountType;
    institution: string | null;
    initialBalance: string;
  }[];
  cards: {
    id: string;
    label: string;
    institution: string | null;
    closingDay: number;
    dueDay: number;
  }[];
  expenseCategories: { id: string; name: string; color: string | null }[];
  incomeCategories: { id: string; name: string; color: string | null }[];
  invitations: { id: string; email: string }[];
  connectorAddress: string;
};
