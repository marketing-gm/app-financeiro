"use client";

import { Bot, Clock, PlugZap } from "lucide-react";

import type { OnboardingChoices } from "@/lib/onboarding";
import { CopyAddressButton } from "@/app/(app)/configuracoes/ia/connection-actions";
import { ChoiceCard } from "./choice-card";
import type { WizardData } from "./types";

export function StepAi({
  data,
  choice,
  onChoose,
}: {
  data: WizardData;
  choice: OnboardingChoices["ai"];
  onChoose: (choice: "later" | "connect") => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div
        role="radiogroup"
        aria-label="Conectar uma IA"
        className="flex flex-col gap-3 sm:flex-row"
      >
        <ChoiceCard
          selected={choice === "connect"}
          icon={<PlugZap className="size-4" />}
          title="Quero conectar uma IA"
          description="Peça em linguagem natural: “gastei 50 no mercado”."
          onSelect={() => onChoose("connect")}
        />
        <ChoiceCard
          selected={choice === "later"}
          icon={<Clock className="size-4" />}
          title="Agora não"
          description="Sem pressa. Dá para conectar depois, em Configurações."
          onSelect={() => onChoose("later")}
        />
      </div>

      {choice === "later" && (
        <p className="text-muted-foreground bg-muted/50 flex items-start gap-2 rounded-xl border p-3 text-sm">
          <Bot className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Tudo bem! A <strong>Nylo</strong>, a assistente que mora aqui dentro
            do sistema, já está pronta para ajudar, sem precisar conectar nada.
          </span>
        </p>
      )}

      {choice === "connect" && (
        <section
          aria-label="Como conectar"
          className="animate-in fade-in slide-in-from-top-1 flex flex-col gap-4 duration-200 motion-reduce:animate-none"
        >
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">1. Copie o endereço</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="bg-muted flex-1 rounded-md px-3 py-2 text-sm break-all">
                {data.connectorAddress}
              </code>
              <CopyAddressButton address={data.connectorAddress} />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">2. Cole na sua IA e autorize</p>
            <ol className="text-muted-foreground list-decimal pl-5 text-sm">
              <li>
                No <strong>Claude</strong>: Personalizar → Conectores → + →
                Adicionar conector personalizado.
              </li>
              <li>Dê o nome “Domínio Financeiro” e cole o endereço.</li>
              <li>
                Toque em <strong>Conectar</strong>, entre aqui e toque em{" "}
                <strong>Autorizar</strong>.
              </li>
            </ol>
            <p className="text-muted-foreground mt-1 text-xs">
              Você pode fazer isso agora ou depois: o guia completo, com ChatGPT
              e outras IAs, fica em Configurações → Conexões com IA.
            </p>
          </div>

          <p className="bg-muted rounded-xl px-3 py-2 text-sm">
            <strong>Bom saber:</strong> a IA faz o que você faz no site,
            inclusive convidar e remover membros e ver dados de pagamento que
            você salvou. O que ela consultar vai para a empresa dona dela. Ela
            não vê sua senha nem exclui sua conta, e o que alterar fica no
            histórico, onde dá para desfazer.
          </p>
        </section>
      )}
    </div>
  );
}
