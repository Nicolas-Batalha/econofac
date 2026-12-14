# Gastos: controle de gastos por categoria

## Por quê
O casal quer um controle de gastos no estilo do app do Itaú, dentro do Juntinhos.
A ideia é ver para onde vai o dinheiro do dia a dia e sobrar mais para as metas.
Os lançamentos são manuais: cada gasto vai para a categoria que eles escolhem. Não há ligação com o banco.

## Objetivos
- Uma tela **Gastos** com o total do mês, a variação contra o mês anterior, uma rosca por categoria e a lista de categorias com valor e percentual.
- Tocar numa categoria abre o **detalhe**: o total do mês, a média dos 3 meses anteriores e os gastos dela no mês.
- Tocar num gasto abre a edição de movimentação que já existe. É nela que se troca a categoria ("mover").
- Filtro por pessoa: Os dois, um parceiro ou o outro.
- Categorias com **ícone e cor** escolhidos pelo casal em Ajustes, e mais ícones em SVG.

## Fora do escopo
- Integração bancária e importação de extrato.
- Orçamento por categoria: os limites já existem na tela Mês.
- Parcelamento de cartão.

## Não pode acontecer
- Um gasto sumir dos totais. Gastos antigos sem categoria (de uma categoria excluída) aparecem como **"Sem categoria"**, em cinza.
- Somas erradas por arredondamento: os valores são sempre em centavos inteiros.

## Restrições
- Mesmo stack e padrões: Vite/React/TS, react-query, repositório Memory/Supabase, CSS Modules, GSAP com movimento reduzido, SVG próprio.
- A categoria já é obrigatória num gasto (`validateTx`). Isso continua igual.

## Abordagens
1. **Aba nova "Gastos" com detalhe por categoria (escolhida).** Tela dedicada, parecida com a do Itaú, que reaproveita DonutChart, MonthSwitcher, TransactionRow e a edição de movimentação.
2. Ampliar a tela Mês com a quebra por categoria. É mais barato, mas mistura planejamento com acompanhamento e fica longa.
3. Filtros por categoria no Histórico. Não dá a visão "para onde vai o dinheiro" que eles pediram.

## Desenho
- **Domínio** (`src/domain/spending.ts`, funções puras com testes):
  - `spendingByCategory(txs, month, memberId|null)` devolve linhas `{categoryId|null, total, share}` em ordem decrescente e o total geral.
  - `monthDelta(cur, prev)` dá a variação em %, ou null quando o mês anterior é 0.
  - `categoryAverage(txs, categoryId, month, n=3)` dá a média dos n meses anteriores. A média é feita sobre todos os n meses: um mês sem gasto conta como zero e entra na divisão.
- **Dados:** a migração 0003 adiciona `categories.color` (hex, opcional; quando vazio a interface usa a paleta atual pela posição) e amplia a lista de ícones permitidos. Mappers e repositórios passam a ler e gravar `color`, e a semente do modo demo ganha cores.
- **Ícones novos de categoria:** `food`, `house`, `fuel`, `health`, `pet`, `shirt`, `gift`, `book`, `phone`, somados aos atuais (cart, bolt, party, bus, dots).
- **Rotas:** `/gastos` e `/gastos/:categoryId`, onde o id `sem` representa "Sem categoria".
- **Navegação (minha decisão):** a barra de baixo fica Início · Metas · [+] · Gastos · Mês. O Histórico sai da barra e vira um botão no topo da tela Gastos ("Ver todas"). Motivo: seis itens não cabem bem num celular de 360px.
- **Ajustes:** cada categoria ganha um seletor de ícone e de cor, com as cores da paleta existente.
- **Animação:** a rosca se desenha (já faz isso) e a lista entra em sequência com GSAP. Tudo fica estático com movimento reduzido.

## Para quem for construir
O layout exato, o texto dos estados vazios ("Nenhum gasto neste mês") e a escolha da paleta de cores das categorias.
