import { describe, expect, it } from "vitest";

import {
  firstPendingStep,
  stepBlockers,
  type OnboardingChoices,
  type OnboardingCounts,
} from "./onboarding";

const empty: OnboardingCounts = {
  accounts: 0,
  cards: 0,
  expenseCategories: 16,
  incomeCategories: 0,
  invitations: 0,
};
const none: OnboardingChoices = { members: null, ai: null };

describe("onboarding", () => {
  it("exige uma conta antes de seguir", () => {
    expect(stepBlockers("contas", empty, none)).toMatch(/ao menos uma conta/);
    expect(stepBlockers("contas", { ...empty, accounts: 1 }, none)).toBeNull();
  });

  it("cartão é opcional", () => {
    expect(
      stepBlockers("contas", { ...empty, accounts: 1, cards: 0 }, none)
    ).toBeNull();
  });

  it("exige receita e despesa nas categorias", () => {
    expect(stepBlockers("categorias", empty, none)).toMatch(/receita/);
    expect(
      stepBlockers("categorias", { ...empty, incomeCategories: 1 }, none)
    ).toBeNull();
    expect(
      stepBlockers(
        "categorias",
        { ...empty, incomeCategories: 1, expenseCategories: 0 },
        none
      )
    ).toMatch(/despesa/);
  });

  it("membros e IA pedem uma escolha explícita", () => {
    expect(stepBlockers("membros", empty, none)).toMatch(/opções/);
    expect(
      stepBlockers("membros", empty, { members: "solo", ai: null })
    ).toBeNull();
    expect(stepBlockers("ia", empty, none)).toMatch(/opções/);
    expect(
      stepBlockers("ia", empty, { members: null, ai: "later" })
    ).toBeNull();
  });

  it("quem escolhe convidar precisa mandar o convite", () => {
    const invite: OnboardingChoices = { members: "invite", ai: null };
    expect(stepBlockers("membros", empty, invite)).toMatch(/convite/);
    expect(
      stepBlockers("membros", { ...empty, invitations: 1 }, invite)
    ).toBeNull();
  });

  it("retoma na primeira etapa pendente", () => {
    expect(firstPendingStep(empty, none)).toBe("contas");
    expect(firstPendingStep({ ...empty, accounts: 1 }, none)).toBe(
      "categorias"
    );
    const ready = { ...empty, accounts: 1, incomeCategories: 2 };
    expect(firstPendingStep(ready, none)).toBe("membros");
    expect(firstPendingStep(ready, { members: "solo", ai: null })).toBe("ia");
    expect(firstPendingStep(ready, { members: "solo", ai: "later" })).toBe(
      "pronto"
    );
  });
});
