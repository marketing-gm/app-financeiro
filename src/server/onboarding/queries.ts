import { cache } from "react";

import { createClient, getSessionUser } from "@/lib/supabase/server";
import {
  isStepKey,
  type OnboardingChoices,
  type OnboardingCounts,
  type OnboardingStepKey,
} from "@/lib/onboarding";

export type OnboardingState = {
  completed: boolean;
  step: OnboardingStepKey | null;
  choices: OnboardingChoices;
};

// Em qualquer dúvida (sem sessão, sem linha de preferências, erro de leitura)
// a resposta é "concluído": o onboarding nunca pode trancar alguém fora do
// sistema. Só uma linha com `onboarding_completed_at` nulo o ativa.
const DONE: OnboardingState = {
  completed: true,
  step: null,
  choices: { members: null, ai: null },
};

// Memorizado por requisição: o layout e a página compartilham a leitura.
export const getOnboardingState = cache(async (): Promise<OnboardingState> => {
  const user = await getSessionUser();
  if (!user) return DONE;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("onboarding_completed_at, onboarding")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) return DONE;

  const saved = (data.onboarding ?? {}) as Record<string, unknown>;
  return {
    completed: data.onboarding_completed_at !== null,
    step: isStepKey(saved.step) ? saved.step : null,
    choices: {
      members:
        saved.members === "solo" || saved.members === "invite"
          ? saved.members
          : null,
      ai: saved.ai === "later" || saved.ai === "connect" ? saved.ai : null,
    },
  };
});

export async function getOnboardingCounts(
  workspaceId: string
): Promise<OnboardingCounts> {
  const supabase = await createClient();
  const count = async (
    query: PromiseLike<{ count: number | null }>
  ): Promise<number> => (await query).count ?? 0;

  const [accounts, cards, expense, income, invitations] = await Promise.all([
    count(
      supabase
        .from("financial_accounts")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .is("archived_at", null)
        .is("deleted_at", null)
    ),
    count(
      supabase
        .from("payment_methods")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("kind", "credit")
        .not("due_day", "is", null)
        .is("archived_at", null)
    ),
    count(
      supabase
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("kind", "expense")
        .is("archived_at", null)
    ),
    count(
      supabase
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("kind", "income")
        .is("archived_at", null)
    ),
    count(
      supabase
        .from("workspace_invitations")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("status", "pending")
    ),
  ]);

  return {
    accounts,
    cards,
    expenseCategories: expense,
    incomeCategories: income,
    invitations,
  };
}
