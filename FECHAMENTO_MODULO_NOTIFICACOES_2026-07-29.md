# Fechamento do módulo de Notificações — 29/07/2026

## Ajustes aplicados

- Painel administrativo de reações agora é dinâmico e usa `notifications.feedbackOptions`.
- Contadores não dependem mais apenas das chaves fixas `liked`, `renew`, etc.
- Lista de clientes que responderam exibe emoji e texto do snapshot da notificação.
- Agendamentos passaram a salvar snapshot de `feedbackSegment` e `feedbackOptions`.
- Agendamentos passaram a aceitar `attachmentFileKeys` (imagem, vídeo, PDF e documentos permitidos pelo upload).
- Executor de agendamentos copia o snapshot de reações para a notificação criada.
- Executor de agendamentos relaciona os anexos à notificação executada sem alterar agendamentos antigos.
- Tela de Agendamentos passou a usar modelos da Central de Marketing.
- Ao aplicar um modelo no agendamento, título, conteúdo e segmento das reações são preenchidos.
- Tela de Agendamentos passou a usar o mesmo `FileUploader` do envio imediato.
- Migração e `ensureSchema` foram ampliados para as novas colunas de `schedules`.

## Novas colunas em schedules

- `attachmentFileKeys` JSON
- `feedbackSegment` varchar(80)
- `feedbackOptions` JSON

## Fluxo final

Modelo/segmento da empresa → snapshot no agendamento → execução → notificação → deliveries → feedback do usuário → contadores e identificação no painel administrativo.

## Banco de dados

Executar a migração `drizzle/migrations/20260729_feedback_presets.sql` no Supabase antes do deploy é a opção recomendada. O `ensureSchema.ts` também contém criação defensiva das colunas.

## Validação local recomendada

```powershell
npm install
npm run check
npm test
npm run build
```

No ambiente de geração, o npm interno não forneceu `netlify-cli@21.5.0`, impedindo a instalação completa das dependências. Por isso, a validação integral deve ser executada localmente antes do deploy.
