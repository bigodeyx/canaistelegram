# Checklist de liberação — catálogo e SEO

## Antes de integrar

- Conferir o SHA de main e revisar a sequência dos PRs 1–6; não habilitar auto-merge.
- Exigir checks verdes de aplicação, HTTP isolado e PostgreSQL descartável.
- Confirmar que a integração Lovable acompanha main; combinar janela e autorização
  expressa antes de integrar. Não confundir sincronização com publicação.
- Registrar a versão atualmente publicada e o procedimento de restauração. Não
  alterar domínio, secrets, webhook, conversão, permissões ou banco de produção.
- Operador autorizado: verificar estado das migrations 0002/0003/0004 no banco
  correto e flag boost_requires_approval. Ver docs/boost-approval-rollout.md.
  Não presumir que a aprovação de impulsionamento esteja ativa.

## Liberação (somente após autorização específica)

- Backup verificável e avaliação das alterações aditivas 0003 e 0004. Confirmar
  que o mecanismo de migrations do Lovable realmente as executou; não rodar SQL
  histórico indiscriminadamente nem alterar registros de pedidos.
- Integrar a sequência revisada e conferir diff final, sincronização e preview.
  Preview compartilha banco real: somente leituras, não simular votos ou pagamentos
  gravando nele. As duas otimizações têm fallback para schema anterior.
- Publicar somente com aprovação. Confirmar HTML SSR, canonical, robots, 404,
  quantidade de URLs válidas no sitemap, ausência de dados privados no HTML
  público e presença dos links do catálogo. Verificar logs e monitorar 5xx.
- Medir tamanho de HTML, LCP, CLS, INP e TTFB com a mesma configuração e amostra.
  Acompanhar visitantes reais por 3–7 dias e Core Web Vitals no Search Console.
- Ativação da moderação paga é separada: não alterar flag nem fluxo financeiro
  sem autorização, confirmação de versão e estado real.

## Rollback

- Se houver falha de disponibilidade, restaurar a versão publicada anterior
  pelo histórico e coordenar um revert de Git, sem apagar migrations, datas
  de conteúdo ou registros de pagamento. As migrations 0003/0004 são aditivas.
- Se houver falha financeira/moderação, preservar pedidos e parar o fluxo
  afetado; nunca desativar automaticamente a aprovação como rollback.
