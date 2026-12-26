import Link from "next/link";
import { Sparkles } from "lucide-react";

import {
  getCategorySpend,
  getIncomeStatement,
  getMonthlySeries,
} from "@/server/reports/queries";
import { getWealthEvolutionChart } from "@/server/dashboard/queries";
import { getNetWorth } from "@/server/assets/queries";
import { getYieldTotal } from "@/server/investments/queries";
import { listGoalProgress } from "@/server/goals/queries";
import { getProjectFinancials, listProjects } from "@/server/projects/queries";
import { decimalToCents, formatBRL, formatCentsBRL } from "@/lib/finance/money";
import { formatMonthBR } from "@/lib/finance/labels";
import {
  GOAL_STATUS_LABELS,
  GOAL_STATUS_VARIANTS,
  type GoalProgress,
} from "@/lib/finance/goals";
import type { Period } from "@/lib/finance/period";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NyloChart } from "@/app/(app)/nylo/nylo-chart";
import { CategoryTable } from "./category-table";
import { Meter, Panel } from "./panel";
import { ExportMenu } from "./export-menu";

// Progresso da meta exibido sob o número correspondente.
function GoalReflection({ goal }: { goal: GoalProgress }) {
  const pct = goal.progressPercent ? Number(goal.progressPercent) : null;
  return (
    <div className="flex flex-col gap-1">
      {pct !== null && (
        <Meter
          value={String(pct)}
          max="100"
          label={`Progresso da meta ${goal.name}`}
        />
      )}
      <span className="text-muted-foreground text-xs">
        {pct !== null ? `${pct.toLocaleString("pt-BR")}% da ` : "Meta: "}
        meta de{" "}
        <span className="tabular-nums">{formatBRL(goal.targetValue)}</span>
      </span>
    </div>
  );
}

// Relatórios em uma página só: patrimônio, números do período, metas e
// projetos. Tudo vem do banco; aqui só se apresenta.
export async function ReportsView({
  workspaceId,
  de,
  ate,
  canExport,
}: Period & { workspaceId: string; canExport: boolean }) {
  const from = `${de}-01`;
  const to = `${ate}-01`;
  const [
    netWorth,
    yieldTotal,
    wealthChart,
    goals,
    projects,
    projectFin,
    incomes,
    categories,
    series,
  ] = await Promise.all([
    getNetWorth(workspaceId),
    getYieldTotal(workspaceId, from, to),
    getWealthEvolutionChart(workspaceId),
    listGoalProgress(workspaceId),
    listProjects(workspaceId),
    getProjectFinancials(workspaceId),
    getIncomeStatement(workspaceId, from, to),
    getCategorySpend(workspaceId, from, to),
    getMonthlySeries(workspaceId, from, to),
  ]);

  const netWorthGoal = goals.find(
    (g) => g.type === "net_worth" && g.status !== "expired"
  );
  const investedGoal = goals.find(
    (g) =>
      g.type === "investment" && !g.relatedEntityId && g.status !== "expired"
  );
  const activeGoals = goals
    .filter((g) => !["completed", "expired", "not_started"].includes(g.status))
    .slice(0, 5);
  const activeProjects = projects
    .filter((p) => !["canceled", "completed"].includes(p.status))
    .slice(0, 5);
  const yieldCents = decimalToCents(yieldTotal);

  const csv = (tipo: string) =>
    `/api/relatorios/csv?de=${de}&ate=${ate}&tipo=${tipo}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <ExportMenu
          canExport={canExport}
          categoriesHref={csv("categorias")}
          monthlyHref={csv("mensal")}
        />
        <Button size="sm" variant="outline" asChild>
          <Link href="/nylo">
            <Sparkles />
            Pedir resumo à Nylo
          </Link>
        </Button>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <div className="grid grid-cols-1 gap-6 p-5 md:p-6 lg:grid-cols-5 lg:gap-8">
          <div className="flex flex-col justify-center gap-1 lg:col-span-2">
            <h2 className="text-muted-foreground text-sm">
              Patrimônio líquido hoje
            </h2>
            <p className="text-4xl font-semibold tracking-tight tabular-nums md:text-5xl">
              {netWorth ? formatBRL(netWorth.netWorth) : "—"}
            </p>
            {netWorth && (
              <p className="text-muted-foreground text-xs">
                <span className="tabular-nums">
                  {formatBRL(netWorth.grossWorth)}
                </span>{" "}
                em bens, menos{" "}
                <span className="tabular-nums">
                  {formatBRL(netWorth.totalLiabilities)}
                </span>{" "}
                em dívidas
              </p>
            )}
            {netWorthGoal && <GoalReflection goal={netWorthGoal} />}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-sm">
                Total investido
              </span>
              <span className="text-2xl font-semibold tabular-nums">
                {netWorth ? formatBRL(netWorth.investmentsTotal) : "—"}
              </span>
              {investedGoal && <GoalReflection goal={investedGoal} />}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-sm">
                Rendimento no período
              </span>
              <span
                className={`text-2xl font-semibold tabular-nums ${
                  yieldCents < 0n ? "text-destructive" : "text-success"
                }`}
              >
                {yieldCents > 0n ? "+" : ""}
                {formatCentsBRL(yieldCents)}
              </span>
            </div>
          </div>
        </div>

        {wealthChart && (
          <div className="bg-muted/40 flex flex-col gap-2 border-t p-5 md:px-6">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-medium">
                Crescimento do patrimônio e dos investimentos
              </h3>
              <Link
                href="/patrimonio"
                className="text-primary text-sm underline-offset-4 hover:underline print:hidden"
              >
                Ver patrimônio
              </Link>
            </div>
            <NyloChart chart={wealthChart} bare />
          </div>
        )}
      </Card>

      {incomes && (
        <Card className="grid grid-cols-1 gap-0 divide-y py-0 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="flex flex-col gap-1.5 p-5 md:p-6">
            <span className="text-muted-foreground text-sm">
              Receita líquida recebida
            </span>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {formatBRL(incomes.netActual)}
            </span>
            <Meter
              value={incomes.netActual}
              max={incomes.netPlanned}
              className="bg-success"
              label="Receita líquida: realizado sobre o previsto"
            />
            <span className="text-muted-foreground text-xs tabular-nums">
              de {formatBRL(incomes.netPlanned)} previstos
            </span>
          </div>
          <div className="flex flex-col gap-1.5 p-5 md:p-6">
            <span className="text-muted-foreground text-sm">Receita bruta</span>
            <span className="text-2xl font-semibold tabular-nums">
              {formatBRL(incomes.grossActual)}
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">
              de {formatBRL(incomes.grossPlanned)} previstos
            </span>
          </div>
          <div className="flex flex-col gap-1.5 p-5 md:p-6">
            <span className="text-muted-foreground text-sm">Descontos</span>
            <span className="text-2xl font-semibold tabular-nums">
              {formatBRL(incomes.deductionsActual)}
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">
              de {formatBRL(incomes.deductionsPlanned)} previstos
            </span>
          </div>
        </Card>
      )}

      <Panel
        title="Despesas por categoria"
        description="Inclui financiamentos. Clique nos cabeçalhos para ordenar."
      >
        {categories.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Nenhuma despesa categorizada no período.
          </p>
        ) : (
          <CategoryTable rows={categories} />
        )}
      </Panel>

      {series.length > 0 && (
        <Panel title="Mês a mês" description="Valores realizados.">
          <div className="overflow-x-auto">
            <table className="w-full text-sm whitespace-nowrap">
              <thead>
                <tr className="text-muted-foreground border-b text-right text-xs">
                  <th className="py-2 pr-4 text-left font-medium">Mês</th>
                  <th className="py-2 pl-4 font-medium">Receita líquida</th>
                  <th className="py-2 pl-4 font-medium">Despesas</th>
                  <th className="py-2 pl-4 font-medium">Financiamentos</th>
                  <th className="py-2 pl-4 font-medium">Aportes</th>
                  <th className="py-2 pl-4 font-medium">Dívidas</th>
                  <th className="py-2 pl-4 font-medium">Sobrou</th>
                </tr>
              </thead>
              <tbody>
                {series.map((row) => (
                  <tr key={row.month} className="border-b last:border-0">
                    <th
                      scope="row"
                      className="py-2 pr-4 text-left font-normal first-letter:uppercase"
                    >
                      {formatMonthBR(row.month)}
                    </th>
                    {[
                      row.netIncomeActual,
                      row.expensesActual,
                      row.financingActual,
                      row.contributionsActual,
                      row.debtPaymentsActual,
                    ].map((value, index) => (
                      <td
                        key={index}
                        className="py-2 pl-4 text-right tabular-nums"
                      >
                        {formatBRL(value)}
                      </td>
                    ))}
                    <td
                      className={`py-2 pl-4 text-right font-medium tabular-nums ${
                        Number(row.freeCash) < 0 ? "text-destructive" : ""
                      }`}
                    >
                      {formatBRL(row.freeCash)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="Metas em andamento"
          href="/planejamento"
          linkLabel="Ver planejamento"
        >
          {activeGoals.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhuma meta em andamento.
            </p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {activeGoals.map((goal) => (
                <li key={goal.goalId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">{goal.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {goal.progressPercent
                      ? `${Number(goal.progressPercent).toLocaleString("pt-BR")}%`
                      : "—"}
                  </span>
                  <Badge variant={GOAL_STATUS_VARIANTS[goal.status]}>
                    {GOAL_STATUS_LABELS[goal.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Projetos"
          description="Resultado líquido de cada projeto."
          href="/projetos"
          linkLabel="Ver projetos"
        >
          {activeProjects.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhum projeto ativo.
            </p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {activeProjects.map((project) => {
                const fin = projectFin.get(project.id);
                return (
                  <li
                    key={project.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <Link
                      href={`/projetos/${project.id}`}
                      className="min-w-0 flex-1 truncate hover:underline"
                    >
                      {project.name}
                    </Link>
                    {fin && (
                      <span
                        className={`font-medium tabular-nums ${
                          Number(fin.netResult) < 0
                            ? "text-destructive"
                            : "text-success"
                        }`}
                      >
                        {formatBRL(fin.netResult)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
