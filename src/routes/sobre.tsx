import { createFileRoute, Link } from "@tanstack/react-router";
import { Send, ShieldCheck, Sparkles, Users } from "lucide-react";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre o CanaisTelegram — O maior diretório Telegram do Brasil" },
      { name: "description", content: "Conheça o CanaisTelegram, plataforma gratuita que conecta pessoas aos melhores canais e grupos do Telegram do Brasil." },
      { property: "og:title", content: "Sobre o CanaisTelegram" },
      { property: "og:description", content: "O maior diretório brasileiro de canais e grupos do Telegram." },
      { property: "og:url", content: "https://www.canaistelegram.online/sobre" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "canonical", href: "https://www.canaistelegram.online/sobre" },
    ],
  }),

  component: SobrePage,
});

function SobrePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-hero shadow-glow">
        <Send className="h-6 w-6 text-primary-foreground" />
      </div>
      <h1 className="mt-6 font-display text-4xl font-bold sm:text-5xl">Sobre o CanaisTelegram</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Somos uma plataforma <strong className="text-foreground">100% gratuita</strong> criada para conectar pessoas às melhores comunidades do Telegram.
      </p>

      <div className="prose-sm mt-8 space-y-5 text-base leading-relaxed text-muted-foreground">
        <p>
          Aqui você encontra <strong className="text-foreground">canais de notícias, tecnologia, memes, cursos, criptomoedas, esportes</strong> e muito mais — tudo organizado por categoria e validado pela nossa equipe.
        </p>
        <p>
          Nosso objetivo é simples: <strong className="text-foreground">facilitar a descoberta de conteúdo de qualidade</strong> e dar visibilidade para criadores que constroem comunidades incríveis no Telegram.
        </p>
        <p>
          Cadastre seu canal em menos de 1 minuto e comece a receber novos membros hoje mesmo.
        </p>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Moderação ativa", text: "Todo cadastro é revisado para garantir qualidade." },
          { icon: Sparkles, title: "Sem cadastro", text: "Use o site e descubra canais sem precisar criar conta." },
          { icon: Users, title: "Comunidade", text: "Milhares de usuários descobrem novos canais diariamente." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-5">
            <Icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 text-base font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}

      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link to="/enviar" className="rounded-xl bg-gradient-hero px-5 py-3 text-sm font-semibold text-primary-foreground">Cadastrar meu canal</Link>
        <Link to="/categorias" className="rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold">Explorar categorias</Link>
      </div>
    </div>
  );
}
