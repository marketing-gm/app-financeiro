"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  onboardingProgressSchema,
  stepBlockers,
  type OnboardingChoices,
} from "@/lib/onboarding";
import { getActiveWorkspace } from "@/server/workspaces/queries";
import { getOnboardingCounts, getOnboardingState } from "./queries";

const GENERIC_ERROR = "Não foi possível salvar agora. Tente novamente.";

type ActionResult = { error: string } | { success: true };

async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { active } = await getActiveWorkspace();
  if (!active || active.role !== "owner") return null;

  return { supabase, user, workspace: active };
}

// Guarda onde a pessoa parou e o que escolheu, para retomar de onde saiu.
// O que ela cadastra (contas, categorias, convites) já fica nas tabelas de
// sempre; aqui entram só o passo atual e as respostas "só eu" / "depois".
export async function saveOnboardingProgress(
  input: unknown
): Promise<ActionResult> {
  const parsed = onboardingProgressSchema.safeParse(input);
  if (!parsed.success) return { error: GENERIC_ERROR };

  const ctx = await requireOwner();
  if (!ctx) return { error: GENERIC_ERROR };

  const { data: current } = await ctx.supabase
    .from("user_preferences")
    .select("onboarding")
    .eq("user_id", ctx.user.id)
    .maybeSingle();

  const next = {
    ...((current?.onboarding ?? {}) as Record<string, unknown>),
    ...Object.fromEntries(
      Object.entries(parsed.data).filter(([, value]) => value !== undefined)
    ),
  };

  const { error } = await ctx.supabase
    .from("user_preferences")
    .update({ onboarding: next })
    .eq("user_id", ctx.user.id);
  return error ? { error: GENERIC_ERROR } : { success: true };
}

// Conclui o onboarding. A validação é do servidor: mesmo que a tela seja
// burlada, só passa quem de fato tem conta, categorias e as duas escolhas.
export async function completeOnboarding(): Promise<ActionResult> {
  const ctx = await requireOwner();
  if (!ctx) return { error: GENERIC_ERROR };

  const [counts, state] = await Promise.all([
    getOnboardingCounts(ctx.workspace.id),
    getOnboardingState(),
  ]);
  const choices: OnboardingChoices = state.choices;
  for (const step of ["contas", "categorias", "membros", "ia"] as const) {
    const blocker = stepBlockers(step, counts, choices);
    if (blocker) return { error: blocker };
  }

  const { error } = await ctx.supabase
    .from("user_preferences")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("user_id", ctx.user.id);
  if (error) return { error: GENERIC_ERROR };

  revalidatePath("/", "layout");
  return { success: true };
}
