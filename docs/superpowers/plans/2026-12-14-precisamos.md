# Precisamos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a shared "what we need" list. Each item can be marked bought, optionally recording it as an expense.

**Architecture:** Pure helpers live in `src/domain/needs.ts`. Two new repository resources, need lists and need items, are implemented in both the Memory and Supabase repositories and exposed through react-query hooks with realtime invalidation. A new feature folder, `src/features/needs`, holds the screens. The existing TransactionSheet gains `note` and `onSaved` in its preset.

**Spec:** `docs/superpowers/specs/2026-12-14-precisamos-design.md`

## Global Constraints
- Money is cents, and `price` may be null. The estimate sums only the prices that are filled in.
- A bought item is hidden from the screen once `boughtAt` is more than 30 days before now.
- All copy is in pt-BR, with SVG icons. GSAP is skipped under reduced motion.

## Review Focus
- Closing the transaction sheet without saving leaves the item pending. Task 3 test.
- Deleting a list asks for confirmation with the item count. Task 4 test.
- When no item has a price, the card and the subtotals show no "~R$". Task 1 and Task 4 tests.
- When the couple has no lists, the page shows an empty state with a "Criar lista" action. Task 4.

### Task 1: Domain
- Create `src/domain/needs.ts`:
  - `visibleItems(items: NeedItem[], now: Date): NeedItem[]` puts pending items first (oldest createdAt first), then bought items (newest boughtAt first), and drops bought items older than 30 days.
  - `needsSummary(items: NeedItem[]): { pending: number; estimate: Cents; priced: number }`
- Write the tests in `src/domain/needs.test.ts` first, covering ordering, the 30-day cutoff (29 days is kept, 31 days is dropped) and the summary with null prices.
- Types go in `src/domain/types.ts`:
  - `NeedList {id, coupleId, name, icon: CategoryIcon, categoryId: string|null, sortOrder}`
  - `NeedItem {id, coupleId, listId, name, price: Cents|null, requestedBy: string, boughtAt: string|null, createdAt: string}`
  - Add `'makeup'` to `CATEGORY_ICONS`, with a lipstick path in Icon.tsx.

### Task 2: Data
- Repository additions, mirroring the categories methods:
  - `listNeedLists`, `saveNeedList(NeedListInput)`, `deleteNeedList(id)`
  - `listNeedItems`, `saveNeedItem(NeedItemInput)`, `deleteNeedItem(id)`
  - `Table` gains `'need_lists' | 'need_items'`.
- MemoryRepo: createCouple seeds Casa (`house`) and Maquiagem (`makeup`). The demo seed gets 4 items, one of them bought. `deleteNeedList` also deletes its items.
- Supabase: mappers, methods, and `TABLES` for realtime.
- Queries: `keys.needLists` and `keys.needItems`, the hooks `useNeedLists`, `useNeedItems`, `useSaveNeedList`, `useDeleteNeedList` (which invalidates items), `useSaveNeedItem` and `useDeleteNeedItem`, plus the realtime mapping.
- Migration `0004_needs.sql`:
  - Create the tables with checks: name 1–40, price ≥ 0, icon in the list.
  - RLS `for all` by couple. On items, the `with check` also requires `list_id` and `requested_by` to belong to the couple.
  - Add both tables to `supabase_realtime`.
  - Seed lists for the existing couples.
  - `create or replace create_couple` with the two extra inserts.
  - Add `makeup` to the categories icon check.
- Tests in `memoryRepo.test.ts` first: a new couple has lists [Casa, Maquiagem]; deleting a list removes its items.

### Task 3: Page with items
- Route `/precisamos` → `NeedsPage`. Header "Precisamos" with an action button "+ Item".
- The ChipGroup "Lista" offers Tudo plus each list.
- Each list section shows its icon, name and subtotal (`~R$ X` only when the estimate is above 0), then its items.
- Item row:
  - a circle button with aria-label `Marcar <nome> como comprado` (or `Desmarcar <nome>` for a bought item, which clears `boughtAt`);
  - the name, which opens the edit sheet;
  - the price and the requester's Avatar.
- `ItemSheet` (title "Novo item" or "Editar item") has the fields Nome, Preço (optional MoneyInput), and a "Lista" ChipGroup. It has Salvar, and Excluir when editing.
- `BoughtSheet` (title `Comprou <nome>?`) has two buttons:
  - "Lançar como gasto" closes the sheet and calls `tx.open({ type: 'expense', amount: price ?? undefined, categoryId: list.categoryId ?? undefined, note: name, onSaved: () => markBought })`;
  - "Só marcar como comprado".
- TransactionSheet: `TxPreset` gains `note?: string` and `onSaved?: () => void`. The note pre-fills the Descrição field, and `onSaved` runs after a successful save.
- Tests first, in `needs.test.tsx`, using the demo repo:
  - add an item and see it;
  - "Só marcar" moves it to bought (aria-label now says Desmarcar);
  - "Lançar como gasto", then Salvar, creates an expense with the note equal to the item name and marks the item bought;
  - "Lançar como gasto", then closing the sheet, leaves the item pending.

### Task 4: Lists and Home card
- The button "Listas" in the NeedsPage header opens `ListsSheet`. It lets you rename lists (on blur), pick an icon (same grid as CategoryAppearance, so extract a shared `IconPicker` into `src/ui/IconPicker.tsx` and reuse it in both), choose a "Categoria do gasto" ChipGroup (Nenhuma plus the categories), add a list, and delete one. Deleting asks `window.confirm("Apagar a lista <nome> e <n> itens?")`.
- With no lists, the page shows an EmptyState "Nenhuma lista ainda." with a button "Criar lista".
- Home card: a Link to `/precisamos` reading "Precisamos", then `<n> itens` and, when the estimate is above 0, `· ~R$ X`. It sits after the month section.
- Tests first:
  - the Home card shows the pending count from the demo data;
  - deleting a list with confirm stubbed to false keeps it, and with true removes it.

### Task 5: Ship
- Run tsc, lint, build and the full test run, all green.
- Take screenshots at 360 and 390 px wide with no horizontal overflow.
- Apply `needs` to Supabase and verify that both tables exist and that the existing couple has 2 lists.
- Push, then confirm the deploy is READY.
