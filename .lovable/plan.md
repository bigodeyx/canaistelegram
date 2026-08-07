# Adicionar tag do Google Ads (gtag.js)

Instalar a tag global `AW-18297226684` em todas as páginas do site.

## O que será feito

- Incluir o script do Google Tag (gtag.js) no `head` global do site, para que carregue em qualquer página, tanto no preview quanto no domínio publicado.
- Inicializar o `dataLayer` e executar `gtag('config', 'AW-18297226684')` no carregamento.
- Carregamento assíncrono, sem impacto perceptível na velocidade da página.

## Detalhes técnicos

Em `src/routes/__root.tsx`, no array `scripts` do `head()`:

1. Uma entrada com `src: "https://www.googletagmanager.com/gtag/js?id=AW-18297226684"` e `async: true`.
2. Uma entrada inline com `children` contendo:
   `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'AW-18297226684');`

Nenhum outro arquivo é alterado. O JSON-LD existente permanece intacto.

## Observação

Conversões só serão registradas depois que a tag for verificada no painel do Google Ads (pode levar algumas horas após a publicação do site).
