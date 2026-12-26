"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import {
  ONBOARDING_STEPS,
  stepBlockers,
  stepIndex,
  type OnboardingChoices,
  type OnboardingCounts,
  type OnboardingStepKey,
} from "@/lib/onboarding";
import { saveOnboardingProgress } from "@/server/onboarding/actions";
import { Button } from "@/components/ui/button";
import { StepAccounts } from "./step-accounts";
import { StepAi } from "./step-ai";
import { StepCategories } from "./step-categories";
import { StepDone } from "./step-done";
import { StepMembers } from "./step-members";
import { StepWelcome } from "./step-welcome";
import { Stepper } from "./stepper";
import type { WizardData } from "./types";

// A primeira etapa do contador é "Conta criada": já feita, para a barra
// começar andando (e é verdade: a pessoa acabou de se cadastrar).
const STEPPER_ITEMS = [
  { key: "criada", label: "Conta criada" },
  { key: "contas", label: "Contas" },
  { key: "categorias", label: "Categorias" },
  { key: "membros", label: "Membros" },
  { key: "ia", label: "IA" },
  { key: "pronto", label: "Pronto" },
];

function copyFor(step: OnboardingStepKey, firstName: string) {
  switch (step) {
    case "boas-vindas":
      return {
        title: `Olá, ${firstName}! Vamos preparar o seu espaço`,
        why: "Em poucos minutos você deixa tudo no jeito: assim os gráficos, os alertas e a Nylo já funcionam com os seus dados desde o primeiro lançamento.",
      };
    case "contas":
      return {
        title: "Onde está o seu dinheiro?",
        why: "Toda receita e toda despesa entra ou sai de uma conta. Comece pelas que você mais usa; dá para adicionar o resto depois.",
      };
    case "categorias":
      return {
        title: "Como você organiza o dinheiro?",
        why: "As categorias separam seus lançamentos e alimentam os gráficos e a regra 50/20/30. Elas já vêm quase prontas.",
      };
    case "membros":
      return {
        title: "Mais alguém vai usar este espaço?",
        why: "Cônjuge, sócio ou contador podem acompanhar com você. Cada um entra com o próprio login, e você decide o que cada pessoa vê.",
      };
    case "ia":
      return {
        title: "Quer uma IA ajudando você?",
        why: "Dá para lançar e consultar conversando com Claude, ChatGPT ou outra IA. É opcional.",
      };
    default:
      return {
        title: `Tudo pronto, ${firstName}!`,
        why: "O seu espaço está configurado. Falta só conhecer o básico de como lançar: leva uns 2 minutos e dá para pular.",
      };
  }
}

export function OnboardingWizard({
  data,
  initialStep,
  initialChoices,
}: {
  data: WizardData;
  initialStep: OnboardingStepKey;
  initialChoices: OnboardingChoices;
}) {
  const [step, setStep] = useState<OnboardingStepKey>(initialStep);
  const [choices, setChoices] = useState<OnboardingChoices>(initialChoices);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const counts: OnboardingCounts = {
    accounts: data.accounts.length,
    cards: data.cards.length,
    expenseCategories: data.expenseCategories.length,
    incomeCategories: data.incomeCategories.length,
    invitations: data.invitations.length,
  };
  const blocker = stepBlockers(step, counts, choices);
  const index = stepIndex(step);
  const copy = copyFor(step, data.firstName);

  // Ao trocar de etapa, o foco vai para o título (quem usa leitor de tela
  // ouve a etapa nova) e a tela volta ao topo.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  function go(next: OnboardingStepKey) {
    setStep(next);
    void saveOnboardingProgress({ step: next });
  }

  function choose<K extends keyof OnboardingChoices>(
    key: K,
    value: NonNullable<OnboardingChoices[K]>
  ) {
    setChoices((current) => ({ ...current, [key]: value }));
    void saveOnboardingProgress({ [key]: value });
  }

  const previous = ONBOARDING_STEPS[index - 1]?.key;
  const next = ONBOARDING_STEPS[index + 1]?.key;
  const showNav = step !== "boas-vindas" && step !== "pronto";

  return (
    <div className="flex flex-col gap-6">
      {step !== "boas-vindas" && (
        <Stepper items={STEPPER_ITEMS} current={stepIndex(step)} />
      )}

      <p className="sr-only" aria-live="polite">
        {step === "boas-vindas"
          ? "Boas-vindas"
          : `Etapa ${index} de 5: ${ONBOARDING_STEPS[index].label}`}
      </p>

      <div
        key={step}
        className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300 motion-reduce:animate-none"
      >
        <header className="flex flex-col gap-2">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight outline-hidden sm:text-3xl"
          >
            {copy.title}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            {copy.why}
          </p>
        </header>

        {step === "boas-vindas" && (
          <StepWelcome data={data} onStart={() => go("contas")} />
        )}
        {step === "contas" && <StepAccounts data={data} />}
        {step === "categorias" && <StepCategories data={data} />}
        {step === "membros" && (
          <StepMembers
            data={data}
            choice={choices.members}
            onChoose={(value) => choose("members", value)}
          />
        )}
        {step === "ia" && (
          <StepAi
            data={data}
            choice={choices.ai}
            onChoose={(value) => choose("ai", value)}
          />
        )}
        {step === "pronto" && <StepDone data={data} choices={choices} />}
      </div>

      {showNav && (
        <div className="bg-background/95 sticky bottom-0 -mx-4 flex flex-col gap-2 border-t px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-4">
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => previous && go(previous)}
              disabled={!previous}
            >
              <ArrowLeft aria-hidden="true" />
              Voltar
            </Button>
            <div className="flex items-center gap-3">
              {blocker && (
                <p
                  className="text-muted-foreground hidden max-w-xs text-right text-xs sm:block"
                  role="status"
                >
                  {blocker}
                </p>
              )}
              <Button
                type="button"
                size="lg"
                disabled={!!blocker}
                onClick={() => next && go(next)}
              >
                {step === "ia" ? "Revisar e concluir" : "Continuar"}
                <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </div>
          {blocker && (
            <p
              className="text-muted-foreground text-xs sm:hidden"
              role="status"
            >
              {blocker}
            </p>
          )}
        </div>
      )}

      {step === "pronto" && (
        <div>
          <Button type="button" variant="ghost" onClick={() => go("ia")}>
            <ArrowLeft aria-hidden="true" />
            Voltar
          </Button>
        </div>
      )}
    </div>
  );
}
