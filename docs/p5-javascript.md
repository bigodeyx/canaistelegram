# P5 — reduzir JavaScript de ícones

A auditoria identificou importação por namespace em CategoryCard, SideMenu e
RelatedLinksHub: acesso dinâmico a um export impede a eliminação dos ícones
não utilizados. As três áreas passam a resolver nomes por uma lista explícita,
com os 15 ícones distintos renderizados pelas 20 categorias da página oficial
(conferência de classes SVG em 20/12/2026) e o fallback Hash já existente.

Os ícones atuais mantêm a mesma biblioteca, propriedades, classes e SVG. Nomes
futuros não previstos caem em Hash; cadastrar novo ícone requer ampliar a lista.
Os testes renderizam cada categoria e verificam o SVG, aliases e fallback.
As rotas de admin e perfil já têm chunks próprios no build anterior, por isso
não foram reestruturadas nesta etapa.

Baseline no GitHub Actions, PR #2, run 50677316470:
arquivo público index-BGtG_m_i.js 1.462,62 kB (415,34 kB gzip), com Vite build
e dependências congeladas no mesmo ambiente de CI. Comparar o maior chunk
público e a soma de todos os chunks JS no build do PR P5. Tamanho de build
não mede isoladamente LCP, INP ou tráfego de cada página; medir em preview
isolado antes da publicação. Não alterar metadados, rotas, banco ou conversões.
