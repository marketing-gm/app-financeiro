"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, Mail, Send, User, Users } from "lucide-react";
import { toast } from "sonner";

import type { OnboardingChoices } from "@/lib/onboarding";
import { emailSchema } from "@/lib/validation/auth";
import { inviteMember } from "@/server/workspaces/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChoiceCard } from "./choice-card";
import type { WizardData } from "./types";

export function StepMembers({
  data,
  choice,
  onChoose,
}: {
  data: WizardData;
  choice: OnboardingChoices["members"];
  onChoose: (choice: "solo" | "invite") => void;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [links, setLinks] = useState<{ email: string; url: string }[]>([]);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Informe um e-mail válido.");
      return;
    }
    startTransition(async () => {
      const result = await inviteMember({ email, permissions: {} });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setLinks((list) => [
        { email: email.trim().toLowerCase(), url: result.data.inviteUrl },
        ...list,
      ]);
      setEmail("");
      router.refresh();
    });
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Selecione e copie o link.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        role="radiogroup"
        aria-label="Quem vai usar este espaço"
        className="flex flex-col gap-3 sm:flex-row"
      >
        <ChoiceCard
          selected={choice === "solo"}
          icon={<User className="size-4" />}
          title="Só eu, por enquanto"
          description="Você pode convidar alguém quando quiser, em Configurações."
          onSelect={() => onChoose("solo")}
        />
        <ChoiceCard
          selected={choice === "invite"}
          icon={<Users className="size-4" />}
          title="Sim, quero convidar"
          description="Cônjuge, sócio, contador… cada pessoa entra com o próprio login."
          onSelect={() => onChoose("invite")}
        />
      </div>

      {choice === "invite" && (
        <section
          aria-label="Convidar pessoas"
          className="animate-in fade-in slide-in-from-top-1 flex flex-col gap-4 duration-200 motion-reduce:animate-none"
        >
          <form onSubmit={submit} noValidate className="flex flex-col gap-2">
            <Label htmlFor="ob-invite-email">E-mail da pessoa</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="ob-invite-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nome@exemplo.com"
                autoComplete="off"
                className="sm:max-w-sm"
              />
              <Button type="submit" disabled={pending || !email.trim()}>
                {pending ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                Gerar convite
              </Button>
            </div>
            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              Você recebe um link para enviar à pessoa (por WhatsApp ou e-mail).
              Ele vale por 7 dias. O que cada um pode ver e fazer você ajusta
              depois, em Configurações → Membros e acessos.
            </p>
          </form>

          {links.length > 0 && (
            <ul className="flex flex-col gap-2">
              {links.map((link) => (
                <li
                  key={link.url}
                  className="bg-muted/40 flex flex-col gap-2 rounded-xl border p-3"
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Check className="text-success size-4" aria-hidden="true" />
                    Convite criado para {link.email}
                  </span>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <code className="bg-background flex-1 rounded-md border px-3 py-2 text-xs break-all">
                      {link.url}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copy(link.url)}
                    >
                      <Copy aria-hidden="true" />
                      Copiar link
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Guarde este link: por segurança, ele só aparece agora.
                  </p>
                </li>
              ))}
            </ul>
          )}

          {data.invitations.length > 0 && links.length === 0 && (
            <ul className="flex flex-col gap-1.5 text-sm">
              {data.invitations.map((invitation) => (
                <li key={invitation.id} className="flex items-center gap-2">
                  <Mail
                    className="text-muted-foreground size-4"
                    aria-hidden="true"
                  />
                  {invitation.email}
                  <span className="text-muted-foreground text-xs">
                    · convite pendente
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
