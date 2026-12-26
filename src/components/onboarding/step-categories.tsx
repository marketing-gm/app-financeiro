"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import { categorySchema, type CategoryKind } from "@/lib/validation/finance";
import { createCategory } from "@/server/categories/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WizardData } from "./types";

const INCOME_SUGGESTIONS = [
  "Salário",
  "Comissões",
  "Rendimentos",
  "Serviços e freelas",
  "Aluguéis recebidos",
  "Outras receitas",
];

const normalize = (name: string) => name.trim().toLocaleLowerCase("pt-BR");

// Cria uma categoria e devolve o erro (ou nada). Sem tela própria: quem chama
// decide como mostrar.
function useAddCategory(kind: CategoryKind) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  // Marca a categoria como criada na hora; o servidor confirma no refresh.
  const [added, setAdded] = useState<string[]>([]);
  const [, startTransition] = useTransition();

  function add(name: string): Promise<boolean> {
    setError(undefined);
    const parsed = categorySchema.safeParse({ kind, name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise o nome.");
      return Promise.resolve(false);
    }
    setBusy(normalize(name));
    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await createCategory({ kind, name: parsed.data.name });
        setBusy(null);
        if ("error" in result) {
          setError(result.error);
          resolve(false);
          return;
        }
        setAdded((list) => [...list, parsed.data.name]);
        router.refresh();
        resolve(true);
      });
    });
  }

  return { add, busy, error, added };
}

function AddOwn({
  placeholder,
  onAdd,
  busy,
}: {
  placeholder: string;
  onAdd: (name: string) => Promise<boolean>;
  busy: boolean;
}) {
  const [value, setValue] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim()) return;
    if (await onAdd(value)) setValue("");
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className="max-w-xs"
      />
      <Button type="submit" variant="outline" disabled={busy || !value.trim()}>
        {busy ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Plus aria-hidden="true" />
        )}
        Adicionar
      </Button>
    </form>
  );
}

export function StepCategories({ data }: { data: WizardData }) {
  const income = useAddCategory("income");
  const expense = useAddCategory("expense");

  const incomeNames = [
    ...data.incomeCategories.map((c) => c.name),
    ...income.added,
  ];
  const incomeSet = new Set(incomeNames.map(normalize));
  // Receitas criadas fora da lista de sugestões também viram chip.
  const extraIncome = incomeNames.filter(
    (name) => !INCOME_SUGGESTIONS.some((s) => normalize(s) === normalize(name))
  );
  const uniqueExtra = [
    ...new Map(extraIncome.map((n) => [normalize(n), n])).values(),
  ];

  // O que acabou de ser criado e o que o servidor já devolveu não se repetem.
  const expenseNames = [
    ...new Map(
      [...data.expenseCategories.map((c) => c.name), ...expense.added].map(
        (name) => [normalize(name), name]
      )
    ).values(),
  ];
  const expenseColors = new Map(
    data.expenseCategories.map((c) => [normalize(c.name), c.color])
  );

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="ob-income" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="ob-income" className="text-base font-semibold">
            De onde vem o seu dinheiro
          </h2>
          <span className="text-muted-foreground text-xs">
            Obrigatório: pelo menos uma
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          Toque nas que combinam com você. Dá para criar outras ou mudar isso
          quando quiser.
        </p>

        <div className="flex flex-wrap gap-2">
          {INCOME_SUGGESTIONS.map((name) => {
            const has = incomeSet.has(normalize(name));
            const loading = income.busy === normalize(name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={has}
                disabled={has || loading}
                onClick={() => income.add(name)}
                className={cn(
                  "focus-visible:ring-ring flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-hidden",
                  has
                    ? "border-success/40 bg-success/10 text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {has ? (
                  <Check className="text-success size-4" aria-hidden="true" />
                ) : loading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" aria-hidden="true" />
                )}
                {name}
              </button>
            );
          })}
          {uniqueExtra.map((name) => (
            <span
              key={name}
              className="border-success/40 bg-success/10 flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-medium"
            >
              <Check className="text-success size-4" aria-hidden="true" />
              {name}
            </span>
          ))}
        </div>

        <AddOwn
          placeholder="Outra fonte de receita"
          onAdd={income.add}
          busy={income.busy !== null}
        />
        {income.error && (
          <p role="alert" className="text-destructive text-sm">
            {income.error}
          </p>
        )}
      </section>

      <section aria-labelledby="ob-expense" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="ob-expense" className="text-base font-semibold">
            Para onde vai o seu dinheiro
          </h2>
          <span className="text-muted-foreground text-xs">
            {expenseNames.length} prontas
          </span>
        </div>
        <p className="text-muted-foreground text-sm">
          Já deixamos prontas as categorias de despesa do método Domínio
          Financeiro. Se faltar alguma para você, crie aqui. Renomear, arquivar
          ou criar subcategorias fica em Configurações, depois.
        </p>

        <ul className="flex flex-wrap gap-2">
          {expenseNames.map((name) => (
            <li
              key={name}
              className="bg-card flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm"
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    expenseColors.get(normalize(name)) ??
                    "var(--muted-foreground)",
                }}
                aria-hidden="true"
              />
              {name}
            </li>
          ))}
        </ul>

        <AddOwn
          placeholder="Outra categoria de despesa"
          onAdd={expense.add}
          busy={expense.busy !== null}
        />
        {expense.error && (
          <p role="alert" className="text-destructive text-sm">
            {expense.error}
          </p>
        )}
      </section>
    </div>
  );
}
