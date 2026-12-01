# MVP com dados reais — design

Status: implementado (PR #1 e #2, 2026-12-01), aprovado pelo dono ("faz tudo o que achas que é preciso").

## Porquê

O repositório tinha um protótipo que só mostrava dados fictícios, não arrancava num clone limpo e tinha documentação de template. Para ser apresentado como projeto open-source (candidatura ao programa Claude for Open Source), tinha de funcionar de ponta a ponta com dados oficiais e ser honesto sobre o seu estado.

## 1. Importação de dados oficiais

- Fontes: ficheiro de contratos do IMPIC em dados.gov.pt (XLSX/CSV) e exportação CSV da pesquisa de base.gov.pt.
- Mapeamento de colunas por aliases normalizados (sem acentos, espaços, maiúsculas), porque os nomes variam entre fontes e anos.
- Obrigatórias: adjudicante, adjudicatário, preço, tipo de procedimento, data de celebração. Se faltarem, a importação falha com 422 e lista as colunas do ficheiro.
- Entidades no formato "NIF - Nome" ou "Nome (NIF)"; várias entidades separadas por `|` ou `;`.
- Linhas sem entidades ou data são ignoradas e contadas.
- UI: botão "Importar dados". CLI: `npm run import -- ficheiro [--append]`.

## 2. Armazenamento

Memória + `data/contracts.json` (ignorado pelo git), modo substituir ou juntar por id, reposição da demonstração. Cache da análise invalidada a cada alteração. Substituído por SQLite na fase 1.

## 3. Regras

Limiares e pesos em `DEFAULT_RULES_CONFIG`. Regras: `FRACIONAMENTO_LIMITE`, `RECORRENCIA_AJUSTES` (só ajustes diretos), `ACUMULADO_ACIMA_LIMITE` (nova, janela de 3 anos económicos, mesma divisão CPV), `EMP_RECENTE`. Cada alerta mostra valor observado e limiar (ADR-0001).

## 4. Interface

Faixa que distingue dados de demonstração de dados importados; estados de carregamento e erro; dashboard com procedimentos reais; ficha do contrato com alertas e botão "Analisar com IA"; fecha com Escape ou clique fora.

## 5. Fora de âmbito

Contas, MCP, ingestão automática, SQLite, identidade visual Hey.AI.
