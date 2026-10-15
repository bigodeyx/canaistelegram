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
  /** Termos extras para casar canais com o tema (além da keyword). */
  terms?: string[];
  faqs: FAQ[];
};

const adultSafety = {
  heading: "Como entrar com segurança em grupos +18 do Telegram",
  text: "Antes de entrar, abra Configurações → Privacidade no Telegram e deixe seu número de telefone visível apenas para “Ninguém”. Defina um nome de usuário (@) para que ninguém consiga te localizar pelo contato. Nunca envie PIX, fotos pessoais ou documentos para quem chamar você no privado depois de entrar — a extorsão é o golpe mais comum nesse nicho. Todo o conteúdo listado aqui envolve apenas pessoas maiores de 18 anos e divulgação autorizada; material não consensual é crime no Brasil (Lei 13.718/2018) e é removido do diretório assim que identificado.",
};

const howToJoin = {
  heading: "Como entrar em um grupo do Telegram pelo link",
  text: "Instale o Telegram (Android, iPhone, Windows, macOS ou navegador) e crie sua conta gratuita. Escolha um grupo desta lista, abra a página dele e toque no botão de entrada — o aplicativo abre automaticamente na tela do grupo, mostrando nome, quantidade de membros e uma prévia das mensagens. Toque em “Entrar” para confirmar. Não é preciso cadastro no CanaisTelegram para consultar as páginas. Confira as condições de entrada no aplicativo: o administrador pode exigir aprovação ou alterar o convite.",
};

const moderation = {
  heading: "Como esta lista é montada e atualizada",
  text: "Esta página reúne cadastros aprovados no diretório, selecionados por termos presentes no nome, na descrição e na categoria. A relevância do tema e os votos orientam a seleção; itens em destaque recebem o selo Plus. A aprovação no diretório não garante atividade, segurança ou disponibilidade permanente: administradores podem alterar as regras e revogar convites.",
};

function seedOf(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Gera FAQs variadas por termo, evitando blocos idênticos entre landings. */
function baseFaqs(termo: string, label: string): FAQ[] {
  const seed = seedOf(termo);
  const pick = <T,>(arr: T[], off: number) => arr[(seed + off) % arr.length];

  const q1 = pick(
    [
      `Como encontrar ${termo} que realmente funcionam?`,
      `Por que é tão difícil achar ${termo} pela busca do app?`,
      `Onde ficam os melhores ${termo} hoje?`,
      `Qual a forma mais rápida de achar ${termo}?`,
    ],
    0,
  );
  const a1 = pick(
    [
      `A busca do Telegram só devolve ${label}s públicos cujo nome de usuário (@) você já conhece — comunidades privadas simplesmente não aparecem. Nesta página reunimos convites já verificados de ${termo}, ordenados pelos votos reais de quem entrou antes de você.`,
      `Quase todo mundo tenta digitar o nome na lupa do Telegram e não encontra nada: o app não indexa grupos privados. Por isso montamos esta lista de ${termo} a partir de convites enviados pela comunidade e revisados manualmente, um a um.`,
      `Em vez de adivinhar nomes na busca do aplicativo, use a lista acima: ela mostra ${termo} ativos agora, com contagem de votos, categoria e descrição, para você entrar direto no que interessa.`,
    ],
    1,
  );

  const q2 = pick(
    [
      `Entrar nesses ${label}s custa alguma coisa?`,
      `Preciso pagar para acessar ${termo}?`,
      `A entrada é mesmo gratuita?`,
    ],
    2,
  );
  const a2 = pick(
    [
      `Não. Todos os convites de ${termo} desta página são gratuitos, sem cadastro no site e sem assinatura. Você entra com um clique e pode sair do ${label} quando quiser.`,
      `Zero custo. O CanaisTelegram não cobra pela entrada nem intermedia pagamentos — se alguém pedir PIX dentro de um ${label} para "liberar acesso", é golpe.`,
      `É gratuito. Basta ter o Telegram instalado; nada é cobrado para abrir os links de ${termo} listados aqui.`,
    ],
    3,
  );

  const q3 = pick(
    [
      `Com que frequência a lista de ${termo} é atualizada?`,
      `Os links de ${termo} estão ativos?`,
      `O que acontece quando um convite cai?`,
    ],
    4,
  );
  const a3 = pick(
    [
      `A lista é reordenada continuamente pelos votos e visualizações dos visitantes, e convites derrubados saem do diretório na revisão seguinte.`,
      `Revisamos os links periodicamente e removemos comunidades inativas. Como administradores podem revogar um convite a qualquer momento, se encontrar um link quebrado avise pela página de contato.`,
      `Novos ${label}s entram todos os dias, vindos de cadastros da comunidade, e passam por moderação manual antes de aparecer nesta página.`,
    ],
    5,
  );

  const q4 = pick(
    [
      `Preciso de conta no Telegram para abrir esses links?`,
      `Funciona no computador também?`,
      `Dá para entrar sem mostrar meu número de telefone?`,
    ],
    6,
  );
  const a4 = pick(
    [
      `Sim, é preciso ter uma conta gratuita no Telegram. O app funciona em Android, iPhone, Windows, macOS, Linux e pelo navegador em web.telegram.org.`,
      `Sim: além do celular, você pode abrir os links no Telegram Desktop ou direto no navegador, em web.telegram.org, com a mesma conta.`,
      `Dá. Em Configurações → Privacidade, defina "Número de telefone: ninguém" e crie um nome de usuário (@) — assim você participa de ${termo} sem expor seu contato.`,
    ],
    7,
  );

  const q5 = pick(
    [
      `Posso divulgar meu ${label} nesta lista?`,
      `Como cadastro meu ${label} aqui?`,
      `Existe custo para aparecer nesta página?`,
    ],
    8,
  );
  const a5 = pick(
    [
      `Pode, gratuitamente. Envie o link na página "Cadastrar"; após a moderação ele ganha uma página própria e passa a aparecer nas listas relacionadas a ${termo}.`,
      `O cadastro leva menos de um minuto e é grátis. Depois de aprovado, seu ${label} entra nas categorias correspondentes e pode subir na lista conforme recebe votos.`,
      `Sim, é grátis cadastrar. Também existe um impulsionamento opcional para destacar o ${label} no topo, mas ele não é necessário para aparecer.`,
    ],
    9,
  );

  return [
    { question: q1, answer: a1 },
    { question: q2, answer: a2 },
    { question: q3, answer: a3 },
    { question: q4, answer: a4 },
    { question: q5, answer: a5 },
  ];
}

const STOPWORDS = new Set([
  "de","do","da","dos","das","no","na","nos","nas","em","para","por","com","e","o","a","os","as","um","uma","como","telegram","links","link","lista","melhores","grupos","grupo","canais","canal",
]);

/** Termos usados para casar canais com o tema da landing. */
export function landingTerms(l: Landing): string[] {
  const extra = l.terms ?? [];
  const fromKeyword = l.keyword
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9+]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return Array.from(new Set([...extra.map((t) => t.toLowerCase()), ...fromKeyword]));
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
    keyword: "grupos de figurinhas telegram",
    title: "Grupos de Figurinhas no Telegram — Stickers e Packs",
    description: "Encontre grupos e canais de figurinhas no Telegram: stickers, memes e packs. Compare as comunidades cadastradas e veja como adicionar um pacote.",
    h1: "Grupos de figurinhas no Telegram",
    intro: "Encontre comunidades sobre figurinhas e stickers no Telegram. Abra a página de cada grupo ou canal para conhecer o conteúdo antes de entrar pelo convite.",
    body: [
      { heading: "Como escolher um grupo de figurinhas", text: "Confira na descrição se a comunidade reúne memes, reações, desenhos ou figurinhas animadas. Um grupo permite conversar e trocar sugestões; um canal costuma concentrar publicações dos administradores. Escolha pelo tema que você quer acompanhar, não apenas pelo nome." },
      { heading: "Como adicionar um pacote de stickers", text: "No Telegram, toque em uma figurinha e abra o pacote para ver os outros desenhos. Se o aplicativo oferecer a opção de adicionar, confirme para usá-los nas conversas. Abrir um convite de grupo não adiciona automaticamente os pacotes. A disponibilidade de um pacote em outros aplicativos depende de sua compatibilidade." },
      howToJoin,
      moderation,
    ],
    filter: { adult: false },
    terms: ["figurinha", "figurinhas", "sticker", "stickers", "packs"],
    faqs: [
      {
            "question": "Entrar no grupo adiciona as figurinhas automaticamente?",
            "answer": "Não. Abra uma figurinha no aplicativo, consulte o pacote e use a opção de adicionar quando disponível."
      },
      {
            "question": "As figurinhas também funcionam no WhatsApp?",
            "answer": "Não necessariamente. A compatibilidade e a transferência de pacotes dependem do formato e das ferramentas utilizadas."
      },
      {
            "question": "Preciso de cadastro neste site para consultar os convites?",
            "answer": "Não. As páginas são públicas. Para entrar na comunidade, siga as condições exibidas pelo Telegram e pelo administrador."
      },
      {
            "question": "Os convites podem deixar de funcionar?",
            "answer": "Sim. Administradores podem revogar convites, limitar vagas ou exigir aprovação. A presença na lista não garante disponibilidade permanente."
      },
      {
            "question": "Como sugerir uma comunidade para esta lista?",
            "answer": "Use a página Cadastrar e informe um nome, uma descrição e um link relacionados ao tema. O cadastro precisa estar aprovado para aparecer nas listas."
      }
],
  },
  {
    slug: "canais-de-filmes-e-series-telegram",
    keyword: "canais de filmes telegram",
    title: "Canais de Filmes e Séries no Telegram — Cinema e Indicações",
    description: "Descubra canais de filmes e séries no Telegram para acompanhar cinema, críticas e recomendações. Consulte as descrições e escolha o tema que interessa.",
    h1: "Canais de filmes e séries no Telegram",
    intro: "Procura canais de filmes no Telegram? Veja comunidades cadastradas sobre cinema e séries, consulte suas descrições e escolha onde acompanhar recomendações e conversas sobre lançamentos.",
    body: [
      { heading: "O que procurar em um canal de cinema", text: "Observe se o canal publica críticas, trailers, notícias ou recomendações, e se a descrição informa os gêneros abordados. Quem busca indicações de séries pode preferir um canal sobre streaming; quem quer conversar deve procurar também grupos de discussão na categoria de entretenimento." },
      { heading: "Onde assistir e como evitar links suspeitos", text: "Uma indicação de filme não significa que ele esteja disponível dentro do Telegram. Consulte os serviços oficiais para saber onde assistir e respeite os direitos dos criadores. Evite links que peçam instalação de arquivos desconhecidos ou dados de cartão para liberar uma suposta sessão gratuita." },
      howToJoin,
      moderation,
    ],
    filter: { adult: false, type: "channel" },
    terms: ["filme", "filmes", "serie", "series", "cinema", "streaming", "trailer", "trailers"],
    faqs: [
      {
            "question": "Esta página oferece filmes para baixar?",
            "answer": "Não. Esta é uma lista de comunidades cadastradas sobre cinema e séries. Consulte serviços oficiais para assistir e respeite os direitos dos criadores."
      },
      {
            "question": "Qual a diferença entre um canal e um grupo de cinema?",
            "answer": "Um canal concentra publicações dos administradores. Um grupo pode permitir discussões entre participantes, conforme suas regras."
      },
      {
            "question": "Preciso de cadastro neste site para consultar os convites?",
            "answer": "Não. As páginas são públicas. Para entrar na comunidade, siga as condições exibidas pelo Telegram e pelo administrador."
      },
      {
            "question": "Os convites podem deixar de funcionar?",
            "answer": "Sim. Administradores podem revogar convites, limitar vagas ou exigir aprovação. A presença na lista não garante disponibilidade permanente."
      },
      {
            "question": "Como sugerir uma comunidade para esta lista?",
            "answer": "Use a página Cadastrar e informe um nome, uma descrição e um link relacionados ao tema. O cadastro precisa estar aprovado para aparecer nas listas."
      }
],
  },
  {
    slug: "grupos-de-ofertas-e-promocoes-telegram",
    keyword: "grupos de promoções telegram",
    title: "Grupos de Promoções no Telegram — Ofertas e Cupons",
    description: "Encontre grupos e canais de promoções no Telegram. Compare comunidades de ofertas e cupons e confira cuidados antes de comprar por um link compartilhado.",
    h1: "Grupos de promoções e ofertas no Telegram",
    intro: "Compare grupos e canais de promoções no Telegram para acompanhar ofertas e cupons. Confira a descrição de cada comunidade e avalie a loja e o preço antes de comprar.",
    body: [
      { heading: "Grupo ou canal de ofertas: qual escolher?", text: "Canais concentram alertas publicados pelos administradores; grupos podem permitir dúvidas e comentários de participantes. Leia a descrição para saber se as ofertas são gerais ou de uma categoria específica, como eletrônicos, roupas ou itens para casa. Um desconto publicado não é garantia de menor preço." },
      { heading: "Confira o custo final antes de usar um cupom", text: "Compare o preço com outras lojas e considere frete, prazo de entrega e condições do cupom. Se houver cashback, consulte as regras do serviço responsável. Confira o endereço da loja antes de informar dados pessoais ou pagar: o diretório não vende os produtos nem garante ofertas publicadas por terceiros." },
      howToJoin,
      moderation,
    ],
    filter: { adult: false },
    terms: ["oferta", "ofertas", "promocao", "promocoes", "cupom", "cupons", "desconto", "descontos", "cashback"],
    faqs: [
      {
            "question": "Uma oferta publicada é garantia de menor preço?",
            "answer": "Não. Compare lojas, frete e condições do cupom antes de comprar."
      },
      {
            "question": "O CanaisTelegram vende os produtos anunciados?",
            "answer": "Não. O diretório apresenta comunidades. Lojas e administradores externos são responsáveis por seus anúncios e condições."
      },
      {
            "question": "Preciso de cadastro neste site para consultar os convites?",
            "answer": "Não. As páginas são públicas. Para entrar na comunidade, siga as condições exibidas pelo Telegram e pelo administrador."
      },
      {
            "question": "Os convites podem deixar de funcionar?",
            "answer": "Sim. Administradores podem revogar convites, limitar vagas ou exigir aprovação. A presença na lista não garante disponibilidade permanente."
      },
      {
            "question": "Como sugerir uma comunidade para esta lista?",
            "answer": "Use a página Cadastrar e informe um nome, uma descrição e um link relacionados ao tema. O cadastro precisa estar aprovado para aparecer nas listas."
      }
],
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
    title: "Grupos de Concursos no Telegram — Estudos, ENEM e Editais",
    description: "Encontre grupos e canais de concursos e estudos no Telegram. Compare temas como ENEM e vestibulares e confira como verificar editais nas fontes oficiais.",
    h1: "Grupos de estudos e concursos no Telegram",
    intro: "Encontre grupos de concursos no Telegram e comunidades de estudos para ENEM e vestibulares. Escolha pelo objetivo informado na descrição e confirme editais e prazos nos sites oficiais.",
    body: [
      { heading: "Escolha uma comunidade alinhada ao seu objetivo", text: "Veja se a descrição menciona seu concurso, matéria ou etapa de preparação. Grupos são úteis para discutir exercícios e organizar estudos; canais podem concentrar avisos e materiais publicados pelos administradores. Não confunda quantidade de mensagens com qualidade do conteúdo." },
      { heading: "Editais, inscrições e materiais: verifique a origem", text: "Use mensagens do Telegram como ponto de partida, não como confirmação de datas. Consulte o edital no site do órgão ou da banca e confira retificações antes de se inscrever. Priorize materiais disponibilizados pelos autores e desconfie de pessoas que prometam aprovação garantida ou cobrem por supostas vagas." },
      howToJoin,
      moderation,
    ],
    filter: { adult: false },
    terms: ["concurso", "concursos", "estudo", "estudos", "enem", "vestibular", "vestibulares", "edital", "editais", "oab"],
    faqs: [
      {
            "question": "Posso confiar em datas de inscrição compartilhadas no grupo?",
            "answer": "Confirme sempre no edital e nas retificações publicadas pelo órgão ou pela banca responsável."
      },
      {
            "question": "O grupo garante aprovação em concurso?",
            "answer": "Não. Uma comunidade pode apoiar a preparação, mas não garante resultados nem substitui as fontes oficiais."
      },
      {
            "question": "Preciso de cadastro neste site para consultar os convites?",
            "answer": "Não. As páginas são públicas. Para entrar na comunidade, siga as condições exibidas pelo Telegram e pelo administrador."
      },
      {
            "question": "Os convites podem deixar de funcionar?",
            "answer": "Sim. Administradores podem revogar convites, limitar vagas ou exigir aprovação. A presença na lista não garante disponibilidade permanente."
      },
      {
            "question": "Como sugerir uma comunidade para esta lista?",
            "answer": "Use a página Cadastrar e informe um nome, uma descrição e um link relacionados ao tema. O cadastro precisa estar aprovado para aparecer nas listas."
      }
],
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
  // ===== Temas amplos de alto volume =====
  {
    slug: "grupos-de-empregos-telegram",
    keyword: "grupos de empregos telegram",
    title: "Grupos de Empregos no Telegram — Vagas e Comunidades",
    description: "Encontre grupos e canais de empregos no Telegram. Compare comunidades por área, vagas e trabalho remoto, com cuidados para verificar anúncios antes de se candidatar.",
    h1: "Grupos de empregos no Telegram",
    intro: "Procura grupos de empregos no Telegram? Consulte comunidades cadastradas sobre vagas, trabalho remoto e oportunidades profissionais. Leia a descrição e confirme cada anúncio com a empresa responsável.",
    body: [
      { heading: "Como escolher um grupo de vagas", text: "Procure na descrição a cidade, a área profissional e o tipo de oportunidade que interessa: presencial, remoto, estágio ou trabalho freelancer. Um grupo pode servir para networking, enquanto um canal costuma reunir anúncios. Confira a data de cada vaga e se existe uma forma de candidatura identificada." },
      { heading: "Antes de enviar seu currículo", text: "Verifique a empresa e procure a oportunidade em seus canais oficiais quando possível. Envie somente os dados necessários para a candidatura e evite documentos ou informações bancárias em grupos públicos. Desconfie de pedidos de depósito para reservar uma vaga e de promessas de contratação sem um processo claro." },
      howToJoin,
      moderation,
    ],
    filter: { adult: false },
    terms: ["emprego", "empregos", "vaga", "vagas", "trabalho", "freelancer", "home office", "remoto", "remotas"],
    faqs: [
      {
            "question": "O diretório garante a contratação?",
            "answer": "Não. O site lista comunidades, não contrata nem verifica cada vaga compartilhada por terceiros."
      },
      {
            "question": "Como conferir se uma vaga é verdadeira?",
            "answer": "Pesquise a empresa e os canais oficiais de candidatura. Confira a data do anúncio e desconfie de pedidos de pagamento para reservar uma vaga."
      },
      {
            "question": "Preciso de cadastro neste site para consultar os convites?",
            "answer": "Não. As páginas são públicas. Para entrar na comunidade, siga as condições exibidas pelo Telegram e pelo administrador."
      },
      {
            "question": "Os convites podem deixar de funcionar?",
            "answer": "Sim. Administradores podem revogar convites, limitar vagas ou exigir aprovação. A presença na lista não garante disponibilidade permanente."
      },
      {
            "question": "Como sugerir uma comunidade para esta lista?",
            "answer": "Use a página Cadastrar e informe um nome, uma descrição e um link relacionados ao tema. O cadastro precisa estar aprovado para aparecer nas listas."
      }
],
  },
  {
    slug: "canais-de-tecnologia-telegram",
    keyword: "canais de tecnologia telegram",
    title: "Canais de Tecnologia no Telegram — Notícias, Apps e Dicas",
    description:
      "Canais do Telegram sobre tecnologia: notícias de apps, celulares, inteligência artificial, programação e dicas de produtos. Lista gratuita e moderada.",
    h1: "Canais de tecnologia no Telegram",
    intro:
      "Acompanhe lançamentos, dicas de aplicativos, inteligência artificial e programação direto no Telegram, sem depender de algoritmo de rede social.",
    body: [howToJoin, moderation],
    filter: { type: "channel" },
    terms: ["tecnologia", "tech", "programação", "programacao", "apps", "android", "ia", "inteligência artificial"],
    faqs: baseFaqs("canais de tecnologia no Telegram", "canal"),
  },
  {
    slug: "grupos-de-renda-extra-telegram",
    keyword: "grupos de renda extra telegram",
    title: "Grupos de Renda Extra no Telegram — Ganhe Dinheiro Online",
    description:
      "Grupos e canais do Telegram sobre renda extra: afiliados, vendas online, freelas e bicos. Lista gratuita, moderada e ordenada pelos mais votados.",
    h1: "Grupos de renda extra no Telegram",
    intro:
      "Comunidades brasileiras sobre formas de ganhar dinheiro por fora: afiliados, vendas, serviços e oportunidades compartilhadas pelos próprios membros.",
    body: [
      {
        heading: "Cuidado com promessas de dinheiro fácil",
        text: "Renda extra de verdade envolve trabalho: vender produtos, prestar serviços ou divulgar como afiliado. Desconfie de grupos que prometem lucro garantido, rendimento fixo por dia ou pedem investimento inicial para 'liberar ganhos' — esse é o padrão dos golpes de pirâmide e dos falsos investimentos. Nunca envie dinheiro para administradores de grupo e pesquise o nome de qualquer plataforma antes de depositar qualquer valor.",
      },
      howToJoin,
      moderation,
    ],
    filter: {},
    terms: ["renda extra", "dinheiro", "afiliado", "afiliados", "vendas", "ganhar"],
    faqs: baseFaqs("grupos de renda extra no Telegram", "grupo"),
  },
  {
    slug: "grupos-de-receitas-telegram",
    keyword: "grupos de receitas telegram",
    title: "Grupos de Receitas no Telegram — Culinária e Doces",
    description:
      "Grupos e canais do Telegram com receitas grátis: doces para vender, marmitas, bolos e comida caseira. Links públicos, moderados e atualizados.",
    h1: "Grupos de receitas no Telegram",
    intro:
      "Comunidades de culinária que compartilham receitas todos os dias — de doces para vender a pratos caseiros completos, com passo a passo e fotos.",
    body: [howToJoin, moderation],
    filter: {},
    terms: ["receita", "receitas", "culinária", "culinaria", "doces", "bolo", "cozinha"],
    faqs: baseFaqs("grupos de receitas no Telegram", "grupo"),
  },
  {
    slug: "grupos-de-fitness-telegram",
    keyword: "grupos de fitness telegram",
    title: "Grupos de Fitness no Telegram — Treino, Dieta e Saúde",
    description:
      "Grupos e canais do Telegram sobre academia, treino, dieta e emagrecimento: dicas, planilhas e motivação diária. Entrada gratuita e links verificados.",
    h1: "Grupos de fitness no Telegram",
    intro:
      "Comunidades de treino e alimentação para trocar dicas, planilhas de treino e acompanhar a evolução junto com outras pessoas.",
    body: [howToJoin, moderation],
    filter: {},
    terms: ["fitness", "academia", "treino", "dieta", "emagrecimento", "saúde", "saude"],
    faqs: baseFaqs("grupos de fitness no Telegram", "grupo"),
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
