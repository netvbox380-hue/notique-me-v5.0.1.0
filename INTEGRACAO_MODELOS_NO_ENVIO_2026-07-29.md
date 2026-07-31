# Integração da Central de Marketing com o envio

## Implementado

- Botão **Escolher modelo** dentro da janela **Enviar mensagem**.
- Carregamento dos modelos permitidos ao usuário pela rota existente `marketing.list`.
- Busca por título, conteúdo, categoria e segmento.
- Filtro por biblioteca: Global, Empresa e Meus modelos.
- Prévia do texto antes da seleção.
- Preenchimento automático do título e da mensagem.
- Confirmação antes de substituir um rascunho já preenchido.
- Identificação visual do modelo aplicado.
- Edição livre depois da aplicação do modelo.
- Limpeza do estado do modelo depois do envio.

## Arquivo alterado

- `client/src/pages/Notifications.tsx`

## Fluxo

Notificações → Enviar mensagem → Escolher modelo → pesquisar/filtrar → selecionar → revisar → enviar.

## Observação de validação

A instalação de dependências no ambiente de geração foi impedida pelo espelho interno do npm, que retornou 404 para pacotes públicos. Por isso, execute no computador local:

```powershell
npm install
npm run check
npm test
npm run build
```
