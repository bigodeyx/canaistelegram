import { landingTerms, type Landing } from "@/lib/landings";

type Entry = {
  title: string;
  description?: string | null;
  type: string;
  is_adult: boolean;
  category?: { name: string } | null;
};

export function normalizeLandingText(text: string) {
  return text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function normalizedLandingTerms(landing: Landing) {
  return landingTerms(landing).map(normalizeLandingText).filter(Boolean);
}

export function selectLandingEntries<T extends Entry>(entries: T[], landing: Landing) {
  const terms = normalizedLandingTerms(landing);
  return entries
    .filter((entry) =>
      (landing.filter.adult === undefined || entry.is_adult === landing.filter.adult) &&
      (landing.filter.type === undefined || entry.type === landing.filter.type),
    )
    .map((entry) => {
      const text = ` ${normalizeLandingText(`${entry.title} ${entry.description ?? ""} ${entry.category?.name ?? ""}`)} `;
      const score = terms.reduce((total, term) => total + Number(text.includes(` ${term} `)), 0);
      return { entry, score };
    })
    .filter(({ score }) => terms.length === 0 || score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry);
}