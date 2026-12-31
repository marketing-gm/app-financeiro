-- Compromissos do período: despesas previstas + parcelas de dívidas,
-- financiamentos e consórcios, para o planejamento não esquecer parcelas.
--
-- Só leitura (função nova); não altera tabelas, dados, sessões nem conexões
-- de IA. Segue o critério dos agregados pessoais do Dashboard: projetos ficam
-- de fora (project_id nulo) e "previsto" ignora cancelados e sem demanda.
-- Parcelas encerradas por quitação antecipada não contam.
--
-- Atrasadas: parcelas com status 'overdue' de meses ANTERIORES ao período,
-- que continuam devidas mesmo fora dele.

create function public.commitments_summary(
  p_workspace uuid,
  p_from date,
  p_to date
)
returns table (
  expenses_planned numeric(14,2),
  installments_planned numeric(14,2),
  installments_paid numeric(14,2),
  installments_open_count integer,
  installments_open_amount numeric(14,2),
  installments_late_count integer,
  installments_late_amount numeric(14,2)
)
language sql stable
as $$
  with scope as (
    select t.*
      from transactions t
     where t.workspace_id = p_workspace
       and app.is_member(t.workspace_id)
       and t.deleted_at is null
       and t.project_id is null
       and t.status not in ('canceled', 'no_demand')
  ),
  installments as (
    select * from scope
     where nature in ('debt_payment', 'consumer_financing')
       and not closed_by_payoff
  ),
  in_period as (
    select * from installments
     where competence_month between date_trunc('month', p_from)::date
                                and date_trunc('month', p_to)::date
  )
  select
    coalesce((select sum(s.planned_amount) from scope s
               where s.nature = 'consumer_expense'
                 and s.competence_month between date_trunc('month', p_from)::date
                                            and date_trunc('month', p_to)::date), 0)::numeric(14,2),
    coalesce((select sum(i.planned_amount) from in_period i), 0)::numeric(14,2),
    coalesce((select sum(i.actual_amount) from in_period i
               where i.status in ('realized', 'partially_realized')), 0)::numeric(14,2),
    (select count(*) from in_period i
      where i.status in ('planned', 'pending', 'overdue', 'partially_realized'))::integer,
    coalesce((select sum(i.planned_amount - coalesce(i.actual_amount, 0)) from in_period i
               where i.status in ('planned', 'pending', 'overdue', 'partially_realized')), 0)::numeric(14,2),
    (select count(*) from installments i
      where i.status = 'overdue'
        and i.competence_month < date_trunc('month', p_from)::date)::integer,
    coalesce((select sum(i.planned_amount - coalesce(i.actual_amount, 0)) from installments i
               where i.status = 'overdue'
                 and i.competence_month < date_trunc('month', p_from)::date), 0)::numeric(14,2);
$$;

revoke execute on function public.commitments_summary(uuid, date, date) from public, anon;
grant execute on function public.commitments_summary(uuid, date, date) to authenticated;
