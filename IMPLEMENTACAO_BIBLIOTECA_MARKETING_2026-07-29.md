# Biblioteca de Marketing pronta

Implementado em 29/07/2026.

## Conteúdo
- 144 modelos globais profissionais.
- 12 segmentos: genérico, streaming, oficina, barbearia, salão, clínica, odontologia, estética, academia, restaurante, loja e escola.
- 12 modelos por segmento.
- Categorias como cobrança, promoção, agendamento, relacionamento, suporte, informativo e pós-venda.

## Instalação
1. Entre como Owner.
2. Abra **Central de Marketing**.
3. No card **Biblioteca global pronta**, clique em **Instalar modelos**.
4. A instalação é idempotente: modelos já existentes não são duplicados.

## Arquivos principais
- `server/data/defaultMarketingTemplates.ts`
- `server/routers/marketing.ts`
- `client/src/pages/MarketingCenter.tsx`

Também foram incluídos busca por texto e filtro por segmento na Central de Marketing.
