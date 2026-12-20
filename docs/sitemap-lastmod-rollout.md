# Sitemap: data de alteração relevante

A migration 0004 adiciona um campo anulável, sem reconstruir um histórico
que foi contaminado por votos/visitas. Grupos existentes começam sem data
confiável; continuam no sitemap. Novos grupos e alterações relevantes recebem
data do banco. updated_at original e regras de moderação/pagamento não mudam.
Alterações indiretas em templates, nome da categoria ou listas de relacionados
não são rastreadas automaticamente pelo campo; a data não promete refletir
toda alteração de interface.

A rota usa paginação por ID imutável, evitando a mudança de ordem causada por
visitas e votos. Ainda não é snapshot transacional entre requisições. Se a
coluna não existir no rollout, retorna todas as URLs sem data; qualquer erro
real continua 503 (sem sitemap parcial).

Antes de liberar: testar migrations em cluster descartável, comparar conjunto
de URLs com o sitemap publicado e metadados em preview. Aplicar a migration
somente mediante autorização; não mexer nas datas históricas nem solicitar
indexação em massa. Depois de publicar, verificar sitemap e acompanhar Search
Console. A mudança torna o sinal coerente, não garante ranking.

Referência: https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping
