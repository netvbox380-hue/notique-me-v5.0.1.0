# Organização do menu de Notificações

Aplicada sobre a versão `notifiqueme-marketing-integrado-envio.zip`.

## Estrutura do menu

- Dashboard
- Usuários
- Grupos
- Notificações
  - Modelos
  - Enviar Agora
  - Agendamentos (conforme o plano)
  - Histórico (conforme o plano)
  - Conversas
- Logs
- Plano & Cobrança
- Segurança
- Área do Dono (somente Owner)

## Compatibilidade

As rotas existentes foram preservadas:

- `/marketing`
- `/notifications`
- `/schedule`
- `/history`
- `/admin-messages`

A mudança é de organização e navegação. Nenhuma API, tabela ou fluxo de envio foi removido. O submenu abre automaticamente quando o usuário está em uma das páginas do módulo e fecha o menu móvel após a navegação.
