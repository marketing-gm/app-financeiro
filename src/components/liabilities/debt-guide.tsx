import { ChevronDown } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

// Explica, em linguagem simples, onde cada coisa deve ser registrada.
// O mesmo texto aparece em Dívidas, Financiamentos e Negócios e Projetos.
export function DebtGuide() {
  return (
    <Card>
      <CardContent>
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
            Dívida, financiamento, consórcio ou projeto: onde registrar?
            <ChevronDown
              className="text-muted-foreground size-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="text-muted-foreground mt-3 flex flex-col gap-3 text-sm">
            <p>
              <strong className="text-foreground">
                Dívida e financiamento são a mesma coisa aqui:
              </strong>{" "}
              dinheiro que você deve e paga aos poucos. O que muda é a{" "}
              <strong className="text-foreground">finalidade</strong>, escolhida
              no cadastro. Ela decide se a parcela entra nos 20% da regra
              50/20/30.
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>
                <strong className="text-foreground">Consumo próprio</strong>:
                casa onde você mora, carro pessoal, móveis, compras parceladas.
                Entra nos 20%.
              </li>
              <li>
                <strong className="text-foreground">Investimento</strong>:
                imóvel para alugar ou revender, terreno. Fica fora dos 20%.
              </li>
              <li>
                <strong className="text-foreground">Projeto comercial</strong>:
                dívida de um negócio ou obra. Fica fora dos 20%.
              </li>
              <li>
                <strong className="text-foreground">Outra</strong>: o que não se
                encaixa nas anteriores. Fica fora dos 20%.
              </li>
            </ul>
            <p>
              <strong className="text-foreground">
                Onde cada coisa aparece:
              </strong>{" "}
              a página <strong className="text-foreground">Dívidas</strong>{" "}
              mostra todas, de qualquer finalidade. A página{" "}
              <strong className="text-foreground">Financiamentos</strong> mostra
              só as de consumo próprio, que são as que contam nos 20%. É a mesma
              dívida vista de dois jeitos, não são cadastros separados.
            </p>
            <p>
              <strong className="text-foreground">Consórcio</strong> é um tipo
              de dívida. Até ser contemplado, o saldo é só um compromisso de
              pagar e não pesa no patrimônio. Depois de marcar a contemplação,
              vira dívida de verdade.
            </p>
            <p>
              <strong className="text-foreground">Projeto não é dívida.</strong>{" "}
              Em Negócios e Projetos ficam os custos, os aportes e as receitas
              da obra ou do negócio. Se você financiou algo do projeto, registre
              a dívida aqui, com finalidade Projeto comercial ou Investimento, e
              lance os custos no projeto.
            </p>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
