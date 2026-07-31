# Correção definitiva de textos sobrepostos

Foram corrigidos os componentes-base do menu lateral para suportar zoom, fontes maiores e nomes longos sem invadir o item seguinte.

Alterações principais:
- altura automática em itens principais e subitens;
- remoção de `truncate`, altura fixa e `overflow-hidden` dos subitens;
- quebra de linha e de palavras longas;
- ícones impedidos de encolher;
- cabeçalho móvel com nome e e-mail em múltiplas linhas;
- botão de sair impedido de comprimir os textos.

A correção vale para todos os menus que usam `SidebarMenuButton` e `SidebarMenuSubButton`.
