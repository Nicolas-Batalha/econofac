# Juntinhos

App para um casal guardar dinheiro juntinho: um saldo conjunto, dividido em metas (casa, carro, habilitação, móveis, casamento), lançamentos do dia a dia e planejamento mensal a partir da renda de cada um. Funciona no navegador do celular e pode ser instalado na tela inicial (PWA).

## Rodar

```bash
npm install
npm run dev          # sem .env abre em modo demonstração (dados de exemplo em memória)
npm test             # testes (Vitest)
npm run build        # checa tipos e gera dist/
```

## Ligar ao Supabase

1. Crie um projeto em supabase.com (plano gratuito).
2. No SQL Editor, rode `supabase/migrations/0001_init.sql`.
3. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Settings → API).
4. Em Authentication → URL Configuration, coloque a URL do site publicado.

Publicação: importe o repositório na Vercel e defina as mesmas variáveis de ambiente. `vercel.json` já manda todas as rotas para o app.

## Estrutura

```
src/
  domain/     regras puras: dinheiro em centavos, saldos, metas, plano do mês (testadas)
  data/       Repository (interface) + SupabaseRepo + MemoryRepo, hooks do TanStack Query, realtime
  ui/         kit visual: ícones SVG, anel e números animados com GSAP, sheet, campos, gráfico
  features/   telas por assunto: auth, couple, home, goals, month, history, settings, transactions
  app/        rotas, guards, barra de navegação
supabase/     schema, RLS e funções (criar/entrar no casal)
docs/         design e plano de implementação
```

Decisões principais:
- **Centavos inteiros** em todo lugar; texto em pt-BR só na borda (`parseBRL`/`formatBRL`).
- **Saldo derivado** das movimentações (`computeBalances`), nunca guardado: não há como os números dos dois celulares divergirem.
- **Repository** isola o Supabase: a UI é testada com `MemoryRepo` e o modo demo usa o mesmo código.
- **Segurança no banco**: RLS limita cada tabela ao casal de quem está logado; entrar num casal só pelo código, no máximo 2 pessoas.
- **Tempo real**: mudanças feitas por um aparecem no celular do outro (Supabase Realtime invalida o cache).
- **Movimento** com GSAP, desligado quando o sistema pede movimento reduzido.
