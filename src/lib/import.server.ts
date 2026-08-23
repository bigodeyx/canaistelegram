/**
 * Server-only helpers for bulk channel import.
 * Fetches public preview metadata from telegram links and guesses a category.
 */

export type TelegramPreview = {
  username: string;
  url: string;
  title: string;
  description: string;
  image: string | null;
  type: "channel" | "group";
  members: number | null;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export type TelegramTarget = {
  kind: "username" | "invite";
  /** username, or invite hash (without +/joinchat) */
  id: string;
  url: string;
};

/** Accepts @user, t.me/user, t.me/+HASH and t.me/joinchat/HASH. */
export function extractTarget(raw: string): TelegramTarget | null {
  const line = raw.trim();
  if (!line) return null;
  const cleaned = line
    .replace(/^@/, "")
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?(t\.me|telegram\.me|telegram\.dog)\//i, "")
    .replace(/^s\//i, "")
    .split(/[?#]/)[0]
    .replace(/\/+$/, "");
  if (!cleaned) return null;

  const invite = cleaned.match(/^(?:\+|joinchat\/)([a-zA-Z0-9_-]{10,})$/);
  if (invite) {
    return { kind: "invite", id: invite[1], url: `https://t.me/+${invite[1]}` };
  }

  if (!/^[a-zA-Z0-9_]{4,32}$/.test(cleaned)) return null;
  return { kind: "username", id: cleaned, url: `https://t.me/${cleaned}` };
}

export function extractUsername(raw: string): string | null {
  const t = extractTarget(raw);
  return t?.kind === "username" ? t.id : null;
}

function meta(html: string, prop: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`,
    "i",
  );
  const alt = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i",
  );
  return html.match(re)?.[1] ?? html.match(alt)?.[1] ?? null;
}

function decode(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchTelegramPreview(
  usernameOrUrl: string,
): Promise<TelegramPreview | null> {
  const target = extractTarget(usernameOrUrl);
  if (!target) return null;
  const username = target.id;

  let html = "";
  try {
    const res = await fetch(target.url, {
      headers: { "user-agent": UA, accept: "text/html" },
    });
    if (!res.ok) return null;
    html = await res.text();
  } catch {
    return null;
  }

  const title = decode(meta(html, "og:title") ?? "");
  if (!title || /^Telegram: Contact/i.test(title)) return null;

  const description = decode(meta(html, "og:description") ?? "");
  const image = meta(html, "og:image");
  const extra = html.match(/tgme_page_extra">([^<]*)/i)?.[1] ?? "";
  const isGroup = /member/i.test(extra) || target.kind === "invite";
  const members = Number((extra.match(/[\d\s\u00a0]+/)?.[0] ?? "").replace(/[^\d]/g, "")) || null;

  return {
    username,
    url: target.url,
    title: title.slice(0, 100),
    description,
    image: image && image.startsWith("http") ? image : null,
    type: isGroup ? "group" : "channel",
    members,
  };
}

const ADULT_WORDS = [
  "porn", "pornô", "porno", "putaria", "nude", "nudes", "sexo", "sex", "xxx",
  "18+", "+18", "adulto", "adult", "onlyfans", "vazad", "leak", "hentai",
  "novinha", "safad", "sensual", "erotic", "eroti", "privacy", "pack",
];

export function guessIsAdult(text: string): boolean {
  const t = text.toLowerCase();
  return ADULT_WORDS.some((w) => t.includes(w));
}

/** Extra keywords per category slug — merged with the category name/slug tokens. */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  filmes: ["filme", "cinema", "movie", "serie", "séries", "netflix", "dublado", "legendado"],
  series: ["serie", "série", "temporada", "episódio", "netflix"],
  musica: ["música", "musica", "music", "mp3", "funk", "sertanejo", "rap", "playlist"],
  animes: ["anime", "otaku", "manga", "mangá", "naruto", "one piece"],
  jogos: ["jogo", "game", "gamer", "free fire", "steam", "minecraft", "roblox"],
  criptomoedas: ["cripto", "crypto", "bitcoin", "btc", "trade", "airdrop", "nft", "binance"],
  financas: ["finança", "financ", "investi", "bolsa", "ações", "dinheiro", "renda"],
  noticias: ["notícia", "noticia", "news", "jornal", "urgente"],
  promocoes: ["promoç", "promo", "cupom", "desconto", "oferta", "achadinho", "shopee"],
  estudos: ["estudo", "concurso", "enem", "curso", "apostila", "faculdade", "vestibular"],
  tecnologia: ["tech", "tecnologia", "programaç", "dev", "linux", "android", "ios", "app"],
  memes: ["meme", "humor", "engraçad", "zoeira", "piada"],
  namoro: ["namoro", "amizade", "relacionamento", "date", "encontro", "solteir"],
  esportes: ["futebol", "esporte", "jogo ao vivo", "brasileirão", "nba", "aposta", "bet", "tips"],
  livros: ["livro", "ebook", "leitura", "pdf"],
  religiao: ["deus", "jesus", "bíblia", "biblia", "gospel", "oração", "evangel", "católic"],
  emprego: ["vaga", "emprego", "trabalho", "freelance", "home office"],
  adulto: ADULT_WORDS,
  porno: ADULT_WORDS,
  vazados: ["vazad", "leak", "onlyfans", "privacy", "pack"],
};

export type CategoryRow = { id: string; slug: string; name: string; is_adult: boolean };

function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function guessCategory(
  text: string,
  categories: CategoryRow[],
): CategoryRow | null {
  const t = norm(text);
  let best: { cat: CategoryRow; score: number } | null = null;

  for (const cat of categories) {
    const words = new Set<string>([
      ...norm(cat.name).split(/[^a-z0-9]+/).filter((w) => w.length > 3),
      ...norm(cat.slug).split(/[^a-z0-9]+/).filter((w) => w.length > 3),
      ...(CATEGORY_KEYWORDS[cat.slug] ?? []).map(norm),
    ]);
    let score = 0;
    for (const w of words) if (w && t.includes(w)) score += w.length;
    if (score > 0 && (!best || score > best.score)) best = { cat, score };
  }

  return best?.cat ?? null;
}

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "canal"
  );
}

export function buildDescription(p: TelegramPreview, categoryName: string): string {
  const base = p.description?.trim();
  if (base && base.length >= 60) return base.slice(0, 900);
  const membersTxt = p.members
    ? ` com ${p.members.toLocaleString("pt-BR")} ${p.type === "group" ? "membros" : "inscritos"}`
    : "";
  const extra = `${p.title} é um ${p.type === "group" ? "grupo" : "canal"} do Telegram da categoria ${categoryName}${membersTxt}. Entre com um clique e receba as novidades direto no seu Telegram, sem cadastro e totalmente grátis.`;
  return base ? `${base} ${extra}`.slice(0, 900) : extra.slice(0, 900);
}
