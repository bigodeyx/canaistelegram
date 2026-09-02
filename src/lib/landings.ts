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
  {
    slug: "grupos-de-telegram-de-figurinhas",
    keyword: "grupos de telegram de figurinhas",
    title: "Grupos de Figurinhas no Telegram — Packs Grátis 2026",
    description:
      "Grupos e canais do Telegram para baixar packs de figurinhas grátis: memes, animes, engraçadas e personalizadas. Links públicos, moderados e atualizados.",
    h1: "Grupos de figurinhas no Telegram",
    intro:
      "Comunidades que compartilham packs de stickers todos os dias — memes, animes, frases e figurinhas animadas. Basta abrir o link e adicionar o pack ao seu Telegram.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("grupos de figurinhas no Telegram", "grupo"),
  },
  {
    slug: "canais-de-filmes-e-series-telegram",
    keyword: "canais de filmes e series telegram",
    title: "Canais de Filmes e Séries no Telegram — Lista 2026",
    description:
      "Lista de canais do Telegram sobre filmes e séries: lançamentos, indicações, trailers e comunidades de discussão. Links públicos gratuitos e verificados.",
    h1: "Canais de filmes e séries no Telegram",
    intro:
      "Acompanhe lançamentos, críticas e recomendações de cinema e streaming direto no Telegram, sem depender do feed de redes sociais.",
    body: [howToJoin, moderation],
    filter: { type: "channel" },
    faqs: baseFaqs("canais de filmes e séries no Telegram", "canal"),
  },
  {
    slug: "grupos-de-ofertas-e-promocoes-telegram",
    keyword: "grupos de promoções telegram",
    title: "Grupos de Promoções no Telegram — Ofertas em Tempo Real",
    description:
      "Grupos e canais de promoções do Telegram com ofertas de Amazon, Mercado Livre, Shopee e cupons em tempo real. Entrada gratuita e links verificados.",
    h1: "Grupos de promoções e ofertas no Telegram",
    intro:
      "Alertas de descontos, cupons e erros de preço enviados em tempo real pelas maiores comunidades de ofertas do Brasil.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("grupos de promoções no Telegram", "grupo"),
  },
  {
    slug: "grupos-de-namoro-e-amizade-telegram",
    keyword: "grupos de namoro telegram",
    title: "Grupos de Namoro e Amizade no Telegram — Brasil 2026",
    description:
      "Grupos do Telegram para fazer amizades, conversar e paquerar no Brasil. Comunidades ativas, entrada gratuita em 1 clique e links moderados.",
    h1: "Grupos de namoro e amizade no Telegram",
    intro:
      "Comunidades brasileiras para conhecer gente nova, conversar e fazer amizades. Todos os convites são públicos e revisados manualmente.",
    body: [howToJoin, moderation],
    filter: { type: "group" },
    faqs: baseFaqs("grupos de namoro no Telegram", "grupo"),
  },
  {
    slug: "canais-de-cripto-telegram",
    keyword: "canais de cripto telegram",
    title: "Canais de Cripto no Telegram — Bitcoin, Altcoins e Sinais",
    description:
      "Canais do Telegram sobre criptomoedas: análises de Bitcoin, altcoins, airdrops e notícias do mercado. Lista gratuita, moderada e atualizada.",
    h1: "Canais de criptomoedas no Telegram",
    intro:
      "Notícias, análises e alertas do mercado cripto em tempo real. Avalie sempre com cuidado: nenhum canal listado é recomendação de investimento.",
    body: [howToJoin, moderation],
    filter: { type: "channel" },
    faqs: baseFaqs("canais de cripto no Telegram", "canal"),
  },
  {
    slug: "grupos-de-memes-telegram",
    keyword: "grupos de memes telegram",
    title: "Grupos de Memes no Telegram — Os Mais Ativos do Brasil",
    description:
      "Grupos e canais de memes do Telegram brasileiros: humor, zoeira, vídeos e figurinhas o dia inteiro. Entrada grátis, links públicos verificados.",
    h1: "Grupos de memes no Telegram",
    intro:
      "As comunidades de humor mais movimentadas do Telegram brasileiro, ordenadas pelos votos reais dos visitantes.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("grupos de memes no Telegram", "grupo"),
  },
  {
    slug: "grupos-de-telegram-de-vazados",
    keyword: "grupos de vazados telegram",
    title: "Grupos de Vazados no Telegram — Lista +18 Atualizada",
    description:
      "Grupos e canais +18 do Telegram com conteúdo adulto brasileiro. Lista moderada, gratuita e ordenada pelos mais votados. Somente maiores de 18 anos.",
    h1: "Grupos de vazados no Telegram",
    intro:
      "Seção adulta do diretório com comunidades ativas e convites verificados. Todo o conteúdo listado envolve apenas maiores de 18 anos com divulgação autorizada.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("grupos de vazados no Telegram", "grupo"),
  },
  {
    slug: "melhores-grupos-do-telegram",
    keyword: "melhores grupos do telegram",
    title: "Melhores Grupos do Telegram em 2026 — Ranking Brasil",
    description:
      "Ranking dos melhores grupos do Telegram no Brasil, ordenado pelos votos da comunidade. Todas as categorias, links públicos e entrada gratuita.",
    h1: "Melhores grupos do Telegram",
    intro:
      "O ranking geral do diretório: os grupos mais votados pelos visitantes, revisados manualmente e atualizados continuamente.",
    body: [howToJoin, moderation],
    filter: { type: "group" },
    faqs: baseFaqs("os melhores grupos do Telegram", "grupo"),
  },
  {
    slug: "grupos-de-estudos-e-concursos-telegram",
    keyword: "grupos de concursos telegram",
    title: "Grupos de Estudos e Concursos no Telegram — Brasil",
    description:
      "Grupos e canais do Telegram para estudos, concursos públicos, ENEM e vestibulares: materiais, editais e dúvidas. Lista gratuita e moderada.",
    h1: "Grupos de estudos e concursos no Telegram",
    intro:
      "Comunidades de estudo para concursos, ENEM e vestibulares, com troca de materiais, editais e resolução de dúvidas.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("grupos de concursos no Telegram", "grupo"),
  },
  {
    slug: "canais-de-jogos-telegram",
    keyword: "canais de jogos telegram",
    title: "Canais de Jogos no Telegram — Games, Free Fire e Mobile",
    description:
      "Canais e grupos de jogos do Telegram: Free Fire, mobile, PC, códigos, torneios e comunidades. Links públicos gratuitos e revisados.",
    h1: "Canais e grupos de jogos no Telegram",
    intro:
      "Comunidades gamer brasileiras para acompanhar novidades, códigos, torneios e encontrar time.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("canais de jogos no Telegram", "canal"),
  },
  {
    slug: "grupos-de-futebol-telegram",
    keyword: "grupos de futebol telegram",
    title: "Grupos de Futebol no Telegram — Jogos, Times e Notícias",
    description:
      "Grupos e canais de futebol no Telegram: notícias dos times, transmissões, palpites e torcidas organizadas. Entrada gratuita e links moderados.",
    h1: "Grupos de futebol no Telegram",
    intro:
      "Acompanhe seu time, discuta rodadas e receba notícias do futebol brasileiro direto no Telegram.",
    body: [howToJoin, moderation],
    filter: {},
    faqs: baseFaqs("grupos de futebol no Telegram", "grupo"),
  },
  // ===== Palavras-chave adultas (cauda longa) =====
  {
    slug: "canais-onlyfans-telegram",
    keyword: "canais onlyfans telegram",
    title: "Canais de OnlyFans no Telegram — Lista +18 Brasil",
    description:
      "Canais do Telegram de criadoras do OnlyFans: divulgação oficial, conteúdo promocional autorizado e entrada gratuita. Lista moderada e atualizada. Somente +18.",
    h1: "Canais de OnlyFans no Telegram",
    intro:
      "Canais onde criadoras brasileiras do OnlyFans divulgam seus perfis e conteúdo promocional autorizado. Listamos apenas divulgação oficial ou autorizada pela criadora — nunca material vazado sem consentimento.",
    body: [
      {
        heading: "Divulgação oficial vs. conteúdo vazado",
        text: "As próprias criadoras mantêm canais de divulgação no Telegram para atrair assinantes: previews, avisos de live e links oficiais. É esse tipo de canal que o CanaisTelegram lista. Canais que prometem 'pack vazado' de alguém sem autorização cometem crime previsto na Lei 13.718/2018 — quando identificados, são removidos do diretório e denunciados.",
      },
      adultSafety,
      moderation,
    ],
    filter: { adult: true, type: "channel" },
    faqs: baseFaqs("canais de OnlyFans no Telegram", "canal"),
  },
  {
    slug: "canais-privacy-telegram",
    keyword: "canais privacy telegram",
    title: "Canais de Privacy no Telegram — Divulgação +18 Grátis",
    description:
      "Canais do Telegram das criadoras do Privacy: links oficiais, conteúdo promocional autorizado e entrada gratuita. Lista moderada e verificada. Somente maiores de 18.",
    h1: "Canais de Privacy no Telegram",
    intro:
      "O Privacy é a principal plataforma de assinatura adulta do Brasil, e a maioria das criadoras mantém um canal no Telegram para divulgação. Aqui você encontra esses canais oficiais e autorizados, verificados manualmente.",
    body: [adultSafety, moderation],
    filter: { adult: true, type: "channel" },
    faqs: baseFaqs("canais de Privacy no Telegram", "canal"),
  },
  {
    slug: "grupos-adultos-telegram",
    keyword: "grupos adultos telegram",
    title: "Grupos Adultos no Telegram — Lista +18 Atualizada",
    description:
      "Grupos adultos do Telegram brasileiros: entrada gratuita, links moderados e ordenação pelos votos da comunidade. Acesso exclusivo para maiores de 18 anos.",
    h1: "Grupos adultos no Telegram",
    intro:
      "Comunidades adultas ativas do Telegram no Brasil, com convites públicos verificados. Conteúdo apenas com pessoas maiores de idade e divulgação consentida.",
    body: [adultSafety, moderation],
    filter: { adult: true, type: "group" },
    faqs: baseFaqs("grupos adultos no Telegram", "grupo"),
  },
  {
    slug: "canais-hot-telegram",
    keyword: "canais hot telegram",
    title: "Canais Hot no Telegram — Lista +18 Brasil",
    description:
      "Os canais hot mais votados do Telegram brasileiro: conteúdo adulto legal, divulgação autorizada e entrada gratuita. Lista moderada e atualizada. Somente +18.",
    h1: "Canais hot no Telegram",
    intro:
      "A seleção dos canais hot mais acompanhados do Brasil, ordenada pelos votos reais dos visitantes e revisada manualmente. Somente conteúdo legal e consensual entre adultos.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("canais hot no Telegram", "canal"),
  },
  {
    slug: "grupos-de-nudes-telegram",
    keyword: "grupos de nudes telegram",
    title: "Grupos de Nudes no Telegram — Lista +18 Atualizada",
    description:
      "Grupos e canais +18 do Telegram com conteúdo adulto legal: divulgação autorizada por criadoras, entrada gratuita e links moderados. Somente maiores de 18.",
    h1: "Grupos de nudes no Telegram",
    intro:
      "Seção +18 do diretório com comunidades ativas e verificadas. Todo o conteúdo listado envolve apenas adultos que autorizaram a divulgação — material íntimo sem consentimento é crime (Lei 13.718/2018) e não tem espaço aqui.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("grupos de nudes no Telegram", "grupo"),
  },
  {
    slug: "grupos-de-telegram-amador",
    keyword: "grupos de telegram amador",
    title: "Grupos Amadores +18 no Telegram — Lista Atualizada",
    description:
      "Grupos e canais de conteúdo adulto amador no Telegram: divulgação autorizada por criadoras e casais, entrada gratuita e moderação manual. Somente +18.",
    h1: "Grupos de conteúdo amador +18 no Telegram",
    intro:
      "Comunidades de conteúdo amador produzido por criadores e casais que divulgam o próprio material de forma autorizada. Não listamos nada compartilhado sem consentimento.",
    body: [adultSafety, moderation],
    filter: { adult: true },
    faqs: baseFaqs("grupos amadores +18 no Telegram", "grupo"),
  },
  {
    slug: "links-de-canais-adultos-telegram",
    keyword: "links de canais adultos telegram",
    title: "Links de Canais Adultos no Telegram — Grátis e Moderados",
    description:
      "Todos os links de canais adultos do Telegram em um só lugar: convites públicos verificados, entrada gratuita em 1 clique e ordenação pelos mais votados. Somente +18.",
    h1: "Links de canais adultos do Telegram",
    intro:
      "Todos os convites +18 do diretório reunidos em uma página: clique, confirme no aplicativo e entre. Sem cadastro, sem custo — e com moderação manual antes de cada link entrar no ar.",
    body: [adultSafety, howToJoin, moderation],
    filter: { adult: true, type: "channel" },
    faqs: baseFaqs("links de canais adultos no Telegram", "canal"),
  },
  {
    slug: "telegram-famosas-18",
    keyword: "telegram famosas 18",
    title: "Canais de Famosas +18 no Telegram — Divulgação Oficial",
    description:
      "Canais do Telegram de famosas e influenciadoras com conteúdo adulto: apenas divulgação oficial e autorizada das próprias criadoras. Lista moderada. Somente +18.",
    h1: "Canais de famosas +18 no Telegram",
    intro:
      "Influenciadoras e famosas que mantêm canais oficiais de divulgação no Telegram. Deixamos claro: não listamos canais com material vazado de famosas sem autorização — isso é crime e quem divulga responde judicialmente.",
    body: [
      {
        heading: "Por que só listamos divulgação oficial",
        text: "Quando uma famosa lança um perfil em plataformas de assinatura, ela mesma cria um canal no Telegram para divulgar — é marketing legítimo e consensual. Já os canais que prometem 'nudes vazados de famosas' distribuem conteúdo sem consentimento, o que é crime no Brasil (Lei 13.718/2018) com pena de até 5 anos. O CanaisTelegram remove e denuncia esse tipo de canal sempre que identificado.",
      },
      adultSafety,
      moderation,
    ],
    filter: { adult: true },
    faqs: baseFaqs("canais de famosas +18 no Telegram", "canal"),
  },
];

export const LANDINGS_BY_SLUG = new Map(LANDINGS.map((l) => [l.slug, l]));
