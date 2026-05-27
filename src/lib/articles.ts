export type Article = {
  slug: string;
  title: string;
  description: string;
  keywords: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  category: string;
  excerpt: string;
};

export const ARTICLES: Article[] = [
  {
    slug: "melhores-canais-telegram-2026",
    title: "Melhores Canais do Telegram em 2026: Guia Completo Brasil",
    description:
      "Lista atualizada dos melhores canais do Telegram em 2026 no Brasil: notícias, ofertas, animes, futebol, cursos e mais. Descubra e entre nas comunidades mais ativas.",
    keywords:
      "melhores canais telegram 2026, canais telegram brasil, lista canais telegram, top canais telegram, canais telegram para entrar",
    publishedAt: "2026-01-10",
    updatedAt: "2026-05-13",
    readingMinutes: 8,
    category: "Guias",
    excerpt:
      "Selecionamos os canais mais ativos do Telegram em 2026, organizados por categoria, com critérios claros de qualidade e atualização.",
  },
  {
    slug: "como-criar-canal-telegram-passo-a-passo",
    title: "Como Criar um Canal no Telegram em 2026: Passo a Passo Completo",
    description:
      "Aprenda como criar um canal no Telegram do zero em 2026: configuração, link público, administradores, divulgação e como crescer rápido sua audiência.",
    keywords:
      "como criar canal telegram, criar canal telegram 2026, tutorial canal telegram, divulgar canal telegram, crescer canal telegram",
    publishedAt: "2026-02-04",
    updatedAt: "2026-05-13",
    readingMinutes: 7,
    category: "Tutoriais",
    excerpt:
      "Tutorial definitivo para criar, configurar e divulgar seu canal do Telegram em 2026 — com checklist prático e dicas de SEO.",
  },
  {
    slug: "grupos-telegram-vs-canais-diferencas",
    title: "Grupos vs Canais do Telegram: Qual Escolher em 2026?",
    description:
      "Entenda a diferença entre grupos e canais do Telegram em 2026: limites, privacidade, moderação e qual formato é ideal para sua comunidade ou negócio.",
    keywords:
      "grupo ou canal telegram, diferença grupo canal telegram, grupos telegram brasil, canais telegram brasil, telegram para empresas",
    publishedAt: "2026-03-12",
    updatedAt: "2026-05-13",
    readingMinutes: 6,
    category: "Comparativos",
    excerpt:
      "Comparativo completo entre grupos e canais do Telegram para você escolher o formato certo de acordo com o seu objetivo.",
  },
  {
    slug: "como-encontrar-grupos-telegram",
    title: "Como Encontrar Grupos no Telegram em 2026 (Guia Completo)",
    description:
      "Aprenda como achar, encontrar e entrar em grupos do Telegram em 2026: busca interna, diretórios, links de convite e dicas para escolher os melhores grupos do Brasil.",
    keywords:
      "como achar grupos no telegram, como encontrar grupos no telegram, como entrar em grupos no telegram, como procurar grupos no telegram, grupos telegram, grupo telegram",
    publishedAt: "2026-05-20",
    updatedAt: "2026-05-27",
    readingMinutes: 6,
    category: "Guias",
    excerpt:
      "Todas as formas de achar grupos do Telegram em 2026 — pela busca do app, por diretórios, por links de convite — com dicas para escolher os melhores.",
  },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
