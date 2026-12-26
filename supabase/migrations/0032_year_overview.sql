-- Gráfico de barras do Dashboard: para cada um dos 12 meses do ano, quanto
-- entrou (receita líquida realizada), quanto saiu (despesas, financiamentos,
-- dívidas e aportes realizados) e quanto sobrou. Mesma fonte e mesmos filtros
-- de monthly_series e do resumo do período; a conta fica no banco e os meses
-- sem lançamento voltam zerados. Não mexe em conexões de IA.

create function public.year_overview(p_workspace uuid, p_year int)
returns table (
  month date,
  income_actual numeric(14,2),
  outflows_actual numeric(14,2),
  free_cash numeric(14,2)
)
language sql stable
as $$
  with months as (
    select generate_series(
             make_date(p_year, 1, 1), make_date(p_year, 12, 1), interval '1 month'
           )::date as m
     where app.is_member(p_workspace)
  ),
  agg as (
    select t.competence_month as m,
           coalesce(sum(coalesce(t.net_amount_actual, t.actual_amount)) filter (
             where t.nature = 'income'), 0)::numeric(14,2) as inc,
           coalesce(sum(t.actual_amount) filter (
             where t.nature in ('consumer_expense', 'consumer_financing',
                                'investment_contribution', 'debt_payment')),
             0)::numeric(14,2) as outf
      from transactions t
     where t.workspace_id = p_workspace
       and t.deleted_at is null
       and t.project_id is null
       and t.status in ('realized', 'partially_realized')
       and t.competence_month between make_date(p_year, 1, 1)
                                  and make_date(p_year, 12, 1)
     group by t.competence_month
  )
  select months.m,
         coalesce(agg.inc, 0)::numeric(14,2),
         coalesce(agg.outf, 0)::numeric(14,2),
         (coalesce(agg.inc, 0) - coalesce(agg.outf, 0))::numeric(14,2)
    from months
    left join agg on agg.m = months.m
   order by months.m;
$$;

grant execute on function public.year_overview(uuid, int) to authenticated;
