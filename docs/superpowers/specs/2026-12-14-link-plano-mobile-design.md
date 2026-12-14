# Link com foto, plano por ano e revisão para celular

## 1. Link do produto com foto (Precisamos)
- `need_items` ganha os campos `url` e `image_url`, ambos opcionais.
- Função da Vercel `GET /api/preview?url=`: lê `og:image`, `twitter:image`, `og:title` e o preço (`product:price:amount` ou `og:price:amount`) da página da loja.
  - Aceita só http/https em hosts públicos: resolve o DNS e recusa IPs privados, de loopback e link-local.
  - Segue no máximo 3 redirecionamentos, verificando cada um.
  - Espera no máximo 5 s e lê no máximo 512 KB.
  - Resposta com cache de 1 dia.
- No item:
  - Campo "Link do produto (opcional)". Ao colar ou sair do campo, a prévia é buscada; se o preço estiver vazio, sugere o da loja.
  - A foto é guardada ao salvar.
  - Na lista: miniatura e botão "Abrir", com `rel=noopener` e `referrerPolicy=no-referrer`.
  - Se não houver foto, aparece só o link. Uma falha na busca nunca impede salvar o item.

## 2. Plano por ano (Metas)
- `yearlyPlan(goals, balances, today)`. Para cada meta com prazo e valor faltando, distribui o que falta mês a mês, do mês atual até o mês antes do prazo, no mesmo ritmo de `goalProgress` (`perMonth` arredondado para cima, com o último mês ajustado para a soma bater exatamente). Depois soma por ano.
- Meta com prazo vencido ou no mês atual: tudo o que falta entra no ano atual.
- Metas sem prazo ficam fora do plano, com o aviso "defina uma data".
- Na tela Metas, seção "Plano por ano": um cartão por ano com o total, a média por mês daquele ano, uma barra empilhada por meta e a legenda.

## 3. Revisão para celular (minhas decisões)
- **Digitação:**
  - Campos de texto com `enterKeyHint` e `autoCapitalize` adequados, e `type=url` com `inputMode=url` no link.
  - Fonte ≥ 16 px em todos os campos, para o iOS não dar zoom.
- **Teclado:** quando o teclado está aberto (detectado por `visualViewport`), a barra de baixo some e o painel que sobe de baixo se limita à área visível.
- **Toque:**
  - `touch-action: manipulation`, para tirar o atraso de toque duplo.
  - Reação visual ao toque nas linhas.
  - Vibração curta (`navigator.vibrate`, onde existir) ao salvar uma movimentação e ao marcar um item como comprado.
- **Desempenho:**
  - As telas carregam sob demanda (`React.lazy`), e o Supabase vai num pacote separado, o que reduz o primeiro carregamento.
  - `staleTime` de 30 s, já que o tempo real cuida das atualizações.
- **Layout:** a barra de rolagem não "puxa" a página inteira (`overscroll-behavior`), e o conteúdo fica protegido pelas áreas seguras.
