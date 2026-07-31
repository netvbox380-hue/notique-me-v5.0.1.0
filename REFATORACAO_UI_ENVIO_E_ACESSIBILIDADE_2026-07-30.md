# Refatoração da interface de envio e acessibilidade

Aplicado em 30/07/2026.

## Alterações

- Sidebar preparada para aumento de fonte e zoom, sem alturas fixas nos botões.
- Textos do menu agora quebram linha e os ícones não encolhem.
- Nome da marca, e-mail e telefone de suporte deixam de depender de truncamento rígido.
- Conversas removido do submenu de Notificações e mantido como item independente.
- Tela "Nova mensagem" compactada.
- Seletores diretos: Todos, Específico/Grupo, Agora e Agendar.
- Removidas perguntas e explicações longas da composição.
- Caixa de mensagem cresce conforme o conteúdo até uma altura máxima, depois usa rolagem interna.
- Upload compacto por clipe, com card para Imagem, Vídeo e PDF.
- Limite da nova composição reduzido para 3 anexos.
- Anexos exibidos em faixa horizontal compacta e removíveis.
- Botões e espaçamentos revisados para maior consistência visual.

## Verificações

- Os quatro arquivos TSX alterados foram analisados pelo transpileModule do TypeScript sem erros sintáticos.
- O check completo não pôde ser concluído neste ambiente porque o pacote enviado não contém todas as dependências e o registry não disponibilizou netlify-cli 21.5.0.

## Correção de preservação da regra de anexos
- Restaurado o limite original de 20 anexos na tela de envio.
- A refatoração visual não altera mais a quantidade já estabelecida pelo projeto.
- Mantida a cadeia de upload e envio existente; apenas a apresentação compacta foi preservada.
