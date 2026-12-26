import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { CONNECTOR_PATH, siteOrigin } from "@/lib/ai/connector-url";
import {
  firstPendingStep,
  isStepKey,
  stepIndex,
  type OnboardingStepKey,
} from "@/lib/onboarding";
import { getSessionUser } from "@/lib/supabase/server";
import { getAccounts } from "@/server/accounts/queries";
import { getCards } from "@/server/cards/queries";
import { getCategories } from "@/server/categories/queries";
import {
  getOnboardingCounts,
  getOnboardingState,
} from "@/server/onboarding/queries";
import {
  getActiveWorkspace,
  getPendingInvitations,
} from "@/server/workspaces/queries";
import { OnboardingWizard } from "@/components/onboarding/wizard";

export const metadata: Metadata = { title: "Primeiros passos" };

export default async function OnboardingPage() {
  const [user, state, { active }, requestHeaders] = await Promise.all([
    getSessionUser(),
    getOnboardingState(),
    getActiveWorkspace(),
    headers(),
  ]);
  if (!user) redirect("/login");
  // Quem já concluiu, ou usa o espaço de outra pessoa, não passa por aqui.
  if (state.completed || !active || active.role !== "owner") redirect("/");

  const [accounts, cards, categories, invitations, counts] = await Promise.all([
    getAccounts(active.id),
    getCards(active.id),
    getCategories(active.id),
    getPendingInvitations(active.id),
    getOnboardingCounts(active.id),
  ]);

  // Retoma de onde parou, mas nunca adiante do que de fato está pronto (se a
  // pessoa apagou a única conta, por exemplo, volta para as contas).
  const pending = firstPendingStep(counts, state.choices);
  const saved: OnboardingStepKey = isStepKey(state.step)
    ? state.step
    : "boas-vindas";
  const initialStep =
    saved !== "boas-vindas" && stepIndex(saved) > stepIndex(pending)
      ? pending
      : saved;

  const live = categories.filter((c) => !c.archivedAt);
  const simple = (kind: "expense" | "income") =>
    live
      .filter((c) => c.kind === kind)
      .map((c) => ({ id: c.id, name: c.name, color: c.color }));

  return (
    <OnboardingWizard
      initialStep={initialStep}
      initialChoices={state.choices}
      data={{
        firstName: (user.fullName ?? "").split(" ")[0] || "bem-vindo",
        workspaceName: active.name,
        accounts: accounts
          .filter((a) => !a.archivedAt)
          .map((a) => ({
            id: a.id,
            name: a.name,
            type: a.type,
            institution: a.institution,
            initialBalance: a.initialBalance,
          })),
        cards: cards
          .filter((c) => !c.archivedAt)
          .map((c) => ({
            id: c.id,
            label: c.label,
            institution: c.institution,
            closingDay: c.closingDay,
            dueDay: c.dueDay,
          })),
        expenseCategories: simple("expense"),
        incomeCategories: simple("income"),
        invitations: invitations.map((i) => ({ id: i.id, email: i.email })),
        connectorAddress: `${siteOrigin(requestHeaders)}${CONNECTOR_PATH}`,
      }}
    />
  );
}
