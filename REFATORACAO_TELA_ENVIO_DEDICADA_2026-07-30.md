# Refatoração da tela de envio dedicada — 30/07/2026

- O compositor deixou de ser exibido em modal.
- O botão **Enviar mensagem** abre uma tela dedicada, sem conteúdo ao fundo.
- O mesmo formulário atende envio imediato e agendamento.
- Destinatários específicos e grupos são exibidos na própria tela.
- Modelos são escolhidos na própria tela.
- Anexos permanecem com o limite original de 20 arquivos e a lógica existente de upload.
- Agendamento expande data, hora e recorrência sem navegar para outra página.
- A lógica de backend, push, banco, upload e planos não foi alterada.
- A rota antiga `/admin-messages` continua redirecionando para `/notifications`.
