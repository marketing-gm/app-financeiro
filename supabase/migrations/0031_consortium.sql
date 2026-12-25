-- Consórcio: no início a pessoa só paga as parcelas ao grupo (compromisso,
-- que pode ser desfeito saindo do grupo); só depois da contemplação existe a
-- carta de crédito e o saldo vira dívida de fato. Por isso o saldo de um
-- consórcio ainda não contemplado NÃO entra nos passivos do patrimônio.
-- As parcelas continuam sendo pagamentos de dívida, com a finalidade escolhida
-- (só consumo próprio entra nos 20%). Não mexe em conexões de IA.

alter table liabilities
  add column kind text not null default 'debt'
    check (kind in ('debt', 'consortium')),
  add column contemplated_at date,
  add constraint liabilities_contemplated_only_consortium
    check (contemplated_at is null or kind = 'consortium');

-- Passivos = saldo das dívidas + saldo dos consórcios já contemplados.
create or replace function public.net_worth_current(p_workspace uuid)
returns table (
  gross_worth numeric(14,2),
  total_liabilities numeric(14,2),
  net_worth numeric(14,2),
  investments_total numeric(14,2),
  cash_total numeric(14,2)
)
language sql stable
as $$
  with checks as (
    select app.is_member(p_workspace) as ok
  ),
  gross as (
    select coalesce(sum(a.current_value * a.ownership_percent / 100), 0)::numeric(14,2) as v
      from assets a, checks
     where checks.ok
       and a.workspace_id = p_workspace
       and a.status = 'active'
       and a.deleted_at is null
  ),
  debts as (
    select coalesce(sum(l.current_balance), 0)::numeric(14,2) as v
      from liabilities l, checks
     where checks.ok
       and l.workspace_id = p_workspace
       and l.status not in ('settled', 'canceled')
       and l.deleted_at is null
       and (l.kind = 'debt' or l.contemplated_at is not null)
  ),
  inv as (
    select coalesce(sum(i.current_balance), 0)::numeric(14,2) as v
      from investments i, checks
     where checks.ok
       and i.workspace_id = p_workspace
       and i.archived_at is null
       and i.deleted_at is null
  ),
  cash as (
    select coalesce(sum(b.balance), 0)::numeric(14,2) as v
      from account_balances b, checks
     where checks.ok and b.workspace_id = p_workspace
  )
  select gross.v, debts.v, (gross.v - debts.v)::numeric(14,2), inv.v, cash.v
  from gross, debts, inv, cash;
$$;
