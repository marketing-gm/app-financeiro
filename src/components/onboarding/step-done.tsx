"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, PartyPopper } from "lucide-react";

import type { OnboardingChoices } from "@/lib/onboarding";
import { completeOnboarding } from "@/server/onboarding/actions";
import { Button } from "@/components/ui/button";
import type { WizardData } from "./types";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function StepDone({
  data,
  choices,
}: {
  data: WizardData;
  choices: OnboardingChoices;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [target, setTarget] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const summary = [
    plural(data.accounts.length, "conta cadastrada", "contas cadastradas") +
      (data.cards.length > 0
        ? ` e ${plural(data.cards.length, "cartão", "cartões")}`
        : ""),
    `${plural(data.incomeCategories.length, "categoria de receita", "categorias de receita")} e ${plural(data.expenseCategories.length, "de despesa", "de despesa")}`,
    choices.members === "invite"
      ? plural(data.invitations.length, "convite enviado", "convites enviados")
      : "Só você usa o espaço, por enquanto",
    choices.ai === "connect"
      ? "IA: conexão em andamento (termine na sua IA)"
      : "IA: fica para depois (a Nylo já está pronta)",
  ];

  function finish(next: string) {
    setError(undefined);
    setTarget(next);
    startTransition(async () => {
      const result = await completeOnboarding();
      if ("error" in result) {
        setError(result.error);
        setTarget(null);
        return;
      }
      router.push(next);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <span
          className="bg-success/15 text-success animate-in zoom-in-50 flex size-14 shrink-0 items-center justify-center rounded-full duration-500 motion-reduce:animate-none"
          aria-hidden="true"
        >
          <PartyPopper className="size-7" />
        </span>
        <p className="text-muted-foreground text-sm">
          Aqui está o que ficou configurado:
        </p>
      </div>

      <ul className="flex flex-col gap-2.5">
        {summary.map((line, index) => (
          <li
            key={line}
            className="animate-in fade-in slide-in-from-left-2 flex items-center gap-2.5 text-sm fill-mode-both motion-reduce:animate-none"
            style={{
              animationDelay: `${index * 120}ms`,
              animationDuration: "400ms",
            }}
          >
            <Check
              className="text-success size-4 shrink-0"
              aria-hidden="true"
            />
            {line}
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          disabled={pending}
          onClick={() => finish("/onboarding/tutorial")}
        >
          {pending && target === "/onboarding/tutorial" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : null}
          Ver o tutorial rápido
          <ArrowRight aria-hidden="true" />
        </Button>
        <Button
          size="lg"
          variant="ghost"
          disabled={pending}
          onClick={() => finish("/")}
        >
          {pending && target === "/" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : null}
          Pular e ir para o Dashboard
        </Button>
      </div>
    </div>
  );
}
