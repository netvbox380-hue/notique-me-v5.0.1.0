# Correção da lógica de usuários — v5.0.13

Aplicada sobre a v5.0.12 usando como referência a cadeia estável do projeto pré-Bubblewrap.

## Corrigido

- Owner usa exclusivamente `superadmin.*` para criar/editar/remover/resetar admins/revendas.
- Reseller usa exclusivamente `reseller.*` para criar/editar/remover/resetar admins.
- Admin de tenant usa exclusivamente `tenant.*` para usuários comuns.
- Payload de criação de usuário normaliza `email` vazio para `undefined` e `groupId` 0 para `undefined`.
- Payloads de criação/edição são montados por papel, sem enviar campos incompatíveis entre endpoints.
- `setUserGroups` voltou a enviar `userId`, conforme schema do backend.
- Grupos atuais do usuário são sincronizados ao abrir o modal.
- Exclusão de admin/revenda envia ID escalar, conforme schemas de `superadmin.deleteAdmin` e `reseller.deleteAdmin`.
- Invalidação de cache respeita o papel atual: owner, reseller ou admin de tenant.
- Comunicado persistente aparece apenas ao editar usuário comum do tenant, igual ao fluxo estável anterior.
- Owner pode atualizar e-mail de admin/revenda; schema/backend atualizado para persistir o campo.
- Mantidas as correções de modal/teclado, `visualViewport`, responsividade e identidade visual existentes na v5.0.12.

## Validação realizada

- Validação estrutural dos payloads contra os schemas dos routers.
- Validação sintática dos arquivos TS/TSX alterados com TypeScript 5.8.3.
- O build completo não pôde ser executado neste ambiente porque as dependências do projeto não estão instaladas localmente.
