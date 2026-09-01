import type { FAQ } from "@/lib/article-faqs";

export type LandingFilter = {
  /** Só canais/grupos adultos, só família, ou ambos. */
  adult?: boolean;
  /** Restringe ao tipo (group | channel). */
  type?: "group" | "channel";
};

export type Landing = {
  slug: string;
  /** Palavra-chave principal alvo. */
  keyword: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** Parágrafos de conteúdo editorial abaixo da lista. */
  body: { heading: string; text: string }[];
  filter: LandingFilter;
  faqs: FAQ[];
};

const adultSafety = {
  heading: "Como entrar com segurança em grupos +18 do Telegram",
  text: "Antes de entrar, abra Configurações → Privacidade no Telegram e deixe seu número de telefone visível apenas para “Ninguém”. Defina um nome de usuário (@) para que ninguém consiga te localizar pelo contato. Nunca envie PIX, fotos pessoais ou documentos para quem chamar você no privado depois de entrar — a extorsão é o golpe mais comum nesse nicho. Todo o conteúdo listado aqui envolve apenas pessoas maiores de 18 anos e divulgação autorizada; material não consensual é crime no Brasil (Lei 13.718/2018) e é removido do diretório assim que identificado.",
};

const howToJoin = {
  heading: "Como entrar em um grupo do Telegram pelo link",
  text: "Instale o Telegram (Android, iPhone, Windows, macOS ou navegador) e crie sua conta gratuita. Escolha um grupo desta lista, abra a página dele e toque no botão de entrada — o aplicativo abre automaticamente na tela do grupo, mostrando nome, quantidade de membros e uma prévia das mensagens. Toque em “Entrar” para confirmar. Não é preciso cadastro no CanaisTelegram, nem pagamento: todos os links são convites públicos oficiais, revisados manualmente antes de entrar no ar.",
};

const moderation = {
  heading: "Como esta lista é montada e atualizada",
  text: "Cada link passa por moderação manual antes de ser publicado e é reverificado periodicamente. A ordem da lista segue os votos e as visualizações reais dos visitantes, e não pagamento — grupos impulsionados aparecem sinalizados. Convites expirados, grupos derrubados pelo Telegram e comunidades inativas são removidos do diretório. Se encontrar um link quebrado, avise pela página de contato para que a correção entre na próxima revisão.",
};

function baseFaqs(termo: string, label: string): FAQ[] {
  return [
    {
      question: `Como encontrar ${termo} de verdade?`,
      answer: `A busca dentro do próprio Telegram só mostra ${label}s cujo nome exato você já conhece — por isso a maioria das pessoas não encontra nada. Diretórios como o CanaisTelegram resolvem isso: reunimos convites públicos organizados por categoria, com votação da comunidade e moderação manual, para que você veja o que está ativo hoje em vez de tentar adivinhar nomes.`,
    },
    {
      question: `Entrar nesses ${label}s é gratuito?`,
      answer: `Sim, 100% gratuito. Todos os convites listados são de ${label}s públicos do Telegram, sem cobrança, sem cadastro no site e sem instalação de nada além do próprio Telegram. Você pode sair de qualquer ${label} quando quiser.`,
    },
    {
      question: `Os links de ${termo} estão atualizados?`,
      answer: `A lista é revisada continuamente e reordenada pelos votos reais dos visitantes. Convites expirados e comunidades derrubadas saem do diretório. Como o Telegram permite que administradores revoguem convites a qualquer momento, sempre pode haver um link que caiu entre uma revisão e outra — nesses casos, avise pela página de contato.`,
    },
    {
      question: `Preciso de conta no Telegram para acessar?`,
      answer: `Sim. É necessário ter o aplicativo instalado e uma conta ativa, criada gratuitamente com um número de telefone. O Telegram funciona em Android, iPhone, Windows, macOS, Linux e também pelo navegador em web.telegram.org.`,
    },
    {
      question: `Posso divulgar meu ${label} nesta lista?`,
      answer: `Pode. O cadastro é gratuito e leva menos de um minuto na página “Cadastrar”. Depois da moderação manual, seu ${label} passa a aparecer nas listas e categorias correspondentes e recebe uma página própria, com link de convite e descrição.`,
    },
  ];
}

export const LANDINGS: Landing[] = [
  {
    slug: "grupos-de-putaria-telegram",
    keyword: "grupos de putaria telegram",
    title: "Grupos de Putaria no Telegram — Lista +18 Atualizada",
    description:
      "Lista atualizada de grupos e canais adultos do Telegram no Brasil. Entrada gratuita em 1 clique, links moderados e ordenados pelos votos da comunidade. Somente +18.",
    h1: "Grupos de Putaria no Telegram",
    intro:
      "Reunimos aqui os grupos e canais adultos mais votados do Telegram brasileiro. Todos os convites são públicos, gratuitos e passam por moderação manual — conteúdo apenas com pessoas maiores de 18 anos e divulgação autorizada.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("grupos de putaria no Telegram", "grupo"),
  },
  {
    slug: "telegram-18",
    keyword: "telegram 18",
    title: "Telegram +18: Grupos e Canais Adultos do Brasil",
    description:
      "Diretório de grupos e canais +18 do Telegram no Brasil: lista moderada, entrada grátis com 1 clique e ordenação pelos mais votados. Acesso restrito a maiores de 18 anos.",
    h1: "Telegram +18: grupos e canais adultos",
    intro:
      "Toda a seção adulta do CanaisTelegram em uma página só: grupos e canais +18 ativos, ordenados pelos votos reais dos visitantes e revisados manualmente antes de entrar no ar.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("canais +18 no Telegram", "canal"),
  },
  {
    slug: "grupo-telegram-pode-tudo",
    keyword: "grupo telegram pode tudo",
    title: "Grupo do Telegram Pode Tudo — Comunidades +18 Sem Censura",
    description:
      "Grupos do Telegram sem censura, com conteúdo adulto liberado entre maiores de idade. Lista moderada, gratuita e atualizada, ordenada pelos votos da comunidade.",
    h1: "Grupos do Telegram “pode tudo”",
    intro:
      "Comunidades adultas com regras mais abertas que as das redes sociais tradicionais — mas dentro da lei. Não listamos grupos com conteúdo de menores nem material divulgado sem consentimento; esses são denunciados e removidos.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("grupos do Telegram sem censura", "grupo"),
  },
  {
    slug: "telegram-grupos-secretos",
    keyword: "telegram grupos secretos",
    title: "Grupos Secretos do Telegram: Como Encontrar e Entrar",
    description:
      "O que são os grupos secretos do Telegram, por que a busca do app não mostra eles e como entrar em comunidades privadas por link de convite. Lista atualizada e gratuita.",
    h1: "Grupos secretos do Telegram",
    intro:
      "Grupos “secretos” são, na prática, grupos privados: não aparecem na busca do Telegram e só podem ser acessados por link de convite. É exatamente esse tipo de link que reunimos e verificamos aqui.",
    body: [
      {
        heading: "Por que a busca do Telegram não mostra esses grupos",
        text: "O Telegram só indexa grupos e canais públicos que tenham um nome de usuário (@) definido. Grupos privados — a maioria das comunidades ativas — existem apenas por link de convite (t.me/+HASH) e são invisíveis na busca do app, por mais que você tente variações do nome. Sem um diretório, a única forma de entrar é receber o link de alguém de dentro.",
      },
      howToJoin,
      moderation,
    ],
    filter: {},
    faqs: baseFaqs("grupos secretos do Telegram", "grupo"),
  },
  {
    slug: "links-de-grupos-do-telegram",
    keyword: "links de grupos do telegram",
    title: "Links de Grupos do Telegram — Lista Grátis e Atualizada",
    description:
      "Centenas de links de grupos do Telegram organizados por categoria: memes, ofertas, futebol, cripto, jogos, filmes e mais. Convites públicos, revisados e gratuitos.",
    h1: "Links de grupos do Telegram",
    intro:
      "Todos os convites públicos do diretório em um só lugar, ordenados pelos mais votados. Clique, confirme no aplicativo e pronto — sem cadastro e sem custo.",
    body: [howToJoin, moderation],
    filter: { type: "group" },
    faqs: baseFaqs("links de grupos do Telegram", "grupo"),
  },
  {
    slug: "canais-do-telegram",
    keyword: "canais do telegram",
    title: "Canais do Telegram: Lista dos Melhores do Brasil",
    description:
      "Os melhores canais do Telegram brasileiros por categoria: notícias, promoções, cripto, estudos, filmes e séries. Lista gratuita, moderada e ordenada pelos mais votados.",
    h1: "Canais do Telegram",
    intro:
      "Canais são feeds de mão única: os administradores publicam e você acompanha, sem o barulho de um grupo com centenas de pessoas conversando. Veja os mais acompanhados do Brasil.",
    body: [
      {
        heading: "Qual a diferença entre canal e grupo no Telegram",
        text: "No canal, só os administradores publicam — é o formato ideal para notícias, promoções e alertas, e ele suporta um número ilimitado de inscritos. No grupo, qualquer membro pode escrever, com limite de 200 mil pessoas. Se você quer acompanhar conteúdo sem notificação a cada mensagem, prefira canais; se quer conversar, entre em grupos.",
      },
      howToJoin,
      moderation,
    ],
    filter: { type: "channel" },
    faqs: baseFaqs("canais do Telegram", "canal"),
  },
  {
    slug: "grupos-de-telegram-para-entrar",
    keyword: "grupos de telegram para entrar",
    title: "Grupos de Telegram para Entrar Hoje — Lista Ativa",
    description:
      "Grupos do Telegram ativos para entrar agora, organizados por categoria e votados pela comunidade. Convites públicos verificados, entrada gratuita em 1 clique.",
    h1: "Grupos de Telegram para entrar agora",
    intro:
      "Comunidades com movimento real, verificadas recentemente. Escolha uma categoria, abra o grupo e entre pelo aplicativo em segundos.",
    body: [howToJoin, moderation],
    filter: { type: "group" },
    faqs: baseFaqs("grupos do Telegram para entrar", "grupo"),
  },
  {
    slug: "como-encontrar-grupos-no-telegram",
    keyword: "como encontrar grupos no telegram",
    title: "Como Encontrar Grupos no Telegram: Guia Completo",
    description:
      "Três formas de encontrar grupos no Telegram: busca interna, links de convite e diretórios. Guia passo a passo com lista de grupos ativos por categoria para entrar hoje.",
    h1: "Como encontrar grupos no Telegram",
    intro:
      "A busca do Telegram encontra pouca coisa — ela só enxerga comunidades públicas com nome de usuário definido. Veja as três formas que realmente funcionam e comece pela lista abaixo.",
    body: [
      {
        heading: "1. Busca dentro do aplicativo",
        text: "Toque na lupa e digite um termo. O Telegram devolve conversas, contatos e, no fim, grupos e canais públicos cujo @ contenha aquela palavra. Funciona quando você já sabe mais ou menos o nome, mas ignora completamente os grupos privados — que são a maioria.",
      },
      {
        heading: "2. Links de convite compartilhados",
        text: "Todo grupo privado tem um convite no formato t.me/+HASH que o administrador gera e distribui. Basta abrir esse link no celular para o Telegram exibir o grupo com a opção de entrar. O problema é conseguir o link: ele circula em redes sociais, comunidades e diretórios.",
      },
      {
        heading: "3. Diretórios como o CanaisTelegram",
        text: "Um diretório reúne convites públicos e privados em um só lugar, organizados por categoria, com moderação manual e votação da comunidade para que o que funciona suba e o que caiu desapareça. É a única forma prática de descobrir comunidades cujo nome você nem imaginava.",
      },
      moderation,
    ],
    filter: {},
    faqs: baseFaqs("grupos no Telegram", "grupo"),
  },
];

export const LANDINGS_BY_SLUG = new Map(LANDINGS.map((l) => [l.slug, l]));
