# Juntinhos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA para um casal controlar o dinheiro conjunto, metas e planejamento mensal, sincronizado entre os dois celulares.

**Architecture:** React SPA organizada por feature. Regras de negócio em funções puras (`src/domain`) testadas com Vitest. Acesso a dados atrás de uma interface `Repository` com duas implementações: Supabase (produção, com realtime) e memória (modo demo `VITE_DEMO=1`, usado para testes de UI e screenshots). TanStack Query faz cache; eventos realtime invalidam as queries.

**Tech Stack:** Vite 6, React 19, TypeScript strict, react-router 7, @tanstack/react-query 5, @supabase/supabase-js 2, GSAP 3 (@gsap/react), vite-plugin-pwa, Vitest + Testing Library, @fontsource (fontes self-hosted), SVG próprio para ícones e gráficos (sem biblioteca de gráficos).

**Spec:** docs/superpowers/specs/2026-12-13-juntinhos-design.md

## Global Constraints
- Dinheiro sempre em centavos inteiros (`Cents = number`); formatação pt-BR "R$ 1.234,56".
- Toda copy em português, sentence case.
- Mobile-first 375px; funciona em desktop (coluna central máx. 480px).
- Ícones e gráficos em SVG inline próprio; nenhum emoji na UI.
- Animações com GSAP; respeitar `prefers-reduced-motion` (sem animação).
- Visual baseado no FinTrack: fundo escuro, destaque verde-limão.
- Um casal tem no máximo 2 membros; RLS restringe tudo ao casal do usuário.
- Planos gratuitos Supabase/Vercel.

## Review Focus
- Digitar "1.234,56", "10,5", "10" ou lixo no campo de valor → valor correto ou erro claro (Task 2: testes de `parseBRL`).
- Meta com prazo vencido ou sem prazo → sem divisão por zero, "guardar por mês" = restante ou ausente (Task 2: `goalProgress`).
- Renda zero dos dois no plano mensal → sugestão divide igualmente; arredondamento soma exatamente o total (Task 2: `suggestContributions`).
- Excluir meta com dinheiro → o dinheiro volta ao saldo livre (FK `on delete set null` + `computeBalances` ignora goal_in/out sem meta; Task 2 teste + Task 3 SQL).
- Terceira pessoa tentando entrar com o código → recusada com mensagem (Task 3 função `join_couple`; Task 6 mostra erro).

---

### Task 1: Scaffold do projeto
**Files:** `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `src/styles/tokens.css`, `src/styles/global.css`, `src/test/setup.ts`, `.env.example`, `.gitignore`, `README.md`
- [ ] Criar app Vite React-TS; instalar deps do Tech Stack; Vitest com jsdom e `src/test/setup.ts` (jest-dom).
- [ ] Tokens CSS (cores, tipografia, espaçamento, raios) conforme o plano visual (seção "Visual" abaixo); fontes via @fontsource.
- [ ] PWA: manifest pt-BR (nome "Juntinhos", tema escuro), ícone SVG.
- [ ] Teste smoke `src/app/App.test.tsx`: renderiza sem erro. `npm test` e `npm run build` passam.
- [ ] Commit.

### Task 2: Domínio (funções puras, TDD)
**Files:** `src/domain/types.ts`, `money.ts`, `dates.ts`, `balances.ts`, `goals.ts`, `plan.ts` + `*.test.ts`

**Interfaces (Produces):**
```ts
type Cents = number
type TxType = 'deposit' | 'expense' | 'goal_in' | 'goal_out'
interface Member { id: string; coupleId: string; name: string; color: string }
interface Couple { id: string; name: string; inviteCode: string }
interface Goal { id: string; coupleId: string; name: string; icon: GoalIcon; target: Cents; deadline: string | null; sortOrder: number }
type GoalIcon = 'house' | 'car' | 'license' | 'sofa' | 'rings' | 'plane' | 'piggy'
interface Category { id: string; coupleId: string; name: string; icon: CategoryIcon; sortOrder: number }
type CategoryIcon = 'cart' | 'bolt' | 'party' | 'bus' | 'dots'
interface Transaction { id: string; coupleId: string; type: TxType; amount: Cents; categoryId: string | null; goalId: string | null; memberId: string; date: string /*YYYY-MM-DD*/; note: string | null; isContribution: boolean; createdAt: string }
interface MonthPlan { id: string; coupleId: string; month: string /*YYYY-MM*/; savingsTarget: Cents; spendingLimit: Cents; incomes: MemberIncome[]; categoryLimits: CategoryLimit[] }
interface MemberIncome { memberId: string; income: Cents; contribution: Cents }
interface CategoryLimit { categoryId: string; limit: Cents }
interface WeddingItem { id: string; coupleId: string; name: string; price: Cents; bought: boolean; sortOrder: number }

formatBRL(c: Cents): string                    // 123456 -> "R$ 1.234,56"; -500 -> "-R$ 5,00"
parseBRL(input: string): Cents | null          // aceita "R$", pontos de milhar, vírgula decimal
monthKey(date: string): string                 // "2026-12-13" -> "2026-12"
monthsUntil(today: string, deadline: string): number  // (y2-y1)*12+(m2-m1)
computeBalances(txs: Transaction[]): { total: Cents; free: Cents; byGoal: Record<string, Cents> }
goalProgress(goal: Goal, saved: Cents, today: string): { saved: Cents; remaining: Cents; ratio: number; monthsLeft: number | null; perMonth: Cents | null }
suggestContributions(incomes: { memberId: string; income: Cents }[], total: Cents): { memberId: string; contribution: Cents }[]
monthSummary(plan: MonthPlan | null, txs: Transaction[], month: string): { contributedBy: Record<string, Cents>; saved: Cents; spent: Cents; spentByCategory: Record<string, Cents>; remainingToSpend: Cents | null }
```
- [ ] Testes que falham, depois implementação, para:
  - `parseBRL`: "1.234,56"→123456; "10,5"→1050; "10"→1000; "R$ 7,00"→700; "0,01"→1; ""→null; "abc"→null; "-5"→null; "1,234"→null.
  - `formatBRL`: 123456→"R$ 1.234,56"; 0→"R$ 0,00"; -500→"-R$ 5,00" (normalizar espaço não-quebrável).
  - `computeBalances`: deposit 1000 + expense 300 + goal_in 400 (g1) + goal_out 100 (g1) → total 700, byGoal {g1:300}, free 400; goal_in com goalId null é ignorado em byGoal (free inclui).
  - `goalProgress`: target 1000, saved 250 → remaining 750, ratio .25; saved > target → remaining 0, ratio 1; sem prazo → monthsLeft/perMonth null; today 2026-12-13, deadline 2027-06-30, remaining 600 → monthsLeft 6, perMonth 100 (arredonda pra cima); prazo vencido → monthsLeft 0, perMonth = remaining.
  - `suggestContributions`: rendas 300000/200000, total 100000 → 60000/40000; total 100 com 3 partes ímpares soma exatamente 100 (resto vai para maior renda); rendas zero → divide igual.
  - `monthSummary`: considera só txs do mês; contributedBy soma deposits com isContribution por membro; saved = goal_in − goal_out; remainingToSpend = spendingLimit − spent (null sem plano).
- [ ] `npm test` verde. Commit.

### Task 3: Banco Supabase
**Files:** `supabase/migrations/0001_init.sql`, `supabase/seed-notes.md`
- [ ] Tabelas: `couples(id, name, invite_code unique, created_at)`, `members(id = auth.uid PK, couple_id, name, color)`, `goals`, `categories`, `transactions` (check amount > 0; type check; goal_id FK `on delete set null`; category_id FK `on delete set null`), `month_plans(unique couple_id+month)`, `member_incomes(plan_id, member_id, income, contribution, PK plan+member)`, `category_limits(plan_id, category_id, limit_cents)`, `wedding_items`. Colunas snake_case; valores `bigint` em centavos.
- [ ] Função `my_couple_id()` security definer; RLS em todas as tabelas: `couple_id = my_couple_id()` (filhos de plano via join).
- [ ] RPCs security definer: `create_couple(p_name text, p_member_name text) returns couples` (gera código de 6 letras, cria membro, insere 5 metas e 5 categorias padrão); `join_couple(p_code text, p_member_name text)` → erro `'couple_full'` se já há 2 membros, `'invalid_code'` se não existe, `'already_member'`.
- [ ] Publicação realtime para transactions, goals, categories, month_plans, member_incomes, category_limits, wedding_items, members.
- [ ] Validar SQL aplicando num projeto Supabase quando autorizado (Task 12); aqui, revisão manual. Commit.

### Task 4: Camada de dados
**Files:** `src/data/repository.ts` (interface), `src/data/supabaseRepo.ts`, `src/data/memoryRepo.ts` (+ `memoryRepo.test.ts`), `src/data/mappers.ts`, `src/data/queries.ts` (hooks), `src/data/realtime.ts`, `src/data/RepoProvider.tsx`, `src/features/auth/AuthProvider.tsx`
**Interfaces (Produces):**
```ts
interface Repository {
  getSession(): Promise<{ userId: string } | null>; onAuthChange(cb: (userId: string | null) => void): () => void
  signIn(email: string, password: string): Promise<void>; signUp(email: string, password: string): Promise<void>; signOut(): Promise<void>
  getMe(): Promise<Member | null>; getCouple(): Promise<Couple | null>; listMembers(): Promise<Member[]>
  createCouple(name: string, memberName: string): Promise<Couple>; joinCouple(code: string, memberName: string): Promise<Couple>
  listGoals(): Promise<Goal[]>; saveGoal(g: Omit<Goal,'id'|'coupleId'> & { id?: string }): Promise<Goal>; deleteGoal(id: string): Promise<void>
  listCategories(): Promise<Category[]>; saveCategory(...); deleteCategory(id: string): Promise<void>
  listTransactions(): Promise<Transaction[]>; saveTransaction(t: Omit<Transaction,'id'|'coupleId'|'createdAt'> & { id?: string }): Promise<Transaction>; deleteTransaction(id: string): Promise<void>
  getMonthPlan(month: string): Promise<MonthPlan | null>; saveMonthPlan(p: Omit<MonthPlan,'id'|'coupleId'>): Promise<MonthPlan>
  listWeddingItems(): Promise<WeddingItem[]>; saveWeddingItem(...); deleteWeddingItem(id: string): Promise<void>
  subscribe(onChange: (table: string) => void): () => void
}
```
Hooks: `useGoals()`, `useCategories()`, `useTransactions()`, `useMembers()`, `useMonthPlan(month)`, `useWeddingItems()`, `useBalances()` (deriva de `computeBalances`), mutations `useSaveTransaction()` etc. com invalidação. Query keys: `['goals']`, `['transactions']`, `['monthPlan', month]`…
- [ ] `memoryRepo` com dados demo (casal "Nicolas & namorada" → usar "Você" e "Amor"), testado: join numa casa cheia lança `'couple_full'`; deleteGoal devolve dinheiro ao livre via `computeBalances`.
- [ ] `RepoProvider` escolhe implementação por `import.meta.env.VITE_DEMO`. Realtime chama `queryClient.invalidateQueries({ queryKey: [table→key] })`.
- [ ] Testes verdes. Commit.

### Task 5: Kit de UI
**Files:** `src/ui/Icon.tsx` (SVG paths próprios: house, car, license, sofa, rings, plane, piggy, cart, bolt, party, bus, dots, plus, home, target, calendar, list, settings, arrow-up, arrow-down, check, close, trash, edit, logout, copy), `Ring.tsx`, `AnimatedNumber.tsx`, `Sheet.tsx`, `Button.tsx`, `Field.tsx`, `MoneyInput.tsx`, `ProgressBar.tsx`, `DonutChart.tsx`, `BottomNav.tsx`, `EmptyState.tsx`, `src/ui/motion.ts` (helpers GSAP + reduced motion) + testes.
- [ ] `Ring({ ratio, size, stroke })`: SVG com `stroke-dasharray`; GSAP anima o dashoffset de 0 até ratio. Teste: `ratio` clampado 0..1 → `data-ratio`.
- [ ] `AnimatedNumber({ value })`: GSAP tween do número, texto via `formatBRL`; em reduced motion mostra direto. Teste: renderiza valor final formatado com reduced motion.
- [ ] `Sheet({ open, onClose, title, children })`: bottom sheet, GSAP entra/sai, ESC e backdrop fecham, foco preso.
- [ ] `MoneyInput`: `inputMode="decimal"`, usa `parseBRL`; teste: digitar "12,50" chama onChange(1250); "x" mostra "Valor inválido".
- [ ] `DonutChart` / `ProgressBar` em SVG puro.
- [ ] Commit.

### Task 6: Entrar, cadastrar e casal
**Files:** `src/features/auth/AuthPage.tsx`, `src/features/couple/CouplePage.tsx`, `src/app/routes.tsx`, `src/app/Guards.tsx`
- [ ] Rotas: sem sessão → `/entrar`; com sessão sem casal → `/casal`; senão app com BottomNav (`/`, `/metas`, `/metas/:id`, `/mes`, `/historico`, `/ajustes`).
- [ ] AuthPage: alterna Entrar/Criar conta; erros em português ("E-mail ou senha incorretos").
- [ ] CouplePage: "Criar nosso espaço" (nome do casal + seu nome) ou "Entrar com código"; mapeia erros `couple_full`→"Esse espaço já tem duas pessoas.", `invalid_code`→"Código não encontrado. Confira com seu par."
- [ ] Teste (memoryRepo): código inválido mostra a mensagem. Commit.

### Task 7: Início
**Files:** `src/features/home/HomePage.tsx`, `src/features/home/*.tsx`
- [ ] Saldo do casal (AnimatedNumber, momento de entrada orquestrado com GSAP timeline), saldo livre (aviso se negativo: "Os gastos passaram do saldo livre. Tire de uma meta para cobrir."), "Pode gastar este mês", "Guardado este mês de X", carrossel de metas (Ring), 5 últimas movimentações.
- [ ] Teste com memoryRepo: mostra total formatado e nome das metas. Commit.

### Task 8: Lançar movimentação + Histórico
**Files:** `src/features/transactions/TransactionSheet.tsx`, `TransactionRow.tsx`, `src/features/history/HistoryPage.tsx`, `src/app/TxSheetContext.tsx`
- [ ] Sheet aberto pelo "+" da BottomNav: segmentado (Depósito, Gasto, Guardar na meta, Tirar da meta), MoneyInput com foco automático, categoria (gasto), meta (guardar/tirar), quem fez, data, nota, "Conta como contribuição do mês" (depósito, marcado por padrão). Botão "Salvar". Tirar mais que o saldo da meta → erro "A meta só tem R$ X."
- [ ] Histórico agrupado por dia, filtros mês/tipo/pessoa; toque abre o sheet em modo edição com "Excluir".
- [ ] Testes: salvar gasto cria transação; tirar além do saldo mostra erro. Commit.

### Task 9: Metas + lista do casamento
**Files:** `src/features/goals/GoalsPage.tsx`, `GoalDetailPage.tsx`, `GoalForm.tsx`, `WeddingList.tsx`
- [ ] Lista de cartões (Ring, guardado, falta, "Guardem R$ N por mês até mmm/aaaa"); criar/editar/excluir meta (confirmação: "O dinheiro desta meta volta para o saldo livre.").
- [ ] Detalhe: histórico da meta, botões Guardar/Tirar (abrem sheet pré-preenchido). Meta com ícone `rings` mostra WeddingList: itens, preço, marcar comprado, total previsto vs. comprado.
- [ ] Teste: marcar item atualiza total comprado. Commit.

### Task 10: Mês
**Files:** `src/features/month/MonthPage.tsx`, `PlanEditor.tsx`, `MonthProgress.tsx`
- [ ] Navegação entre meses. Sem plano → CTA "Planejar dezembro". Editor: renda de cada membro; total para o casal com botão "Sugerir divisão" (`suggestContributions`); meta de guardar e limite de gastos (soma deve ≤ total, aviso se não); limite por categoria.
- [ ] Acompanhamento: contribuição de cada um vs. combinado, guardado vs. meta, gasto vs. limite (DonutChart por categoria + ProgressBars).
- [ ] Teste: "Sugerir divisão" preenche 60/40 para rendas 3000/2000. Commit.

### Task 11: Ajustes
**Files:** `src/features/settings/SettingsPage.tsx`
- [ ] Perfil (nome, cor), código de convite com copiar, membros, categorias (criar/renomear/excluir), sair. Commit.

### Task 12: Verificação e publicação
- [ ] `npm test`, `npm run build`, lint verdes.
- [ ] Screenshots Playwright em modo demo (375×812) das telas principais; revisar visual e corrigir.
- [ ] Com autorização do usuário: criar projeto Supabase, aplicar migração, configurar `.env`; criar projeto Vercel. Commit e push.

---

## Visual (plano do frontend-design)
- **Cores:** fundo `#0E100D` (preto-esverdeado), superfície `#181B16`, superfície 2 `#22261F`, texto `#F2F4EC`, texto suave `#9AA391`, destaque limão `#C6F432`, apoio pêssego `#FFB38A` (o "outro" membro / gastos), perigo `#FF6B5E`.
- **Tipografia:** "Bricolage Grotesque" para números e títulos (personalidade, números grandes e gordos); "Inter Tight"… substituído por "Figtree" no texto (redonda, amigável). Escala 12/14/16/20/28/44.
- **Assinatura:** os anéis das metas com ícones SVG desenhados à mão no centro — é o único elemento ousado; o resto fica quieto. Cada membro tem uma cor (limão / pêssego) usada em contribuições e avatares.
- **Movimento:** uma timeline GSAP ao abrir o Início (saldo conta, anéis enchem); movimento como resposta: sheet sobe, item salvo pulsa. Nada mais.
