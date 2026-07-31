# Reações configuráveis por segmento

Implementação adicionada ao fluxo de notificações.

## Estrutura

- Nova tabela `feedback_presets` para padrões globais e personalizados por empresa/segmento.
- Novas colunas em `notifications`:
  - `feedbackSegment`
  - `feedbackOptions`
- `deliveries.feedback` passou a aceitar chaves personalizadas em texto.
- Cada envio salva um snapshot das opções. Alterar um preset depois não muda notificações antigas.

## Fluxo

1. O administrador escolhe um modelo da Biblioteca.
2. O segmento do modelo acompanha a mensagem, mesmo depois de editar título ou conteúdo.
3. O backend procura primeiro os presets personalizados da empresa.
4. Sem personalização, usa os presets globais ou os padrões internos do projeto.
5. O usuário vê somente as reações daquele segmento.
6. O backend valida se a resposta enviada existe no snapshot da notificação.

## Configuração

Na Biblioteca de Modelos existe o cartão **Reações por segmento**.

- Admin configura a própria empresa.
- Owner escolhe um administrador/empresa e configura.
- Máximo de 8 opções por segmento.
- Cada opção possui emoji, rótulo e chave interna.

## Banco

Migração: `drizzle/migrations/20260729_feedback_presets.sql`.

O `ensureSchema` também cria e atualiza a estrutura automaticamente em bancos existentes.
