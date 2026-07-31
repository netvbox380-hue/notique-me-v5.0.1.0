# Fluxo de indicações

Implementado com isolamento por `tenantId` e `adminId`.

- Usuário comum gera convite único com validade de 7 dias.
- O token bruto nunca é salvo; o banco armazena SHA-256.
- O link compartilhado contém Play Store e rota web para iPhone/cadastro.
- O indicado cria o próprio usuário e senha.
- O usuário criado herda exatamente o tenant e o admin responsáveis pelo convite.
- O admin visualiza quem indicou, quando abriu e quando o acesso foi criado.
- Convites aceitos, revogados ou expirados não podem ser reutilizados.

Migração: `drizzle/migrations/20260730_referral_invites.sql`.
