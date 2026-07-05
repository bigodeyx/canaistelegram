import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChannelCard } from "@/components/ChannelCard";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Search, ShieldAlert, Plus, AlertTriangle } from "lucide-react";
import { useState } from "react";

const URL = "https://www.canaistelegram.online/telegram-vazados";
const TITLE = "Telegram Vazados 2026: Canais +18 Adultos do Brasil (Lista)";
const DESCRIPTION =
  "Lista atualizada de canais +18 do Telegram no Brasil em 2026. Conteúdo adulto legal, com criadoras maiores de idade, organizado por categoria e moderado.";

const FAQS = [
  {
    question: "O que são os canais de 'telegram vazados'?",
    answer:
      "No vocabulário popular, 'telegram vazados' virou sinônimo de canais adultos (+18) que reúnem conteúdo de criadoras de plataformas como OnlyFans, Privacy e similares. No CanaisTelegram listamos apenas canais que publicam conteúdo legal — material produzido e disponibilizado pelas próprias criadoras maiores de idade, ou compilados promocionais autorizados. Não listamos canais com conteúdo não consensual.",
  },
  {
    question: "É legal entrar em canais +18 do Telegram?",
    answer:
      "Entrar em um canal adulto público no Telegram é legal no Brasil para maiores de 18 anos, desde que o conteúdo envolva apenas adultos e tenha sido publicado com consentimento das pessoas mostradas. Compartilhar, baixar ou redistribuir conteúdo íntimo de alguém sem autorização é crime previsto na Lei 13.718/2018 (até 5 anos de prisão) e na Lei 13.772/2018.",
  },
  {
    question: "Como diferenciar um canal legítimo de um canal com conteúdo vazado ilegal?",
    answer:
      "Canais legítimos identificam a criadora, mostram o link oficial dela (Instagram, OnlyFans, Privacy), respondem a ela como administradora ou afiliada e não prometem 'pack vazado' de menores ou de pessoas que não autorizaram. Fuja de canais que oferecem nudes de famosas 'sem autorização', conteúdo de adolescentes, ou pedem pagamento por material supostamente roubado — isso é crime e expõe quem entra também.",
  },
  {
    question: "Como denunciar um canal do Telegram com conteúdo ilegal?",
    answer:
      "Dentro do app, abra o canal, toque no nome no topo, role até o fim e selecione 'Reportar'. Escolha o motivo (pornografia infantil, conteúdo não consensual, etc.). Para denúncias formais no Brasil, registre boletim de ocorrência on-line na delegacia de crimes cibernéticos do seu estado e acione a SaferNet em safernet.org.br/denuncie. O Telegram remove canais com material infantil em até 24h após denúncia confirmada.",
  },
  {
    question: "Os canais listados aqui são gratuitos?",
    answer:
      "A entrada nos canais públicos é 100% gratuita. Alguns canais funcionam como vitrine e oferecem conteúdo extra mediante assinatura paga em plataformas externas (OnlyFans, Privacy) — isso é uma transação direta entre você e a criadora, fora do CanaisTelegram.",
  },
  {
    question: "Como entrar em um canal +18 do Telegram com segurança?",
    answer:
      "1) Configure o Telegram para ocultar seu número de telefone em Configurações → Privacidade → Número. 2) Use um nome de usuário (@) em vez do telefone para que ninguém consiga te localizar pelo contato. 3) Nunca envie dados pessoais, PIX ou fotos íntimas em chats privados que surgirem após você entrar no canal — golpes de extorsão são comuns nesse nicho. 4) Confirme que você tem 18 anos ou mais antes de entrar.",
  },
  {
    question: "Por que alguns canais +18 são removidos do Telegram?",
    answer:
      "O Telegram remove canais que violam os Termos de Serviço: conteúdo envolvendo menores (banimento imediato e denúncia às autoridades), divulgação não consensual de material íntimo (revenge porn) e spam massivo. Canais adultos legais com criadoras adultas e conteúdo consensual normalmente continuam no ar — por isso a lista do CanaisTelegram é re-verificada manualmente e canais derrubados são removidos do diretório.",
  },
  {
    question: "Posso cadastrar meu canal +18 no diretório?",
    answer:
      "Sim, desde que você seja a criadora, a equipe oficial dela ou um afiliado autorizado, e que o canal só publique conteúdo de pessoas adultas que consentiram com a divulgação. Acesse 'Cadastrar canal', marque a opção +18 e aguarde a moderação manual. Canais que reposatam material sem autorização são rejeitados.",
  },
];

export const Route = createFileRoute("/telegram-vazados")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      {
        name: "keywords",
        content:
          "telegram vazados, canais +18 telegram, canais adultos telegram, telegram adulto, vazados telegram 2026, canais +18 brasil",
      },
      { name: "rating", content: "adult" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESCRIPTION,
          url: URL,
          inLanguage: "pt-BR",
          isFamilyFriendly: false,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }),
      },
    ],
  }),
  component: VazadosPage,
});

function VazadosPage() {
  const [q, setQ] = useState("");

  const { data: channels, isLoading } = useQuery({
    queryKey: ["vazados-adult"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, category:categories(name,slug)")
        .eq("status", "approved")
        .eq("is_adult", true)
        .order("votes_up", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });

  const filtered = (channels || []).filter((g: any) =>
    q ? `${g.title} ${g.description}`.toLowerCase().includes(q.toLowerCase()) : true
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-xs font-semibold text-adult">
          <ShieldAlert className="h-3.5 w-3.5" /> Conteúdo +18 — somente adultos
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">
          Telegram Vazados: Canais +18 em 2026
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Lista atualizada de canais adultos do Telegram no Brasil. Trabalhamos apenas com
          conteúdo <strong>legal e consensual</strong> — divulgação autorizada por criadoras
          maiores de idade. Não promovemos material não consensual.
        </p>

        <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar canal +18 por nome..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <aside className="mt-8 flex items-start gap-3 rounded-2xl border border-adult/30 bg-adult/5 p-5 text-sm">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-adult" />
        <div>
          <p className="font-semibold text-foreground">Aviso editorial</p>
          <p className="mt-1 text-muted-foreground">
            Compartilhar imagens íntimas de alguém sem autorização é crime no Brasil
            (Lei 13.718/2018, pena de até 5 anos). Nunca redistribuímos, recomendamos ou
            permitimos cadastro de canais com conteúdo de menores ou de pessoas que não
            consentiram com a divulgação. Encontrou algo assim? Use o botão Reportar dentro
            do Telegram e denuncie em{" "}
            <a
              href="https://new.safernet.org.br/denuncie"
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-medium text-primary hover:underline"
            >
              safernet.org.br/denuncie
            </a>
            .
          </p>
        </div>
      </aside>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold">
          Canais +18 mais votados ({filtered.length})
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <ChannelCard key={c.id} c={c as never} />
          ))}
        </div>
        {!isLoading && filtered.length === 0 && (
          <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
            <p className="text-muted-foreground">
              Nenhum canal +18 corresponde a esse termo no momento.
            </p>
          </div>
        )}
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-gradient-card p-6 sm:p-10">
        <h2 className="font-display text-2xl font-bold">
          Como entrar em um canal +18 com segurança
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-foreground/90">
          <li>
            Confirme que você tem <strong>18 anos ou mais</strong> antes de prosseguir.
          </li>
          <li>
            No Telegram, vá em <em>Configurações → Privacidade</em> e oculte o número de
            telefone e a foto para "Ninguém".
          </li>
          <li>Defina um <strong>nome de usuário (@)</strong> para que o app não exponha seu telefone.</li>
          <li>Escolha um canal da lista e toque em "Entrar no canal".</li>
          <li>
            Nunca envie PIX, fotos pessoais ou dados a quem chamar você no privado depois — é o
            golpe mais comum nesse nicho.
          </li>
        </ol>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">
          Perguntas frequentes sobre canais +18 do Telegram
        </h2>
        <div className="mt-6 space-y-4">
          {FAQS.map((f, i) => (
            <details
              key={i}
              className="group rounded-2xl border border-border bg-secondary/30 p-5"
            >
              <summary className="cursor-pointer font-display text-base font-semibold marker:hidden">
                {f.question}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Explore por categoria +18</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Navegue pelos canais adultos organizados por nicho — cada categoria é atualizada com novos canais aprovados
          toda semana.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link to="/categoria/$slug" params={{ slug: "adulto-geral" }} className="rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-adult hover:border-adult/70">Adulto Geral</Link>
          <Link to="/categoria/$slug" params={{ slug: "adulto-amadoras" }} className="rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-adult hover:border-adult/70">Amadoras</Link>
          <Link to="/categorias" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Ver todas categorias</Link>
          <Link to="/canais" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Todos os canais</Link>
          <Link to="/grupos" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Grupos populares</Link>
          <Link to="/blog" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Guias no blog</Link>
        </div>
      </section>


      <div className="mt-16 flex flex-col items-center gap-3 rounded-2xl border border-border bg-gradient-hero p-8 text-center text-primary-foreground">
        <h3 className="font-display text-2xl font-bold">É criadora de conteúdo +18?</h3>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre seu canal oficial gratuitamente e alcance novos assinantes. Aceitamos apenas
          canais com criadoras maiores de idade e conteúdo autorizado.
        </p>
        <Link
          to="/enviar"
          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Plus className="h-4 w-4" /> Cadastrar canal +18 grátis
        </Link>
      </div>
    </div>
  );
}
