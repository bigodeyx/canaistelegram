# Página “Grupos Telegram Brasil”

## Objetivo
Criar a rota pública `/grupos-telegram-brasil` com o mesmo padrão visual das listagens existentes, sem alterar as demais páginas.

## Implementação
- Criar a página com o título **“Grupos Telegram Brasil 2026”** e o texto introdutório informado.
- Reutilizar `ChannelCard`, campo de busca, grade responsiva, estado vazio e estilos já usados nas páginas `/grupos` e `/canais`.
- Carregar canais e grupos aprovados, organizados por categoria e ordenados pelos mais votados, exibindo o botão de entrada já fornecido pelo card existente.
- Adicionar ao final o CTA de cadastro apontando para `/enviar`.
- Configurar metadados próprios da rota: título, descrição, canonical, Open Graph, Twitter Card e JSON-LD `CollectionPage`.
- Incluir a nova URL no sitemap com atualização diária.

## Validação
- Confirmar que a rota abre diretamente e que busca, cards e CTA funcionam em desktop e mobile.
- Verificar compilação, metadados renderizados e ausência de erros no navegador.
- Corrigir durante a validação o erro de exportação já detectado no módulo de FAQ, caso ainda esteja presente, sem mudar o conteúdo ou layout dessa página.