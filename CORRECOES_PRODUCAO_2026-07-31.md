# Correções de produção — 2026-07-31

Correções cirúrgicas aplicadas sem alterar regras de negócio:

- Modal mobile acompanha `visualViewport` quando o teclado virtual abre, com fallback em `100dvh`.
- Removido `touch-action: none` do body durante diálogos para não bloquear rolagem interna em mobile.
- `DialogBody` é a única área rolável; rodapé deixou de sobrepor campos e permanece fora da rolagem.
- `UserFormModal` passou a ter cadeia flex completa (`form` com `flex-1/min-h-0`) e reposicionamento do campo focado.
- Botões do rodapé empilham em telas pequenas e preservam quebra de texto.
- Métricas das conversas corrigidas para usar `read`, `delivered` e `failed` retornados pelo backend.
- Threads deixam de usar apenas o primeiro destinatário; agora usam o conjunto ordenado de IDs, evitando colisões.
- Removido handler duplicado de `NAVIGATE` em `App.tsx`; `main.tsx` continua como responsável pela navegação enviada pelo Service Worker.
- `render.yaml` passa a exigir `DATABASE_URL` externa (compatível com Supabase) e não cria PostgreSQL próprio do Render.

## Antes de publicar

No Render, confirme que `DATABASE_URL` contém a connection string correta do banco de produção. As demais variáveis secretas já continuam declaradas como `sync: false`.
