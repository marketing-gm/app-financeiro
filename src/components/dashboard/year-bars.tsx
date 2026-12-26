"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatBRL } from "@/lib/finance/money";

export type YearBarsRow = {
  // "AAAA-MM"
  month: string;
  income: string;
  outflows: string;
  freeCash: string;
};

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const compact = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Três barras por mês. Os valores já vêm somados do banco; aqui só viram
// número para desenhar.
export function YearBars({ rows }: { rows: YearBarsRow[] }) {
  const data = rows.map((row) => ({
    label: MONTHS[Number(row.month.slice(5, 7)) - 1],
    Receita: Number(row.income),
    Despesa: Number(row.outflows),
    Sobrou: Number(row.freeCash),
  }));

  return (
    // `tabular-nums` faz o modo "Ocultar valores" borrar o gráfico também.
    <div
      className="tabular-nums h-72 w-full"
      role="img"
      aria-label="Receita, despesa e quanto sobrou em cada mês do ano"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} barCategoryGap="22%">
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} vertical={false} />
          <XAxis dataKey="label" fontSize={12} tickLine={false} interval={0} />
          <YAxis
            fontSize={11}
            width={52}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => compact.format(Number(value))}
          />
          <Tooltip
            formatter={(value) => formatBRL(Number(value).toFixed(2))}
            cursor={{ fillOpacity: 0.08 }}
          />
          <Legend
            itemSorter={null}
            formatter={(value) => (
              <span className="text-foreground text-xs">{value}</span>
            )}
          />
          <Bar dataKey="Receita" fill="var(--success)" radius={[3, 3, 0, 0]} />
          <Bar
            dataKey="Despesa"
            fill="var(--destructive)"
            radius={[3, 3, 0, 0]}
          />
          <Bar
            dataKey="Sobrou"
            fill="var(--flow-expense)"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
