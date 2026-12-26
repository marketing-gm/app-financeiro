import { z } from "zod";

// Etapas do onboarding, na ordem em que aparecem. "boas-vindas" é a porta de
// entrada (sem contador); as demais formam o passo a passo obrigatório.
export const ONBOARDING_STEPS = [
  { key: "boas-vindas", label: "Início" },
  { key: "contas", label: "Contas e cartões" },
  { key: "categorias", label: "Categorias" },
  { key: "membros", label: "Membros e acessos" },
  { key: "ia", label: "Assistente de IA" },
  { key: "pronto", label: "Pronto" },
] as const;

export type OnboardingStepKey = (typeof ONBOARDING_STEPS)[number]["key"];

export const ONBOARDING_STEP_KEYS = ONBOARDING_STEPS.map(
  (step) => step.key
) as [OnboardingStepKey, ...OnboardingStepKey[]];

export const onboardingProgressSchema = z.object({
  step: z.enum(ONBOARDING_STEP_KEYS).optional(),
  members: z.enum(["solo", "invite"]).optional(),
  ai: z.enum(["later", "connect"]).optional(),
});

export type OnboardingChoices = {
  members: "solo" | "invite" | null;
  ai: "later" | "connect" | null;
};

// O que já existe no espaço; é o que libera (ou não) o botão "Continuar".
export type OnboardingCounts = {
  accounts: number;
  cards: number;
  expenseCategories: number;
  incomeCategories: number;
  invitations: number;
};

export function stepIndex(step: OnboardingStepKey): number {
  return ONBOARDING_STEPS.findIndex((item) => item.key === step);
}

export function isStepKey(value: unknown): value is OnboardingStepKey {
  return ONBOARDING_STEP_KEYS.includes(value as OnboardingStepKey);
}

// Cada etapa obrigatória diz o que falta; vazio = pode seguir. O servidor usa
// a mesma regra ao concluir, então a tela nunca promete mais do que vale.
export function stepBlockers(
  step: OnboardingStepKey,
  counts: OnboardingCounts,
  choices: OnboardingChoices
): string | null {
  switch (step) {
    case "contas":
      return counts.accounts > 0
        ? null
        : "Cadastre ao menos uma conta para continuar.";
    case "categorias":
      if (counts.incomeCategories === 0) {
        return "Escolha ao menos uma categoria de receita para continuar.";
      }
      return counts.expenseCategories > 0
        ? null
        : "Mantenha ao menos uma categoria de despesa para continuar.";
    case "membros":
      if (!choices.members) return "Escolha uma das opções para continuar.";
      return choices.members === "invite" && counts.invitations === 0
        ? "Envie um convite, ou escolha “Só eu, por enquanto”."
        : null;
    case "ia":
      return choices.ai ? null : "Escolha uma das opções para continuar.";
    default:
      return null;
  }
}

// Primeira etapa obrigatória ainda pendente; é onde a pessoa retoma.
export function firstPendingStep(
  counts: OnboardingCounts,
  choices: OnboardingChoices
): OnboardingStepKey {
  for (const key of ["contas", "categorias", "membros", "ia"] as const) {
    if (stepBlockers(key, counts, choices)) return key;
  }
  return "pronto";
}
