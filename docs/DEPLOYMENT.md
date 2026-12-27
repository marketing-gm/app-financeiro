# DOMÍNIO FINANCEIRO — Deploy (Supabase + Vercel)

## 1. Variáveis de ambiente

`.env.example` (criado na Fase 1) documenta todas — sem valores reais:

| variável                         | escopo               | descrição                                     |
| -------------------------------- | -------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`       | cliente+servidor     | URL do projeto Supabase                       |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | cliente+servidor     | chave pública (RLS decide o acesso)           |
| `SUPABASE_SERVICE_ROLE_KEY`      | **somente servidor** | rotinas administrativas/cron; nunca no bundle |
| `NEXT_PUBLIC_APP_URL`            | cliente+servidor     | URL canônica do app (links de convite/e-mail) |
| `ANTHROPIC_API_KEY`              | **somente servidor** | chave da Anthropic/Claude (`sk-ant-...`)      |
| `ANTHROPIC_MODEL`                | servidor             | modelo da Nylo (padrão `claude-opus-4-8`)     |
| `NYLO_DAILY_MESSAGE_LIMIT`       | servidor             | teto de mensagens/usuário/dia (padrão 100)    |
| `ANTHROPIC_INPUT_COST_PER_MTOK`  | servidor             | custo USD/1M tokens de entrada (opcional)     |
| `ANTHROPIC_OUTPUT_COST_PER_MTOK` | servidor             | custo USD/1M tokens de saída (opcional)       |
| `APP_ENCRYPTION_KEY`             | **somente servidor** | criptografia de campos sensíveis              |
| `MARKET_DATA_PROVIDER`           | servidor             | provedor de cotações (vazio = desativado)     |
| `CRON_SECRET`                    | servidor             | autenticação dos endpoints de cron            |
| `AI_ALLOWED_REDIRECT_HOSTS`      | servidor             | domínios extras de IA aceitos (opcional)      |

Regra: segredos jamais com prefixo `NEXT_PUBLIC_`; jamais commitados.

Retenção de conversas e teto mensal de mensagens da Nylo são configurações
POR WORKSPACE no banco (`workspace_settings.nylo_retention_days` /
`nylo_monthly_message_limit`), não variáveis de ambiente.

## 2. Supabase

1. Criar projeto (região `sa-east-1`).
2. **Auth**: habilitar e-mail/senha; confirmação de e-mail ON em produção;
   Site URL = `NEXT_PUBLIC_APP_URL`; Redirect URLs:
   `https://<app>/auth/callback`, `https://<app>/redefinir-senha`,
   `http://localhost:3000/**` (dev). Templates de e-mail em pt-BR
   (confirmação, recuperação, convite).
3. **Migrations**: aplicar as 13 (`0001`–`0013`) na ordem — via
   `supabase db push`/`supabase migration up`, ou colando o SQL no SQL
   Editor. Imutáveis após merge.
4. **Seeds** (sem `seed.sql` separado): categorias padrão, `role_permissions`
   e presets de custo de projeto são semeados automaticamente pelas próprias
   migrations — categorias por trigger no cadastro (`handle_new_user` →
   `handle_new_workspace`), presets por trigger na criação do projeto.
5. **Storage** (opcional, só para upload de documentos de projeto): bucket
   `project-documents` privado com policies por workspace.
6. Desenvolvimento local: `supabase start` (Docker) + `supabase db reset`.
   Testes de RLS: `npm run test:rls` (sobe um PostgreSQL local próprio).

**Conector de IA**: além das migrações 0027 e 0028, ligar o servidor OAuth 2.1 (ver
`AI_CONNECTOR.md` §6).

## 3. Vercel

1. Importar o repositório; framework Next.js (detecção automática).
2. Configurar todas as variáveis de ambiente (Production/Preview separados —
   ideal: projeto Supabase de staging para Previews).
3. **Cron jobs** (`vercel.json`), autenticados por `CRON_SECRET`
   (a Vercel envia `Authorization: Bearer $CRON_SECRET`):
   - `/api/cron/daily` (06:00 UTC = 03:00 em Recife) → RPC
     `run_daily_maintenance()`: marca atrasos, estende o horizonte das
     recorrências (+12 meses), recomputa alertas de todos os workspaces
     (impersonando o dono de cada um) e expira conversas da Nylo;
   - `/api/cron/monthly` (dia 1, 06:30 UTC) → RPC
     `create_monthly_snapshots()`: snapshot patrimonial de todos os
     workspaces.
4. Build: `next build` (inclui typecheck). O deploy de produção é feito pelo
   GitHub Actions (`.github/workflows/vercel-producao.yml`) e só acontece
   depois que `.github/workflows/ci.yml` passar (§3.3).
5. **Região**: `vercel.json` fixa as funções em `gru1` (São Paulo), ao lado
   do Supabase `sa-east-1` — cada consulta deixa de atravessar o continente.
   Se o projeto Supabase estiver em outra região, ajuste `regions`.
6. **Crons só rodam no deployment de Production.** Confira em Settings →
   Cron Jobs que os dois jobs aparecem e executam (aba Logs).

## 3.1 Anti-pausa do Supabase (plano gratuito)

O plano gratuito pausa o projeto após 7 dias sem atividade no banco.
Proteções:

- O cron diário chama `pingDatabase()` **antes** de validar o
  `CRON_SECRET`: mesmo com segredo/service_role ausentes ele gera atividade
  real no Postgres (função `public.keepalive()`, migration 0021, executável
  pela chave anon e sem acesso a dados).
- `GET /api/keepalive` (público, sem dados): rede de segurança
  independente da Vercel — cadastre em um monitor gratuito (cron-job.org ou
  UptimeRobot) a cada 12–24 h.
- Alternativa definitiva: plano pago do Supabase (não pausa).

## 3.2 Alertas de erro (sininho)

Os erros inesperados ficam no próprio banco (tabela `error_events`, migration 0034) e aparecem no sininho do cabeçalho, **só para o administrador da
plataforma**. Não há serviço externo nem conta a criar.

- Quem é administrador: tabela `platform_admins`. A migration cadastra a
  conta mais antiga (quem criou o sistema). Para incluir outra pessoa:
  `insert into platform_admins select id from auth.users where email = '...';`
  Para remover: `delete from platform_admins where user_id = '...';`
- O sininho mostra a contagem de erros em aberto, onde ocorreram, quantas
  vezes, a última vez (horário de Recife), o código do erro (o mesmo que a
  pessoa vê na tela de erro) e os detalhes técnicos. "Resolver" fecha um;
  "Resolver todos" fecha os abertos. Se o mesmo erro voltar, ele reabre.
- Erros iguais são somados em uma linha. Guardamos 90 dias e no máximo 500
  tipos de erro.
- Precisa de `SUPABASE_SERVICE_ROLE_KEY` no servidor (já exigida pelos crons).
  Sem ela, os erros continuam só no log da Vercel.
- Privacidade: ver `docs/SECURITY.md` §6.1.

## 3.3 Bloqueio de testes antes de publicar

`ci.yml` roda três grupos em paralelo; qualquer falha impede o deploy:

- **Lint, tipos e testes unitários** (`npm run lint`, `typecheck`, `test`);
- **Banco** (`npm run test:rls`): sobe um PostgreSQL 16 limpo, aplica todas as
  migrations e roda os testes de RLS;
- **Telas** (`npm run test:e2e`): Playwright (desktop e celular).

O `build` não é repetido: o `vercel build` do próprio deploy já o executa e
aborta a publicação se falhar. O mesmo `ci.yml` roda em pull requests. Para
reverter uma publicação ruim, use Deployments → Rollback na Vercel.

## 4. Scripts (`package.json`)

```
dev, build, start, lint, typecheck, test, test:watch, test:rls, test:e2e,
format, format:check
```

## 5. Checklist de go-live

- [ ] 13 migrations aplicadas na ordem (seeds automáticos, sem seed.sql)
- [ ] RLS ativa em todas as tabelas (query de verificação no CI)
- [ ] Confirmação de e-mail ON; URLs de redirect corretas
- [ ] Templates de e-mail em pt-BR revisados
- [ ] Variáveis configuradas na Vercel (nenhum segredo com `NEXT_PUBLIC_`)
- [ ] Crons ativos e autenticados
- [ ] `lint`, `typecheck`, `test`, `test:rls`, `test:e2e`, `build` verdes no CI
- [ ] Testes de segurança (SECURITY.md §9) verdes contra staging
- [ ] `ANTHROPIC_API_KEY` configurada e Nylo validada ponta-a-ponta em staging
- [ ] Rate limits da Nylo configurados
- [ ] Domínio + HTTPS + Site URL atualizada
- [ ] Backup automático do Supabase habilitado
- [ ] Migration 0034 aplicada e conta administradora conferida (sininho visível)
