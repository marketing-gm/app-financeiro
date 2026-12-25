// Tipos e labels de dívidas — client-safe.

export type LiabilityStatus =
  "active" | "current" | "overdue" | "renegotiated" | "settled" | "canceled";

export const LIABILITY_STATUS_LABELS: Record<LiabilityStatus, string> = {
  active: "Ativa",
  current: "Em dia",
  overdue: "Atrasada",
  renegotiated: "Renegociada",
  settled: "Quitada",
  canceled: "Cancelada",
};

export const LIABILITY_STATUS_VARIANTS: Record<
  LiabilityStatus,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
> = {
  active: "secondary",
  current: "success",
  overdue: "destructive",
  renegotiated: "warning",
  settled: "outline",
  canceled: "outline",
};

export type PurposeClassification =
  "personal_consumption" | "investment" | "commercial_project" | "other";

export const PURPOSE_LABELS: Record<PurposeClassification, string> = {
  personal_consumption: "Consumo próprio",
  investment: "Investimento",
  commercial_project: "Projeto comercial",
  other: "Outra",
};

// Texto curto que explica, na tela, o efeito da finalidade na regra 50/20/30.
export const PURPOSE_HINTS: Record<PurposeClassification, string> = {
  personal_consumption:
    "Dívida para o seu consumo (casa própria, carro pessoal, móveis, compras parceladas). ENTRA nos 20% da regra 50/20/30.",
  investment:
    "Dívida para comprar algo que gera patrimônio ou renda (imóvel para alugar ou revender, terreno). Fica FORA dos 20%.",
  commercial_project:
    "Dívida de um negócio ou projeto (construção para venda, reforma, empreendimento). Fica FORA dos 20%; os custos do projeto ficam em Negócios e Projetos.",
  other:
    "Qualquer dívida que não se encaixe nas anteriores (acordo, empréstimo de terceiros). Fica FORA dos 20%.",
};

// Só “consumo próprio” entra nos 20% da regra 50/20/30.
export const PURPOSE_IN_RULE: Record<PurposeClassification, boolean> = {
  personal_consumption: true,
  investment: false,
  commercial_project: false,
  other: false,
};

export type LiabilityKind = "debt" | "consortium";

export type Liability = {
  id: string;
  kind: LiabilityKind;
  // Consórcio: data da contemplação (antes disso só há compromisso de pagar).
  contemplatedAt: string | null;
  name: string;
  creditor: string | null;
  purpose: PurposeClassification;
  originalAmount: string;
  currentBalance: string;
  paidAmount: string;
  installmentCount: number | null;
  installmentsRemaining: number | null;
  installmentAmount: string | null;
  nextDueDate: string | null;
  status: LiabilityStatus;
  note: string | null;
};

export type PayoffSimulation = {
  monthsRemaining: number | null;
  projectedFinish: string | null;
  monthlyPayment: string;
  totalToPay: string;
};
