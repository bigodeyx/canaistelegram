# Pagamento Pix da WiinPay

- [x] Corrigir as rotas da API para payment/create e payment/list conforme a documentação.
- [x] Cadastrar a chave válida da WiinPay e confirmar que o Pix é gerado.
- [x] Reconhecer o pagamento confirmado no formato payment/list (status aninhado em data.payment).
- [x] Testar o fluxo na prévia: QR Code e copia e cola aparecem e o Pix é criado de verdade.
- [ ] Publicar e confirmar uma venda real puxada pelo botão da página de obrigado.

# Melhorias de conteúdo para busca

- [x] Pesquisar demanda no Brasil e conferir páginas existentes.
- [x] Fortalecer cinco páginas temáticas existentes, evitando duplicação.
- [x] Garantir que as listas temáticas exibam somente resultados relacionados.
- [x] Verificar páginas, links, pesquisa e metadados com dados reais.

# Consistência do domínio público

- [x] Conferir o domínio principal configurado e os redirecionamentos públicos.
- [x] Alinhar endereços preferidos das páginas, dados estruturados, sitemap e robots ao domínio principal.
- [x] Testar os endereços renderizados; Lucas pediu em 23/10 restaurar os endereços sem www.

# Revisão SEO de 23/10/2026

- [x] Conferir ícone publicado: PNG válido, acessível e declarado no endereço principal.
- [x] Alinhar sitemap, robots e endereços SEO ao endereço preferido sem www, conforme pedido de Lucas.
- [x] Verificar oito páginas e 397 URLs do sitemap; teste de domínio passou e site compilou sem erros. Correções precisam de publicação para chegar ao site público.

# Endereço sem www solicitado por Lucas

- [x] Restaurar https://telegruposbrasil.com nas páginas, sitemap, robots e teste de domínio.
- [x] Conferir seis páginas, robots e os endereços do sitemap na pré-visualização; teste de domínio passou.

# Endereço preferido reafirmado em 13/11/2026

- [x] Restaurar o endereço sem www em páginas, sitemap, robots e retorno de pagamentos.
- [x] Definir telegruposbrasil.com como Principal; confirmado em 13/11: domínio principal sem www e ambos os endereços terminam nele com resposta 200.

# Identidade consistente na página inicial

- [x] Substituir CanaisTelegram por GruposTelegram no rodapé, copyright e identificação compartilhada do site.

# Fortalecer inicial e diretório de grupos

- [x] Remover números estimados e promessas sem comprovação da inicial.
- [x] Melhorar /grupos com busca, categorias, ordenação e informações honestas, sem novas páginas.
- [x] Conferir dados reais, busca, ordenação, telas pequenas e nove testes; abertura de uma comunidade levou ao login na prévia, sem confirmação do convite final.

# Página de obrigado e conversão do Google Ads

- [x] Criar telegruposbrasil.com/obrigado com conversão do Google Ads disparada ao clicar no botão do produto.
- [x] Permitir editar título, mensagem, texto e link do botão no painel do administrador.
- [x] Conferir na prévia: link https://t.me/ruadaputaria salvo, botão visível e conversão contada apenas no clique.
- [ ] Publicar para a página e a contagem de vendas valerem no site público.

# Rankings do diretório com canais (17/11/2026)

- [x] Incluir canais aprovados que não são +18 em Mais votados, Mais recentes e Mais acessados; grupos +18 seguem fora das listas públicas.
- [x] Testar a regra de seleção, conferir a ordem real das três listas na prévia e confirmar que nenhum card +18 aparece nelas.

# Troca do serviço de pagamentos (18/11/2026)

- [x] Trocar o host para api-v2.wiinpay.com.br e reconhecer PAID como paid, mantendo o contrato atual conforme orientação de Lucas.
- [x] Corrigir criação e consulta para /payment/create e /payment/list no host v2, conforme documentação e confirmação do suporte; cinco testes passaram.
- [x] Esclarecer que o pagamento usa WiinPay; o nome antigo identifica apenas a configuração preservada da chave.
- [x] Conferir as duas imagens enviadas: confirmam /payment/create com api_key e valor em reais, e /payment/list/{paymentId} com Bearer; manter o host v2 solicitado pelo suporte.
- [ ] Validar geração real do Pix, exibição do QR e consulta do pagamento: WiinPay responde 422 “Chave API inválida” com a credencial atual; precisa da chave válida da WiinPay.

# Preço do impulsionamento (22/11/2026)

- [x] Trocar o valor de R$ 29,90 para R$ 9,90 no pagamento e em todas as telas que mostram o preço.
- [x] Rodar os sete testes do pagamento com o valor novo; todos passaram.
- [ ] Publicar para o preço novo valer em telegruposbrasil.com.

# Impulsionamento com aprovação obrigatória (aprovado por Lucas em 20/12/2026)

- [x] Confirmar em banco de teste que o dono alterava destaque, votos, visitas e endereço de grupo pendente.
- [x] Aplicar as regras no banco: campos protegidos, crédito de dias na aprovação, reembolsos, auditoria, fila de revisão.
- [x] Atualizar servidor e telas (Enviar, Perfil, Admin) e os testes.
- [x] Validar no banco de teste e como visitante e conta comum; relatório entregue.
- [ ] Conferir as telas do admin no navegador (Lucas recusou o usuário de teste em 20/12; depende de uma conta admin).
- [ ] Na publicação: ligar a regra "pagamento exige aprovação" no banco (hoje desligada para o site publicado seguir igual).

# P4 (não iniciado, aguardando aprovação)

- [ ] Prioridade: lastmod do sitemap não deve mudar com votos, visitas e alterações operacionais.
