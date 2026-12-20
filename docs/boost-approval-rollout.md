# Ativação da aprovação de impulsionamentos

A migration `0002_boost_requires_admin_approval.sql` introduziu as regras novas, mas
inicializa `app_settings.boost_requires_approval` como JSON booleano `false` para
compatibilidade com o aplicativo anterior. A presença da migration no Git não
comprova sua execução nem a ativação em produção.

## Antes de liberar

- Em ambiente descartável, aplicar migrations e executar os testes do projeto em
  `db-tests`. Testar pagamentos repetidos, divergência de valor, dois pagamentos
  concorrentes e concorrência de pagamento com aprovação/recusa.
- Validar, com pedidos simulados, moderação, reembolso, destaque editorial, prazo
  de destaque e comportamento de pagamentos para grupos já aprovados.
- Conferir que a versão nova está em execução, que as funções e triggers estão
  instaladas e que o webhook consulta o provedor. Não enviar cobranças reais.
- Obter autorização específica para a ativação no banco real. Preview e produção
  compartilham o banco; não usar preview como banco descartável.

## Verificação por um operador autorizado

No ambiente correto, verificar apenas a configuração:

```sql
SELECT public.boost_requires_approval();
```

O resultado exigido para a nova regra é `true`. Se estiver `false`, coordenar
a ativação com a publicação da versão compatível e uma janela que evite
processar pedidos no fluxo antigo. A mudança só deve ser feita mediante
aprovação, após backup e validação do estado real. Não alterar a migration
histórica para fingir que a configuração já está ativa.

Após ativar, confirmar com dados de teste isolados que pagar não publica um
grupo pendente, que somente a aprovação inicia o destaque e que grupos
pendentes/recusados não aparecem nas listagens ou sitemap. Conferir os pedidos
existentes sem reenviar pagamentos nem duplicar créditos.

Em caso de falha, preservar os registros de pedidos e interromper o fluxo
afetado antes de decidir o rollback. Não desativar automaticamente a aprovação:
isso poderia reintroduzir a publicação de grupos não revisados.

## Privacidade do catálogo

A lista explícita de colunas reduz os dados carregados pelo aplicativo.
Não limita por si só as consultas diretas à API: auditar separadamente os
grants e policies da tabela channels com papéis anônimo, dono e admin, antes
de propor alterações de autorização em outra migration.
