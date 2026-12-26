"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ArrowRight, Layers, Loader2, Tags, Users, Wallet } from "lucide-react";

import { renameWorkspaceSchema } from "@/lib/validation/workspace";
import { renameWorkspace } from "@/server/workspaces/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WizardData } from "./types";

const TOPICS = [
  { icon: Wallet, text: "Suas contas e cartões" },
  { icon: Tags, text: "Categorias de receita e de despesa" },
  { icon: Users, text: "Quem mais vai usar com você, se houver" },
  { icon: Layers, text: "Uma IA como assistente, se quiser" },
];

export function StepWelcome({
  data,
  onStart,
}: {
  data: WizardData;
  onStart: () => void;
}) {
  const [name, setName] = useState(data.workspaceName);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const parsed = renameWorkspaceSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Informe um nome válido.");
      return;
    }
    if (parsed.data.name === data.workspaceName) {
      onStart();
      return;
    }
    startTransition(async () => {
      const result = await renameWorkspace({ name: parsed.data.name });
      if ("error" in result) setError(result.error);
      else onStart();
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <ul className="flex flex-col gap-3">
        {TOPICS.map((topic) => (
          <li key={topic.text} className="flex items-center gap-3 text-sm">
            <span
              className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg"
              aria-hidden="true"
            >
              <topic.icon className="size-4" />
            </span>
            {topic.text}
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ob-workspace">Como quer chamar o seu espaço?</Label>
        <Input
          id="ob-workspace"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="off"
          className="sm:max-w-sm"
        />
        <p className="text-muted-foreground text-xs">
          É só um nome para você se achar (por exemplo, “Casa” ou “Minha
          empresa”). Dá para mudar depois.
        </p>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : null}
          Começar
          <ArrowRight aria-hidden="true" />
        </Button>
        <p className="text-muted-foreground text-xs">
          Leva cerca de 3 minutos. Seu progresso é salvo a cada passo, então dá
          para parar e voltar.
        </p>
      </div>
    </form>
  );
}
