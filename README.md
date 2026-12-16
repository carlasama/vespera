# Véspera

**Prepare hoje. Só faça amanhã.**

Web app (PWA instalável no celular) para adultos com TDAH transformarem uma intenção em hábito por vez, preparando na véspera o que é difícil fazer na hora. Não é tratamento e não promete cura.

## Rodar no computador

Requer Node 22 (veja `.nvmrc`).

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

## Verificações

```bash
npm run lint       # estilo e erros comuns
npm run typecheck  # tipos do TypeScript
npm test           # testes das regras (src/regras)
npm run e2e        # testes no navegador, incluindo acessibilidade (axe)
```

O GitHub Actions roda todas elas em cada pull request (`.github/workflows/ci.yml`).

## Publicar (Cloudflare Pages)

Na Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**, escolha este repositório e use:

- Framework preset: **None**
- Build command: `npm run build`
- Build output directory: `dist`
- Variável de ambiente: `NODE_VERSION` = `22`

Cada push na `main` publica o app; cada pull request ganha um link de teste próprio.
Os cabeçalhos de segurança ficam em `public/_headers`.

## Conta e sincronização (fase 2)

A conta é opcional: sem ela, tudo fica só no aparelho. Com ela, cada toque é salvo no aparelho
e enviado ao Supabase (São Paulo) quando houver internet; a mudança mais recente de cada linha vence.

1. **Tabelas:** no Supabase, abra **SQL Editor → New query**, cole `supabase/migrations/0001_conta_e_sincronizacao.sql` e clique em **Run**.
2. **Código de 6 dígitos:** em **Authentication → Emails → Magic Link**, troque o texto por um que mostre `{{ .Token }}`; em **Authentication → Sign In / Providers → Email**, deixe **Email OTP Length** em 6.
3. **Chaves:** o endereço do projeto e a chave pública (anon) ficam em `.env.production`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); o endereço também vai em `connect-src` no `public/_headers`.
   A chave anon pode ficar no código: quem protege os dados é o RLS. A chave `service_role` nunca entra no app.

Os testes usam uma nuvem falsa em memória (`e2e/nuvem-falsa.ts`), nunca o Supabase de verdade.

## Estrutura

```
src/
  regras/        regras do método, puras e testadas (tema, sequência, 66 dias…)
  dados/         banco no aparelho (Dexie), ações, sincronização com o Supabase
supabase/        SQL das tabelas, RLS e exclusão de conta
  styles/        marca: tokens.css (cores, fontes, formas) e base.css
  App.tsx        telas
e2e/             testes de ponta a ponta com Playwright
public/icons/    ícones do app (gerados com `npm run icons`)
```

## Marca

- Direção D2 · janelas (dark fantasy): fundo noite `#08091A`, linha lilás `#7C86E8`, texto osso `#EEF1FA`, névoa `#A9B0E0`, janela âmbar `#F2A93B`. Sempre escuro.
- Ícones em pixel gerados em código (`src/ui/pixel.tsx`); cartões em forma de janela (`src/ui/Janela.tsx`).
- Fontes: Pixelify Sans (títulos) e Atkinson Hyperlegible (texto), servidas pelo próprio app.
- Tema automático: escuro do lembrete da véspera até a hora do hábito; claro no resto do dia.

## Privacidade

Dados tratados como pessoais sensíveis (LGPD). Sem venda de dados, sem rastreadores de terceiros, com exportação e exclusão de conta. Os detalhes estão no documento de arquitetura.
