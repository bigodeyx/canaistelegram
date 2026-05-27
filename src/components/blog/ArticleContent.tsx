import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Flame, Eye, ThumbsUp } from "lucide-react";

export type ArticleChannel = {
  slug: string;
  title: string;
  description: string;
  type: string;
  votes_up: number;
  views: number;
  categorySlug: string;
  categoryName: string;
};

type Props = { slug: string; channels: ArticleChannel[] };

export function ArticleContent({ slug, channels }: Props) {
  if (slug === "melhores-canais-telegram-2026") return <MelhoresCanais2026 channels={channels} />;
  if (slug === "como-criar-canal-telegram-passo-a-passo") return <ComoCriarCanal channels={channels} />;
  if (slug === "grupos-telegram-vs-canais-diferencas") return <GruposVsCanais channels={channels} />;
  if (slug === "como-encontrar-grupos-telegram") return <ComoEncontrarGrupos channels={channels} />;
  return null;
}

function ComoEncontrarGrupos({ channels }: { channels: ArticleChannel[] }) {
  const grupos = channels.filter((c) => c.type === "group").slice(0, 6);
  return (
    <>
      <p>
        Encontrar bons <strong>grupos do Telegram</strong> em 2026 deixou de ser óbvio: a busca
        interna do app mostra resultados limitados, muitos grupos brasileiros são privados, e a
        qualidade varia enormemente. Este guia explica <strong>como achar, encontrar e entrar em
        grupos do Telegram</strong> usando todos os métodos que funcionam hoje — começando pelo
        mais rápido.
      </p>

      <h2>1. Usando um diretório (a forma mais rápida)</h2>
      <p>
        Diretórios como o <Link to="/">CanaisTelegram</Link> reúnem milhares de grupos públicos e
        privados em um só lugar, organizados por categoria e ordenados por votos da comunidade.
        É a maneira mais rápida de <strong>achar grupos no Telegram</strong> sem ter que adivinhar
        palavras-chave.
      </p>
      <p>
        Exemplo de grupos populares cadastrados agora:
      </p>
      <div className="not-prose my-5 grid gap-3 sm:grid-cols-2">
        {grupos.map((c) => <ChannelCard key={c.slug} c={c} />)}
      </div>
      <p>
        Veja a lista completa em <Link to="/grupos">canaistelegram.online/grupos</Link>.
      </p>

      <h2>2. Pela busca interna do Telegram</h2>
      <p>
        Abra o Telegram, toque na lupa de busca e digite uma palavra-chave do seu interesse — por
        exemplo <em>"memes brasil"</em>, <em>"futebol"</em>, <em>"ofertas"</em>. O app retorna
        usuários, canais e grupos públicos correspondentes.
      </p>
      <p>
        Limitações: só aparecem grupos com <strong>nome público indexado</strong>. A maioria dos
        grupos brasileiros mais ativos é privada e <strong>não aparece nessa busca</strong> — só
        em diretórios externos.
      </p>

      <h2>3. Por links de convite (t.me/joinchat ou t.me/+...)</h2>
      <p>
        Links de convite são a única forma de entrar em grupos privados. Eles têm o formato
        <code>t.me/+codigo</code> ou o antigo <code>t.me/joinchat/codigo</code>. Quando alguém
        compartilha esse link, basta tocar nele para o Telegram abrir o convite — você só precisa
        confirmar.
      </p>
      <ul>
        <li>Links de convite podem ter limite de usos ou expirar.</li>
        <li>O admin do grupo pode revogar o link a qualquer momento.</li>
        <li>Prefira links de fontes confiáveis (diretórios moderados, sites oficiais).</li>
      </ul>

      <h2>4. Por categorias e nichos</h2>
      <p>
        Se você não tem um grupo específico em mente, navegar por <Link to="/categorias">categoria</Link>
        é a melhor estratégia. Os nichos mais ativos no Telegram brasileiro em 2026 são:
      </p>
      <ul>
        <li><strong>Ofertas e cupons</strong> — alertas em tempo real, erros de preço.</li>
        <li><strong>Notícias</strong> — manchetes minutos antes dos grandes portais.</li>
        <li><strong>Futebol e esportes</strong> — bastidores, escalações, palpites.</li>
        <li><strong>Tecnologia e cripto</strong> — vagas remotas, alertas de mercado.</li>
        <li><strong>Memes e cultura pop</strong> — comunidades enormes e descontraídas.</li>
        <li><strong>Educação</strong> — concurseiros, vestibulandos, idiomas.</li>
      </ul>

      <h2>5. Como escolher um bom grupo antes de entrar</h2>
      <ol>
        <li><strong>Número de membros</strong> — grupos com 1.000+ membros costumam ser mais estáveis.</li>
        <li><strong>Atividade recente</strong> — abra e veja se há mensagens dos últimos dias.</li>
        <li><strong>Descrição clara</strong> — grupos sérios explicam regras e propósito.</li>
        <li><strong>Avaliações da comunidade</strong> — no CanaisTelegram, veja votos e visualizações.</li>
        <li><strong>Moderação ativa</strong> — grupos sem moderação viram spam rapidamente.</li>
      </ol>

      <h2>6. Cuidados de segurança ao entrar em grupos</h2>
      <ul>
        <li>Configure <strong>Privacidade → Número de telefone → Ninguém</strong> antes de entrar.</li>
        <li>Nunca envie dados bancários, documentos ou senhas em grupos abertos.</li>
        <li>Desconfie de promessas de dinheiro fácil, "grupo VIP pago" ou links encurtados.</li>
        <li>Saia de qualquer grupo que comece a fazer spam ou pedir dinheiro.</li>
      </ul>

      <h2>Pronto para encontrar seu próximo grupo?</h2>
      <p>
        Abra a página de <Link to="/grupos">grupos do Telegram</Link> e escolha pela categoria que
        você gosta. Novos grupos são aprovados todos os dias, e a ordem é sempre baseada em
        qualidade real — não em quem paga para aparecer.
      </p>
    </>
  );
}

/* ------------------------------- helpers ------------------------------- */

function ChannelCard({ c }: { c: ArticleChannel }) {
  return (
    <Link
      to="/canal/$slug"
      params={{ slug: c.slug }}
      className="group not-prose flex items-start justify-between gap-4 rounded-xl border border-border bg-secondary/40 p-4 transition hover:border-primary/40 hover:bg-secondary"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            {c.type === "group" ? "Grupo" : "Canal"}
          </span>
          <Link
            to="/categoria/$slug"
            params={{ slug: c.categorySlug }}
            className="text-[11px] text-muted-foreground hover:text-foreground hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {c.categoryName}
          </Link>
        </div>
        <h3 className="mt-1.5 truncate font-display text-base font-bold group-hover:text-primary">{c.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> {c.votes_up}</span>
          <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {c.views.toLocaleString("pt-BR")}</span>
        </div>
      </div>
      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary" />
    </Link>
  );
}

function ChannelsByCategory({
  channels,
  categorySlugs,
  limit = 4,
}: {
  channels: ArticleChannel[];
  categorySlugs: string[];
  limit?: number;
}) {
  const items = channels
    .filter((c) => categorySlugs.includes(c.categorySlug))
    .slice(0, limit);
  if (items.length === 0) return null;
  return (
    <div className="not-prose my-5 grid gap-3 sm:grid-cols-2">
      {items.map((c) => (
        <ChannelCard key={c.slug} c={c} />
      ))}
    </div>
  );
}

/* ------------------------------ articles ------------------------------ */

function MelhoresCanais2026({ channels }: { channels: ArticleChannel[] }) {
  const top = channels.slice(0, 6);
  return (
    <>
      <p>
        O <strong>Telegram</strong> consolidou-se como uma das principais plataformas de comunidades do Brasil. Em 2026,
        com mais de 1 bilhão de usuários ativos no mundo, encontrar os <strong>melhores canais do Telegram</strong> ficou
        ao mesmo tempo mais fácil e mais difícil — fácil pela quantidade, difícil pela qualidade. Esta lista é montada
        automaticamente a partir dos canais mais bem avaliados pela comunidade do{" "}
        <Link to="/">CanaisTelegram.online</Link>, com base em votos reais e visualizações dos últimos meses.
      </p>

      <h2>Top 6 canais do Telegram em alta agora</h2>
      <p>
        Estes são os canais com maior pontuação no nosso diretório no momento. A ordem muda conforme novos votos chegam —
        a página é atualizada todos os dias.
      </p>
      <div className="not-prose my-5 grid gap-3 sm:grid-cols-2">
        {top.map((c) => (
          <ChannelCard key={c.slug} c={c} />
        ))}
      </div>

      <h2>1. Notícias e atualidades</h2>
      <p>
        Canais de notícias dominam o Telegram brasileiro. Os melhores entregam manchetes em tempo real, sem clickbait,
        com link para a fonte original. Veja os destaques desta categoria:
      </p>
      <ChannelsByCategory channels={channels} categorySlugs={["noticias"]} />

      <h2>2. Ofertas, cupons e promoções</h2>
      <p>
        Se você quer economizar, os <strong>canais de ofertas no Telegram</strong> são imbatíveis: cupons exclusivos,
        alertas de erro de preço e histórico para você confirmar se o desconto é real.
      </p>
      <ChannelsByCategory channels={channels} categorySlugs={["promocoes"]} />

      <h2>3. Futebol e esportes</h2>
      <p>
        Notícias de bastidores, escalações antes dos times oficiais e palpites estatísticos — o universo esportivo no
        Telegram em português é riquíssimo.
      </p>
      <ChannelsByCategory channels={channels} categorySlugs={["esportes"]} />

      <h2>4. Tecnologia, cripto e negócios</h2>
      <p>
        Vagas remotas, novidades de IA, alertas de mercado cripto e dicas de empreendedorismo. Os melhores canais
        técnicos em português:
      </p>
      <ChannelsByCategory
        channels={channels}
        categorySlugs={["tecnologia", "cripto", "negocios"]}
        limit={6}
      />

      <h2>5. Filmes, jogos e cultura pop</h2>
      <p>
        Recomendações de filmes, séries, animes e tudo o que move a comunidade gamer brasileira no Telegram.
      </p>
      <ChannelsByCategory channels={channels} categorySlugs={["filmes", "jogos", "memes"]} limit={6} />

      <h2>6. Estudos, saúde e receitas</h2>
      <p>
        Concurseiros, vestibulandos, quem treina em casa e quem ama cozinhar têm canais de altíssima qualidade no
        Telegram brasileiro:
      </p>
      <ChannelsByCategory
        channels={channels}
        categorySlugs={["educacao", "saude", "receitas"]}
        limit={6}
      />

      <h2>Como entrar nos canais</h2>
      <p>
        Todos os canais cadastrados no <Link to="/">CanaisTelegram</Link> podem ser acessados em um clique: abra a página
        do canal e toque em <em>"Entrar no canal"</em> — você vai direto para o aplicativo do Telegram.
      </p>

      <h2>Conclusão</h2>
      <p>
        A melhor lista de canais do Telegram é aquela que se atualiza constantemente. Explore nossas{" "}
        <Link to="/categorias">categorias</Link> regularmente: novos canais de qualidade são aprovados todos os dias.
      </p>
    </>
  );
}

function ComoCriarCanal({ channels }: { channels: ArticleChannel[] }) {
  return (
    <>
      <p>
        Criar um <strong>canal no Telegram</strong> leva menos de 2 minutos. Mas criar um canal que <em>cresce</em> exige
        planejamento. Este guia mostra o passo a passo técnico e as estratégias que separam canais que estagnam em 50
        membros dos que ultrapassam 100 mil — com exemplos reais de canais brasileiros que estão dando certo agora.
      </p>

      <h2>Passo 1: Criar o canal no aplicativo</h2>
      <ol>
        <li>Abra o Telegram e toque no ícone de lápis (Android) ou em "Nova mensagem" (iOS).</li>
        <li>Selecione <strong>"Novo canal"</strong>.</li>
        <li>Defina nome e descrição — sua descrição aparece no Google, então capriche.</li>
        <li>Adicione uma foto de perfil quadrada (mínimo 512x512px).</li>
        <li>Escolha entre <strong>canal público</strong> (com link curto e busca) ou <strong>privado</strong> (apenas convite).</li>
      </ol>

      <h2>Passo 2: Escolher o link público (@usuario)</h2>
      <p>
        O link público é seu maior ativo de SEO. Use uma palavra-chave clara e curta. Por exemplo, prefira
        <code>@noticiasbrasilbr</code> a <code>@canal_jose_2026_oficial</code>. Você pode mudar depois, mas perde
        autoridade acumulada.
      </p>

      <h2>Passo 3: Estudar canais que já funcionam no seu nicho</h2>
      <p>
        Antes de postar, abra de 5 a 10 canais grandes do seu segmento e analise: frequência de posts, formato (texto,
        imagem, vídeo), tom de voz e como eles fazem chamadas para ação. Alguns exemplos por categoria:
      </p>
      <ChannelsByCategory
        channels={channels}
        categorySlugs={["noticias", "promocoes", "tecnologia", "esportes", "memes", "educacao"]}
        limit={6}
      />

      <h2>Passo 4: Configurar administradores e permissões</h2>
      <p>
        Adicione no mínimo 1 administrador de confiança. Configure permissões granulares: quem pode postar, quem pode
        editar mensagens e quem vê a lista de membros. Isso evita dores de cabeça quando o canal crescer.
      </p>

      <h2>Passo 5: Primeiras 10 publicações</h2>
      <p>
        Publique conteúdo de valor antes de divulgar. Quando um novo membro entra, a primeira coisa que ele faz é rolar
        para cima. Se encontrar um canal vazio, sai imediatamente. Tenha pelo menos 10 posts antes de qualquer ação de
        marketing.
      </p>

      <h2>Passo 6: Divulgação inicial (de graça)</h2>
      <ul>
        <li>
          Cadastre o canal em diretórios — começando pelo{" "}
          <Link to="/enviar">CanaisTelegram</Link>, gratuito e indexado pelo Google.
        </li>
        <li>Compartilhe nas suas redes sociais com um print do conteúdo.</li>
        <li>Faça parcerias de divulgação cruzada com canais do mesmo nicho e tamanho similar.</li>
        <li>Crie conteúdo exclusivo do canal — algo que não exista no seu Instagram ou YouTube.</li>
      </ul>

      <h2>Passo 7: Manter consistência</h2>
      <p>
        Canais que postam em horários regulares têm 4x mais retenção. Defina uma frequência sustentável — melhor 3 posts
        por semana consistentes do que 20 numa semana e nada nas próximas três.
      </p>

      <h2>Erros comuns que matam canais novos</h2>
      <ul>
        <li><strong>Comprar membros falsos</strong> — derrubam seu engajamento e o Telegram baniu vários canais por isso em 2025.</li>
        <li><strong>Spam em grupos alheios</strong> — banimento na hora e queima de reputação.</li>
        <li><strong>Mudar de nicho toda hora</strong> — confunde os membros e gera saídas em massa.</li>
      </ul>

      <h2>Pronto para divulgar?</h2>
      <p>
        Quando seu canal estiver com pelo menos 10 publicações,{" "}
        <Link to="/enviar">cadastre-se no CanaisTelegram</Link> em menos de 1 minuto. Aprovamos novos canais todos os
        dias e cada cadastro vira uma página própria, indexada no Google.
      </p>
    </>
  );
}

function GruposVsCanais({ channels }: { channels: ArticleChannel[] }) {
  const canais = channels.filter((c) => c.type === "channel").slice(0, 4);
  const grupos = channels.filter((c) => c.type === "group").slice(0, 4);
  return (
    <>
      <p>
        Uma das dúvidas mais comuns de quem chega ao Telegram é: <strong>devo criar um grupo ou um canal?</strong> A
        resposta depende inteiramente do objetivo da sua comunidade. Vamos comparar os dois formatos em 2026 — com
        exemplos reais de canais e grupos brasileiros em cada um deles.
      </p>

      <h2>O que é um canal do Telegram</h2>
      <p>
        Um <strong>canal</strong> é uma transmissão unidirecional. Apenas administradores publicam, e os membros
        recebem o conteúdo de forma passiva — como uma newsletter ou um blog. Canais podem ter <strong>membros
        ilimitados</strong>, o que os torna ideais para mídia, marcas e criadores.
      </p>
      {canais.length > 0 && (
        <>
          <p><strong>Exemplos de canais em alta:</strong></p>
          <div className="not-prose my-5 grid gap-3 sm:grid-cols-2">
            {canais.map((c) => <ChannelCard key={c.slug} c={c} />)}
          </div>
        </>
      )}

      <h2>O que é um grupo do Telegram</h2>
      <p>
        Um <strong>grupo</strong> é uma conversa multidirecional. Todos os membros podem mandar mensagens, reagir e
        interagir entre si. Suporta até <strong>200.000 membros</strong> e oferece ferramentas avançadas de moderação,
        bots e tópicos (mini-fóruns dentro do mesmo grupo).
      </p>
      {grupos.length > 0 && (
        <>
          <p><strong>Exemplos de grupos ativos:</strong></p>
          <div className="not-prose my-5 grid gap-3 sm:grid-cols-2">
            {grupos.map((c) => <ChannelCard key={c.slug} c={c} />)}
          </div>
        </>
      )}

      <h2>Comparativo direto</h2>
      <ul>
        <li><strong>Limite de membros:</strong> canal ilimitado / grupo até 200.000.</li>
        <li><strong>Quem pode falar:</strong> canal só admins / grupo todos por padrão.</li>
        <li><strong>Visibilidade dos membros:</strong> canal oculta a lista / grupo expõe (com opção de privacidade).</li>
        <li><strong>Estatísticas:</strong> canais têm analytics nativo após 50 membros / grupos têm métricas mais limitadas.</li>
        <li><strong>SEO:</strong> ambos podem ser públicos e indexados, mas canais têm presença mais forte no Google.</li>
        <li><strong>Moderação:</strong> grupos exigem moderação ativa <Flame className="inline h-3 w-3" /> / canais quase nenhuma.</li>
      </ul>

      <h2>Quando escolher um canal</h2>
      <ul>
        <li>Você é um veículo de notícias, criador de conteúdo ou marca.</li>
        <li>Quer broadcast em massa sem ruído de conversas paralelas.</li>
        <li>Precisa de estatísticas de visualização por publicação.</li>
        <li>Não tem tempo (ou equipe) para moderar interações diárias.</li>
      </ul>

      <h2>Quando escolher um grupo</h2>
      <ul>
        <li>Você quer construir uma comunidade que conversa entre si.</li>
        <li>O conteúdo nasce da interação dos membros (suporte, dúvidas, networking).</li>
        <li>Você consegue moderar (com admins ou bots) o fluxo de mensagens.</li>
        <li>Precisa de tópicos para organizar conversas por tema.</li>
      </ul>

      <h2>A solução híbrida que funciona em 2026</h2>
      <p>
        Muitos criadores brasileiros adotaram o modelo <strong>canal + grupo vinculado</strong>: o canal entrega o
        conteúdo principal, e o grupo (linkado ao canal) abre espaço para discussão. Quem quer só consumir fica no
        canal; quem quer participar entra no grupo. É o melhor dos dois mundos.
      </p>

      <h2>Conclusão</h2>
      <p>
        Não existe formato superior — existe o formato certo para o seu objetivo. Se ainda tem dúvida, comece com um
        canal: ele é mais simples de manter e cresce com menos esforço. Quando a comunidade pedir interação, abra um
        grupo ao lado. Depois,{" "}
        <Link to="/enviar">cadastre seu canal ou grupo no CanaisTelegram</Link> para começar a receber novos membros.
      </p>
    </>
  );
}
