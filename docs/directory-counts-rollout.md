# P4: contadores públicos da Home

A migration 0003 é somente aditiva e não muda dados, RLS, domínio, SEO ou
regras de impulsionamento. A função retorna uma linha com a contagem de canais,
grupos e soma de visitas aprovadas (inclusive adultos, como na Home anterior).
A chamada substitui três consultas e evita o limite de linhas da API. O cliente
mantém a compatibilidade via consultas paginadas somente no erro PGRST202.

Antes de publicar: executar os testes em Postgres descartável e o build/typecheck,
validar o contrato da RPC via API em ambiente isolado e comparar os números
com a consulta original. Aplicar a migration em produção somente com autorização
do proprietário. A função antiga get_public_directory_counts (presente nas
tipagens, mas não nas migrations versionadas) não foi alterada.

Medir 20 leituras comparáveis de TTFB e LCP antes/depois. Nenhum ganho em
segundos é garantido até medição. O fallback paginado não é atômico sob
alterações concorrentes; a função SQL é a solução definitiva.
