# Centro de Analytics — 30/07/2026

## Objetivo
Consolidar dados já operantes no sistema administrativo sem duplicar registros nem romper o isolamento multiempresa.

## Fonte dos indicadores
- `notifications`: campanhas criadas pelo administrador autenticado.
- `deliveries`: entrega, falha, leitura (`isRead`/`readAt`) e reação (`feedback`/`feedbackAt`).
- `referral_invites`: convites, aberturas e conversões do mesmo tenant e administrador.
- `users`: identificação dos usuários que leram e reagiram.

## Isolamento
Para administradores, todas as campanhas exigem simultaneamente:
- `notifications.tenantId = ctx.user.tenantId`
- `notifications.createdBy = ctx.user.id`

As indicações exigem:
- `referral_invites.tenantId = ctx.user.tenantId`
- `referral_invites.adminId = ctx.user.id`

O Owner visualiza apenas notificações criadas por sua própria conta. Dados de outros emissores não são agregados.

## Tela
Rota administrativa: `/analytics`

Indicadores:
- campanhas;
- envios e entregas;
- falhas;
- lidas e não lidas;
- taxa de leitura;
- reações e taxa de reação;
- funil de engajamento;
- campanhas com mais leituras;
- reações dinâmicas por chave/label;
- usuários mais engajados;
- leituras recentes;
- convites, aberturas e conversões.

## Observação técnica
“Entregue” significa entrega registrada pelo sistema (`deliveredAt`) ou status não-falho (`sent`, `delivered`, `read`). Aceitação pelo serviço de push não prova visualização pelo sistema operacional. A leitura é confirmada somente quando `markAsRead` grava `isRead=true` e `readAt`.
