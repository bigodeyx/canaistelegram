# Validação automática (GitHub Actions)

A rotina `.github/workflows/validate.yml` roda em pull requests, inclusive
rascunhos, e pode ser executada manualmente quando estiver na branch padrão.
Não possui publicação automática, credenciais de produção ou permissões de
escrita no repositório. Cada job tem limite de 15 minutos; uma nova revisão
cancela a execução anterior do mesmo PR, evitando consumo desnecessário.

- Aplicação: instalação via bun.lock congelado, testes Node 24, typecheck e build.
- Banco: cluster PostgreSQL local e descartável, com migrations e fixtures de
  teste; qualquer migration que falhar interrompe o job. O shim de Storage
  existe apenas para carregar o schema, não testa a API real de Storage.
- Arquivos .env e .dev.vars são removidos apenas da cópia do runner; os
  valores da aplicação apontam para localhost, e não há secrets de produção.
- HTTP: Vite SSR local com API fixture somente de leitura em loopback (1050
  registros aprovados fictícios e dois não aprovados), sem acesso ao banco
  real. Inclui status, canonical, noindex, conteúdo SSR, projeções, imagens,
  sitemap além de 1000 registros, falhas e compatibilidade sem migrations novas.
  Este fixture não testa PostgREST real, RLS, hidratação no navegador ou latência.
  CLS, TTFB, LCP e comportamento real do pagamento exigem validação separada.

Nenhuma alteração é autorizada a entrar em main apenas por passar os checks:
a revisão e a autorização do proprietário continuam obrigatórias. Os testes
locais de Postgres não alteram Lovable Cloud. O uso de runners conta na
franquia/plano de GitHub Actions do repositório, não nos créditos de IA do Lovable.
