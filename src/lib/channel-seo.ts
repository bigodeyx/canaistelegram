import type { FAQ } from "@/lib/article-faqs";

export type ChannelSeoInput = {
  title: string;
  description?: string | null;
  categoryName?: string | null;
  type?: string | null;
  isAdult?: boolean;
};

function clean(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

/** Auto-generated meta description from title, description and category. */
export function buildChannelMetaDescription({
  title,
  description,
  categoryName,
  type,
  isAdult,
}: ChannelSeoInput): string {
  const label = type === "group" ? "grupo" : "canal";
  const base = clean(description ?? "");
  const cat = categoryName ? ` de ${categoryName}` : "";
  const intro = `${title} — ${label} do Telegram${cat}${isAdult ? " (+18)" : ""}. `;
  const outro = `Entre grátis com 1 clique, sem cadastro. Link atualizado no CanaisTelegram.`;
  const full = base ? `${intro}${base} ${outro}` : `${intro}${outro}`;
  return clean(full).slice(0, 158);
}

/** Auto-generated FAQ tailored to the channel's title, category and type. */
export function buildChannelFaqs({
  title,
  categoryName,
  type,
  isAdult,
}: ChannelSeoInput): FAQ[] {
  const label = type === "group" ? "grupo" : "canal";
  const cat = categoryName ?? "Telegram";

  const faqs: FAQ[] = [
    {
      question: `Como entrar no ${label} ${title} no Telegram?`,
      answer: `Basta clicar no botão “Entrar no ${label}” nesta página. Você será redirecionado para o aplicativo do Telegram e poderá confirmar a entrada em ${title} com um clique, sem cadastro no CanaisTelegram.`,
    },
    {
      question: `O ${label} ${title} é gratuito?`,
      answer: `Sim. A entrada em ${title} é 100% gratuita, como em qualquer ${label} público do Telegram. Você pode sair quando quiser, sem custos e sem burocracia.`,
    },
    {
      question: `Sobre o que é o ${label} ${title}?`,
      answer: `${title} é um ${label} do Telegram da categoria ${cat}. O conteúdo é publicado diretamente pelos administradores do ${label}, e o CanaisTelegram apenas organiza e divulga o link oficial de convite.`,
    },
    {
      question: `O link de ${title} está atualizado?`,
      answer: `Sim. Todos os links passam por moderação manual e são revisados periodicamente. Se o convite estiver expirado, avise pela página de contato para que a listagem seja corrigida ou removida.`,
    },
    {
      question: isAdult
        ? `O ${label} ${title} tem conteúdo adulto?`
        : `Preciso ter conta no Telegram para entrar em ${title}?`,
      answer: isAdult
        ? `Sim. ${title} é destinado exclusivamente a maiores de 18 anos. O CanaisTelegram não hospeda nenhum conteúdo: o acesso acontece dentro do próprio Telegram, sob responsabilidade dos administradores do ${label}.`
        : `Sim. É necessário ter o Telegram instalado e uma conta ativa para acessar ${title}. O aplicativo é gratuito e está disponível para Android, iPhone, Windows, macOS e navegador.`,
    },
  ];

  if (categoryName) {
    faqs.push({
      question: `Existem outros ${label}s de ${categoryName} no Telegram?`,
      answer: `Sim. Além de ${title}, o CanaisTelegram lista dezenas de outros ${label}s de ${categoryName}, ordenados por votos e visualizações reais. Veja a lista completa da categoria ${categoryName} nesta mesma página, logo abaixo.`,
    });
  }

  return faqs;
}

export function faqJsonLd(faqs: FAQ[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}
