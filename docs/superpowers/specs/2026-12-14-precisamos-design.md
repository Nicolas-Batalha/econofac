# Precisamos: lista do que o casal precisa comprar

## Por quê
A ideia veio da namorada: uma lista compartilhada do que estão precisando (casa, maquiagem…), para lembrar e planejar o gasto. Quando compram, o gasto vai direto para a tela Gastos sem digitar de novo.

## Objetivos
- Tela **Precisamos** (`/precisamos`), aberta por um cartão no Início ("Precisamos · N itens · ~R$ X").
- **Listas** criadas e renomeadas pelo casal, cada uma com ícone e, opcionalmente, a categoria de gasto sugerida. Começam com **Casa** e **Maquiagem**.
- **Item:** nome, preço estimado opcional, lista e quem pediu.
- **Comprado:** o toque no círculo pergunta "Lançar como gasto?" e oferece duas saídas:
  - **Lançar gasto:** abre a movimentação já preenchida (Gasto, valor, categoria da lista, descrição = nome). O item só fica comprado depois de salvar.
  - **Só marcar:** marca como comprado sem lançar gasto.
- Os comprados descem riscados para o fim da lista e somem da tela depois de 30 dias.
- Filtro por lista, com o subtotal estimado de cada uma.
- Tempo real entre os dois celulares, como no resto do app.

## Fora do escopo
Quantidade por item, links de loja, fotos.

## Não pode acontecer
- Marcar como comprado quando o gasto não foi salvo.
- Apagar uma lista sem avisar quantos itens vão junto.

## Abordagens
1. **Listas e itens em tabelas próprias (escolhida).** Flexível, permite várias listas e entra no tempo real.
2. Reaproveitar a lista do Casamento (presa a uma meta). Ficaria estranho para maquiagem e não teria várias listas.
3. Itens soltos com um campo "tipo" em texto livre. Seria mais simples, mas sem ícone, sem categoria sugerida e sem renomear em lote.

## Decisões (minhas)
- Tabelas `need_lists` e `need_items`, com segurança por casal igual às demais. A migração cria Casa e Maquiagem para os casais que já existem, e `create_couple` passa a criar as duas também.
- Ícone novo `makeup` (batom), disponível também para as categorias de gasto.
- O ícone da lista é escolhido entre os ícones de categoria.
