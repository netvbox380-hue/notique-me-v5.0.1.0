# Refatoração do fluxo único — 30/07/2026

## Correções aplicadas

- Removida a duplicação visual entre **Conversas** e **Notificações / Enviar Agora** no menu.
- A rota canônica da área passou a ser `/notifications`, exibida como **Conversas**.
- A rota antiga `/admin-messages` foi preservada apenas como redirecionamento para `/notifications`, evitando quebrar links antigos.
- Removido o submenu expansível de notificações, que exigia dois cliques e causava sobreposição com fontes ampliadas.
- **Modelos**, **Agendamentos**, **Histórico** e **Analytics** agora são entradas diretas do menu.
- O compositor de mensagem passou a ter um único fluxo:
  - destinatário;
  - Agora ou Agendar;
  - modelo;
  - título;
  - mensagem;
  - anexos;
  - envio/agendamento.
- Ao escolher **Agendar**, data, hora e recorrência aparecem no mesmo modal. O conteúdo não é perdido e não há troca de tela.
- O envio imediato continua usando `notifications.send`.
- O agendamento continua usando `schedules.create`.
- O limite existente de 20 anexos foi preservado.
- A estrutura base do menu mantém altura automática, quebra de texto e ícones sem compressão para fontes ampliadas.

## Compatibilidade

- Backend, banco, push, upload, autenticação e regras de planos não foram alterados.
- Links antigos de `/admin-messages` continuam funcionando via redirecionamento.

## Verificação

Os arquivos modificados foram analisados pelo parser do TypeScript sem erros de sintaxe. A verificação integral depende da instalação das dependências do projeto.
