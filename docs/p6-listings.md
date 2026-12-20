# P6 — imagens e HTML das listas

- O ChannelCard já usava loading=lazy e capa 16:10; mantemos a reserva de
  espaço, as duas âncoras, o conteúdo, o destaque e a lista integral.
- Somente a primeira imagem da categoria geral recebe eager/high (a auditoria
  encontrou LCP em imagem de card); as demais continuam lazy e usam decoding
  async. Categorias adultas não priorizam a imagem sob o aviso de idade.
- Classes utilitárias de cada card foram transferidas para estilos compartilhados
  com @apply, mantendo as mesmas propriedades e os modificadores interativos
  diretamente no markup. Estimativa de redução de 81624 bytes de atributos
  em uma lista sintética de 200 cards, 132 com imagem, 68 sem imagem, todos com
  categoria, sem contar selos. Inclui o custo do novo decoding async. Isso é
  estimativa de HTML não comprimido, não medição de resposta HTTP nem gzip.
- A busca de /grupos memoriza a normalização por linha, preservando todas as
  linhas, a ordem original, busca por título/descrição e filtro de categoria.
  Não virtualiza nem reduz PUBLIC_RANKING_LIMIT.

Validação: testes das políticas de imagem, estrutura dos links, classes
compactas e busca (incluindo 200 registros), typecheck e build no GitHub
Actions. Conferir o preview isolado antes de publicar, incluindo viewport
móvel, destaque pago, tema claro/escuro, hover, imagens ausentes e CLS/LCP/INP.
Não modificar banco, SEO, links de entrada, status, sitemap ou conversões.
