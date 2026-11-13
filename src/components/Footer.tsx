import { Link } from "@tanstack/react-router";
import { Send } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-secondary/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-hero">
              <Send className="h-3.5 w-3.5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="font-display text-base font-bold">GruposTelegram</span>
          </div>
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            O maior diretório brasileiro de canais e grupos do Telegram. Encontre, descubra e cadastre comunidades incríveis 100% gratuito.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold">Navegar</h4>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground">Início</Link></li>
            <li><Link to="/grupos" className="hover:text-foreground">Grupos do Telegram</Link></li>
            <li><Link to="/categorias" className="hover:text-foreground">Categorias</Link></li>
            <li><Link to="/enviar" className="hover:text-foreground">Cadastrar canal</Link></li>
            <li><Link to="/sobre" className="hover:text-foreground">Sobre</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold">Legal</h4>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><span className="opacity-70">Termos de uso</span></li>
            <li><span className="opacity-70">Privacidade (LGPD)</span></li>
            <li><span className="opacity-70">DMCA / Denúncias</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} GruposTelegram. Não somos afiliados ao Telegram®.</p>
          <p>Conteúdo +18 destinado exclusivamente a maiores de 18 anos.</p>
        </div>
      </div>
    </footer>
  );
}
