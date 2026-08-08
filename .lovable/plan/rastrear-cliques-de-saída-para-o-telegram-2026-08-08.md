# Rastrear cliques de saída para o Telegram

Registrar cada clique no botão “Entrar no grupo/canal” como evento e preparar o envio correto ao Google Ads.

## Implementação

- Criar um pequeno utilitário de analytics no navegador para acessar `gtag` com segurança, sem erro quando a tag estiver bloqueada ou ainda carregando.
- No botão principal da página `/canal/$slug`, disparar o evento `telegram_click` antes de abrir o Telegram.
- Incluir no evento informações úteis para relatório: slug do canal, tipo (`group` ou `channel`), categoria e URL de destino.
- Preservar a abertura imediata em nova aba; o rastreamento não bloqueará nem atrasará o visitante.
- Usar o ID global já instalado: `AW-18297226684`.

## Configuração necessária no Google Ads

Os códigos informados — `AW-18297226684`, `GT-TXXKSG45` e novamente `AW-18297226684` — identificam a tag e o destino, mas **não são o rótulo de uma ação de conversão**. Para contabilizar o clique em uma coluna de conversões específica, o Google Ads precisa gerar um código no formato:

```text
AW-18297226684/RÓTULO_DA_CONVERSÃO
```

Após criar no Google Ads uma ação de conversão de site para “Clique no Telegram”, o rótulo gerado será colocado no parâmetro `send_to`. Sem esse sufixo, o site pode emitir o evento de clique, mas o Google Ads não consegue atribuí-lo à ação de conversão correta.

## Arquivos

- Novo utilitário de analytics em `src/lib/analytics.ts`.
- Atualização de `src/routes/canal.$slug.tsx` para disparar o evento no link externo.
- A tag global existente em `src/routes/__root.tsx` será mantida.

## Validação

- Confirmar que clicar em “Entrar” continua abrindo o Telegram.
- Confirmar no navegador que `telegram_click` entra no `dataLayer` uma vez por clique.
- Quando o rótulo for configurado, validar a ação pelo Tag Assistant/diagnóstico do Google Ads; o painel pode levar algumas horas para apresentar os primeiros registros.
