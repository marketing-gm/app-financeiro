-- Onboarding obrigatório no primeiro acesso de quem cria uma conta.
--
-- `onboarding_completed_at` nulo = a pessoa ainda precisa passar pelo
-- assistente de primeiros passos (contas, categorias, membros, IA).
-- `onboarding` guarda só o ponto em que parou e as escolhas feitas
-- ({"step": "contas", "members": "solo", "ai": "later"}): o que a pessoa
-- cadastra fica nas tabelas de sempre, não aqui.
--
-- Quem já usa o sistema não é forçado a passar por ele: todas as contas
-- existentes nascem como concluídas. Contas novas entram com nulo, porque
-- app.handle_new_user() só insere a linha de preferências com os padrões.
-- Nada aqui mexe em sessões ou conexões de IA.

alter table user_preferences
  add column onboarding_completed_at timestamptz,
  add column onboarding jsonb not null default '{}'
    check (jsonb_typeof(onboarding) = 'object');

update user_preferences
   set onboarding_completed_at = now()
 where onboarding_completed_at is null;
