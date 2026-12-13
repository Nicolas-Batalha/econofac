# Juntinhos — Design

## Intenção
App para um casal (o usuário e a namorada) organizar o dinheiro em conjunto e juntar para os sonhos: casa, carro, habilitação, móveis e casamento. Funciona como uma **conta conjunta**: um saldo do casal, dividido em metas, que os dois veem em tempo real no próprio celular. Uso diário (lançar gastos/depósitos) e planejamento mensal (quanto cada um ganhou, quanto vai para o casal, quanto guardar, quanto pode gastar).

Referência visual: template Figma "FinTrack" (tema escuro, destaque verde-limão, saldo grande no topo, anéis de progresso, gráficos de barras/pizza, lista de transações, botão "+" central na barra inferior).

## Objetivos
- Os dois entram com conta própria e veem os mesmos dados, sincronizados.
- Ver de relance: saldo do casal, quanto falta em cada meta, quanto ainda pode gastar no mês.
- Lançar uma movimentação em poucos toques.
- Planejamento mensal a partir da renda de cada um.

## Não-objetivos (por enquanto)
- Conexão automática com banco / Open Finance.
- Chat com IA (existe no template, fica para depois).
- Controle de gastos pessoais de cada um fora do dinheiro do casal.
- Publicação em loja de apps.

## Anti-objetivos
- Ficar trabalhoso a ponto de pararem de usar: lançar algo deve levar menos de 10 segundos.
- Um ver dado diferente do outro.
- Dados do casal visíveis para qualquer outra pessoa.

## Abordagens consideradas
1. **App web instalável (PWA) — React + Vite + TypeScript, Supabase (login, banco Postgres, tempo real), publicado na Vercel.** Abre no navegador do celular e é "instalado" na tela inicial. Gratuito, sem loja, atualização instantânea. **Escolhida** (o usuário deixou a escolha técnica comigo).
2. App nativo (React Native/Expo): sensação mais "nativa", mas exige loja ou Expo Go e é mais lento para iterar.
3. Planilha / no-code: rápido de montar, mas ruim para uso diário no celular e fraco visualmente.

## Como funciona

### Contas e casal
- Cadastro/login por e-mail e senha (Supabase Auth). Cada pessoa tem nome e cor/avatar.
- Quem cria primeiro cria o **casal** e recebe um **código de convite**; o outro entra com o código. Um casal = no máximo 2 membros.
- Todos os dados pertencem ao casal; regras de segurança (RLS) garantem que só os membros leem/escrevem.

### Dinheiro do casal e metas
- **Saldo do casal** = depósitos − gastos (todas as movimentações do casal).
- **Metas**: nome, emoji, valor alvo, prazo opcional. Cada meta tem um saldo próprio, alimentado por "guardar na meta" (separação do saldo do casal, não sai dinheiro) e reduzido por "tirar da meta".
- **Saldo livre** = saldo do casal − soma dos saldos das metas. Gastos saem do saldo livre; se ele ficar negativo, o app avisa (não bloqueia) e sugere tirar de uma meta (decisão minha).
- Cartão de meta mostra: anel de progresso, guardado, falta, e (com prazo) "guarde R$ N/mês para chegar lá" = falta ÷ meses restantes.
- Metas iniciais sugeridas: Casa 🏠, Carro 🚗, Habilitação 🪪, Móveis 🛋️, Casamento 💍 (editáveis).
- **Casamento** tem uma lista de itens (nome, preço estimado, comprado sim/não); mostra total previsto vs. comprado.

### Movimentações (uso diário)
Botão "+" abre um formulário curto: tipo (**Depósito**, **Gasto**, **Guardar na meta**, **Tirar da meta**), valor, categoria (para gastos), meta (para guardar/tirar), quem fez (padrão: eu), data (padrão: hoje), descrição opcional.
- Histórico com filtros por mês, tipo e pessoa; editar/excluir.
- Mudanças aparecem no celular do outro em tempo real.

### Planejamento mensal
No começo do mês (ou ao abrir um mês sem plano), a tela "Mês":
1. Cada um informa **quanto ganhou no mês**.
2. Define **quanto vai para o casal** — o app sugere valores proporcionais à renda de cada um para atingir o total desejado (decisão minha; pode ser editado à mão).
3. Divide o total do casal em **meta de guardar** (quanto vai para as metas) e **limite de gastos**, e o limite por categoria (Mercado, Contas da casa, Lazer, Transporte, Outros — editáveis).
Durante o mês, a tela mostra: contribuições registradas de cada um vs. combinado, guardado vs. meta de guardar, gasto vs. limite (total e por categoria, com barras como no template). Um depósito pode ser marcado como "contribuição do mês" de quem fez.

### Telas
1. Entrar / Cadastrar / Criar ou entrar no casal (código).
2. **Início**: saldo do casal grande, saldo livre, "Pode gastar este mês: R$ X", "Guardado este mês: R$ Y de R$ Z", metas em carrossel, últimas movimentações.
3. **Metas**: lista de cartões; detalhe com histórico; lista de itens do casamento.
4. **Mês**: planejamento + acompanhamento + gráfico de gastos por categoria.
5. **Histórico**: todas as movimentações.
6. **Ajustes**: perfil, código de convite, categorias, sair.
Barra inferior: Início · Metas · (+) · Mês · Histórico. Ajustes pelo avatar no topo.

### Visual
Tema escuro do FinTrack: fundo quase preto, cartões cinza-escuro arredondados, verde-limão para destaque/progresso, tipografia sem serifa. Texto em português, valores em R$ (pt-BR).

## Restrições
- Plano gratuito do Supabase e da Vercel.
- Uso principal em celular (layout mobile-first, ~375px), funcionando também no computador.
- Valores guardados em centavos (inteiros) para evitar erro de arredondamento.

## Deixado para quem construir
- Estrutura exata das tabelas e políticas RLS.
- Biblioteca de gráficos e de componentes.
- Ícones e detalhes de animação.
- Testes: lógica de cálculo (saldos, sugestão proporcional, guardar/mês) com testes unitários.
