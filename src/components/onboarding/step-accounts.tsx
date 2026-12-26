"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Check,
  CreditCard,
  Landmark,
  Loader2,
  PiggyBank,
  Plus,
  Smartphone,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/finance/money";
import {
  ACCOUNT_TYPE_LABELS,
  accountSchema,
  cardSchema,
  type AccountType,
} from "@/lib/validation/finance";
import { createAccount } from "@/server/accounts/actions";
import { saveCard } from "@/server/cards/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WizardData } from "./types";

const PRESETS: { type: AccountType; name: string; icon: typeof Landmark }[] = [
  { type: "checking", name: "Conta corrente", icon: Landmark },
  { type: "cash", name: "Dinheiro", icon: Banknote },
  { type: "savings", name: "Poupança", icon: PiggyBank },
  { type: "digital_wallet", name: "Carteira digital", icon: Smartphone },
];

const TYPE_ICON: Partial<Record<AccountType, typeof Landmark>> = {
  checking: Landmark,
  cash: Banknote,
  savings: PiggyBank,
  digital_wallet: Smartphone,
};

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

function AccountForm({
  initial,
  onDone,
  onCancel,
}: {
  initial: { type: AccountType; name: string };
  onDone: () => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [institution, setInstitution] = useState("");
  const [balance, setBalance] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const values = {
      name,
      type: initial.type,
      institution,
      initialBalance: balance.trim() === "" ? "0" : balance,
    };
    const parsed = accountSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise os campos.");
      return;
    }
    startTransition(async () => {
      const result = await createAccount(values);
      if ("error" in result) setError(result.error);
      else onDone();
    });
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="bg-muted/40 animate-in fade-in slide-in-from-top-1 flex flex-col gap-4 rounded-xl border p-4 duration-200 motion-reduce:animate-none"
    >
      <p className="text-sm font-medium">
        Nova conta · {ACCOUNT_TYPE_LABELS[initial.type]}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ob-acc-name" label="Nome da conta">
          <Input
            id="ob-acc-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field id="ob-acc-bank" label="Banco ou instituição (opcional)">
          <Input
            id="ob-acc-bank"
            value={institution}
            onChange={(event) => setInstitution(event.target.value)}
            placeholder="Ex.: Nubank"
            autoComplete="off"
          />
        </Field>
      </div>
      <Field
        id="ob-acc-balance"
        label="Saldo de hoje (R$)"
        hint="Serve de ponto de partida. Não sabe agora? Deixe 0,00 e ajuste depois."
      >
        <Input
          id="ob-acc-balance"
          inputMode="decimal"
          value={balance}
          onChange={(event) => setBalance(event.target.value)}
          placeholder="0,00"
          className="sm:max-w-48"
        />
      </Field>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
          Adicionar conta
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

function CardForm({
  onDone,
  onCancel,
}: {
  onDone: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState("");
  const [institution, setInstitution] = useState("");
  const [closing, setClosing] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    const values = {
      label,
      institution,
      closingDay: closing,
      dueDay: due,
    };
    const parsed = cardSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise os campos.");
      return;
    }
    startTransition(async () => {
      const result = await saveCard(values);
      if ("error" in result) setError(result.error);
      else onDone();
    });
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="bg-muted/40 animate-in fade-in slide-in-from-top-1 flex flex-col gap-4 rounded-xl border p-4 duration-200 motion-reduce:animate-none"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ob-card-label" label="Nome do cartão">
          <Input
            id="ob-card-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Ex.: Nubank Roxinho"
            autoComplete="off"
          />
        </Field>
        <Field id="ob-card-bank" label="Banco">
          <Input
            id="ob-card-bank"
            value={institution}
            onChange={(event) => setInstitution(event.target.value)}
            placeholder="Ex.: Nubank"
            autoComplete="off"
          />
        </Field>
        <Field
          id="ob-card-closing"
          label="Dia do fechamento"
          hint="O dia em que a fatura fecha."
        >
          <Input
            id="ob-card-closing"
            inputMode="numeric"
            value={closing}
            onChange={(event) => setClosing(event.target.value)}
            placeholder="1 a 31"
          />
        </Field>
        <Field
          id="ob-card-due"
          label="Dia do vencimento"
          hint="O dia em que a fatura vence."
        >
          <Input
            id="ob-card-due"
            inputMode="numeric"
            value={due}
            onChange={(event) => setDue(event.target.value)}
            placeholder="1 a 31"
          />
        </Field>
      </div>
      <p className="text-muted-foreground text-xs">
        Não pedimos número, validade nem código de segurança do cartão.
      </p>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
          Adicionar cartão
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function StepAccounts({ data }: { data: WizardData }) {
  const router = useRouter();
  // Sem conta nenhuma, o formulário já abre pronto para a primeira: menos um
  // toque para quem está começando.
  const [draft, setDraft] = useState<{
    type: AccountType;
    name: string;
  } | null>(
    data.accounts.length === 0
      ? { type: "checking", name: "Conta corrente" }
      : null
  );
  const [cardOpen, setCardOpen] = useState(false);

  const refresh = () => router.refresh();

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="ob-accounts" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="ob-accounts" className="text-base font-semibold">
            Suas contas
          </h2>
          <span className="text-muted-foreground text-xs">
            Obrigatório: pelo menos uma
          </span>
        </div>

        {data.accounts.length > 0 && (
          <ul className="flex flex-col gap-2">
            {data.accounts.map((account) => {
              const Icon = TYPE_ICON[account.type] ?? Wallet;
              return (
                <li
                  key={account.id}
                  className="animate-in fade-in slide-in-from-bottom-1 bg-card flex items-center gap-3 rounded-xl border p-3 duration-300 motion-reduce:animate-none"
                >
                  <span
                    className="bg-success/15 text-success flex size-9 shrink-0 items-center justify-center rounded-lg"
                    aria-hidden="true"
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      {account.name}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {ACCOUNT_TYPE_LABELS[account.type]}
                      {account.institution ? ` · ${account.institution}` : ""}
                    </span>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatBRL(account.initialBalance)}
                  </span>
                  <Check
                    className="text-success size-4"
                    aria-label="Conta cadastrada"
                  />
                </li>
              );
            })}
          </ul>
        )}

        {draft ? (
          <AccountForm
            key={draft.type + draft.name}
            initial={draft}
            onDone={() => {
              setDraft(null);
              refresh();
            }}
            onCancel={
              data.accounts.length > 0 ? () => setDraft(null) : undefined
            }
          />
        ) : null}

        <div>
          <p className="text-muted-foreground mb-2 text-xs">
            {data.accounts.length === 0
              ? "Que tipo de conta você usa?"
              : "Adicionar outra:"}
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => {
              const active = draft?.type === preset.type;
              return (
                <button
                  key={preset.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setDraft({ type: preset.type, name: preset.name })
                  }
                  className={cn(
                    "focus-visible:ring-ring flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-hidden",
                    active
                      ? "border-primary bg-primary/5 text-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <preset.icon className="size-4" aria-hidden="true" />
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="ob-cards" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="ob-cards" className="text-base font-semibold">
            Cartões de crédito
          </h2>
          <span className="text-muted-foreground text-xs">Opcional</span>
        </div>
        <p className="text-muted-foreground text-sm">
          Com o cartão cadastrado, as compras no crédito caem na fatura certa e
          o vencimento aparece no calendário.
        </p>

        {data.cards.length > 0 && (
          <ul className="flex flex-col gap-2">
            {data.cards.map((card) => (
              <li
                key={card.id}
                className="animate-in fade-in slide-in-from-bottom-1 bg-card flex items-center gap-3 rounded-xl border p-3 duration-300 motion-reduce:animate-none"
              >
                <span
                  className="bg-success/15 text-success flex size-9 shrink-0 items-center justify-center rounded-lg"
                  aria-hidden="true"
                >
                  <CreditCard className="size-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">
                    {card.label}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">
                    Fecha dia {card.closingDay} · vence dia {card.dueDay}
                  </span>
                </div>
                <Check
                  className="text-success size-4"
                  aria-label="Cartão cadastrado"
                />
              </li>
            ))}
          </ul>
        )}

        {cardOpen ? (
          <CardForm
            onDone={() => {
              setCardOpen(false);
              refresh();
            }}
            onCancel={() => setCardOpen(false)}
          />
        ) : (
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCardOpen(true)}
            >
              <CreditCard aria-hidden="true" />
              {data.cards.length === 0
                ? "Tenho cartão de crédito"
                : "Adicionar outro cartão"}
            </Button>
            {data.cards.length === 0 && (
              <p className="text-muted-foreground mt-2 text-xs">
                Não usa cartão? É só seguir em frente.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
