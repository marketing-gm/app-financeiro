"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function MockField({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-[11px]">{label}</span>
      <span
        className={cn(
          "bg-background rounded-md border px-2.5 py-1.5 text-sm",
          highlight && "border-primary ring-primary/30 ring-2"
        )}
      >
        {value}
      </span>
    </div>
  );
}

// Ilustração: o desenho é ilustrativo, não é a tela de verdade.
function Illustration({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure className="bg-muted/40 flex flex-col gap-3 rounded-xl border p-4">
      {children}
      <figcaption className="text-muted-foreground text-xs">
        {caption}
      </figcaption>
    </figure>
  );
}

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-3 text-sm">
          <span
            className="bg-primary text-primary-foreground mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
            aria-hidden="true"
          >
            {index + 1}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

const LESSONS = [
  {
    key: "tipos",
    title: "Os tipos de despesa",
    summary: "Como o método separa o seu dinheiro.",
    body: (
      <>
        <p className="text-muted-foreground text-sm">
          O Domínio Financeiro divide a renda em três destinos. Cada despesa que
          você lança cai em um deles, e o Dashboard mostra como você está.
        </p>
        <Illustration caption="Os limites do método: despesas até 50%, financiamentos e dívidas até 20%, aportes e investimentos pelo menos 30%.">
          <div
            className="flex h-4 w-full gap-px overflow-hidden rounded-full"
            aria-hidden="true"
          >
            <span className="bg-flow-expense w-1/2" />
            <span className="bg-flow-financing w-1/5" />
            <span className="bg-flow-invest w-[30%]" />
          </div>
          <ul className="grid gap-2 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2">
              <span
                className="bg-flow-expense size-2.5 rounded-sm"
                aria-hidden="true"
              />
              Despesas · até 50%
            </li>
            <li className="flex items-center gap-2">
              <span
                className="bg-flow-financing size-2.5 rounded-sm"
                aria-hidden="true"
              />
              Financiamentos e dívidas · até 20%
            </li>
            <li className="flex items-center gap-2">
              <span
                className="bg-flow-invest size-2.5 rounded-sm"
                aria-hidden="true"
              />
              Aportes · pelo menos 30%
            </li>
          </ul>
        </Illustration>
        <ul className="text-muted-foreground flex list-disc flex-col gap-1.5 pl-5 text-sm">
          <li>
            Cada despesa tem uma{" "}
            <strong className="text-foreground">categoria</strong> (por exemplo,
            Moradia) e, se quiser, uma{" "}
            <strong className="text-foreground">subcategoria</strong> (Aluguel).
          </li>
          <li>
            <strong className="text-foreground">Aportes não são gasto:</strong>{" "}
            o dinheiro que você investe vira patrimônio, e por isso conta nos
            30%.
          </li>
          <li>
            Financiamentos de investimento ou de projeto ficam fora dos 20%; só
            o que é consumo próprio entra ali.
          </li>
        </ul>
      </>
    ),
  },
  {
    key: "despesa",
    title: "Como lançar uma despesa",
    summary: "Do clique ao primeiro lançamento.",
    body: (
      <>
        <Steps
          items={[
            <>
              No menu, abra <strong>Despesas</strong> e toque em{" "}
              <strong>Nova despesa</strong>.
            </>,
            <>
              Preencha a <strong>descrição</strong> e o <strong>valor</strong>.
            </>,
            <>
              Escolha a <strong>categoria</strong>. Se foi no cartão, escolha o
              cartão: a fatura é calculada sozinha.
            </>,
            <>
              Informe o <strong>vencimento</strong> e a conta de saída.
            </>,
            <>
              Ainda vai pagar? Deixe como <strong>previsto</strong> e marque
              como pago quando pagar. O previsto não some: você compara os dois.
            </>,
          ]}
        />
        <Illustration caption="Ilustração: a tela de Nova despesa tem estes campos, com mais opções (repetição, parcelas, Pix).">
          <div className="grid grid-cols-2 gap-3">
            <MockField label="Descrição" value="Mercado do mês" />
            <MockField label="Valor (R$)" value="850,00" />
            <MockField label="Categoria" value="Alimentação" highlight />
            <MockField label="Vencimento" value="10/01/2027" />
          </div>
        </Illustration>
      </>
    ),
  },
  {
    key: "investimento",
    title: "Investimentos e aportes",
    summary: "Como registrar o que você guarda.",
    body: (
      <>
        <Steps
          items={[
            <>
              Abra <strong>Investimentos</strong> e toque em{" "}
              <strong>Novo investimento</strong>: dê um nome (por exemplo,
              “Reserva de emergência”), escolha o grupo e informe o valor atual.
            </>,
            <>
              Toda vez que guardar dinheiro, toque em{" "}
              <strong>Lançar aporte</strong>, escolha o investimento, o valor, a
              data e a conta de onde saiu o dinheiro.
            </>,
            <>
              Quando o investimento render, registre em{" "}
              <strong>Lançar rendimento</strong>.
            </>,
          ]}
        />
        <Illustration caption="Ilustração: um aporte tira dinheiro da conta e aumenta o investimento. O seu patrimônio cresce, e nada disso conta como despesa.">
          <div className="flex items-center gap-3 text-sm">
            <span className="bg-background rounded-md border px-3 py-2">
              Conta corrente
            </span>
            <ArrowRight
              className="text-muted-foreground size-4"
              aria-hidden="true"
            />
            <span className="bg-background border-flow-invest rounded-md border px-3 py-2">
              Reserva de emergência
            </span>
          </div>
        </Illustration>
      </>
    ),
  },
];

export function Tutorial() {
  const [index, setIndex] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const lesson = LESSONS[index];
  const last = index === LESSONS.length - 1;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-xs">
          Tutorial rápido · lição {index + 1} de {LESSONS.length}
        </p>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <X aria-hidden="true" />
            Pular tutorial
          </Link>
        </Button>
      </div>

      <div className="flex gap-1" aria-hidden="true">
        {LESSONS.map((item, position) => (
          <span
            key={item.key}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              position <= index ? "bg-primary" : "bg-border"
            )}
          />
        ))}
      </div>

      <div
        key={lesson.key}
        className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-5 duration-300 motion-reduce:animate-none"
      >
        <header className="flex flex-col gap-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight outline-hidden sm:text-3xl"
          >
            {lesson.title}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            {lesson.summary}
          </p>
        </header>
        {lesson.body}
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <Button
          type="button"
          variant="ghost"
          disabled={index === 0}
          onClick={() => setIndex((value) => value - 1)}
        >
          <ArrowLeft aria-hidden="true" />
          Anterior
        </Button>
        {last ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline">
              <Link href="/despesas">Lançar minha primeira despesa</Link>
            </Button>
            <Button asChild>
              <Link href="/">
                <Check aria-hidden="true" />
                Concluir e ir ao Dashboard
              </Link>
            </Button>
          </div>
        ) : (
          <Button type="button" onClick={() => setIndex((value) => value + 1)}>
            Próxima lição
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
