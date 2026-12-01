# Instruções para agentes (e pessoas novas no projeto)

## Comandos

```bash
npm install        # dependências
npm run dev        # API :3001 + Vite :3000
npm test           # testes (node:test, sem dependências extra)
npm run build      # compila a interface para dist/
npm run import -- ficheiro.xlsx   # importa dados para data/contracts.json
```

## Onde está cada coisa

- `server/app.js`: todas as rotas da API (`createApp({ store })`, testável sem abrir porta fixa)
- `server/index.js`: arranque do servidor
- `server/services/redFlagAnalyzer.js`: regras e limiares (`DEFAULT_RULES_CONFIG`)
- `server/services/contractStore.js`: armazenamento (memória + JSON) e cache da análise
- `server/services/graphEngine.js`: nós e ligações do grafo
- `server/services/llmService.js`: fornecedores de IA e fallback heurístico
- `server/adapters/baseOpenDataImporter.js`: importação XLSX/CSV, aliases de colunas
- `server/adapters/portalBaseAdapter.js`: dados de demonstração fictícios
- `server/content/dossier.js`: texto estático do separador Dossiê
- `src/App.jsx`: carregamento de dados, importação, navegação; `src/components/*`: separadores
- `test/`: testes e fixtures

## Convenções

- Código e mensagens de interface em português de Portugal; README e plano em inglês.
- ES modules, Node 20+, sem TypeScript por agora.
- Cada regra nova: limiar em `DEFAULT_RULES_CONFIG`, descrição com valor observado e limiar, testes positivos e negativos, linha na tabela do README e em `docs/FEATURES.md`.
- Cada alteração relevante atualiza testes, docs afetados, `docs/CHANGELOG.md` e `STATUS.md` se mudar o estado.

## Não fazer

- Não escrever alertas que afirmem ilegalidade ou culpa ([ADR-0001](docs/decisions/ADR-0001-indicadores-nao-acusacoes.md)).
- Não usar nomes de entidades reais nos dados de demonstração.
- Não guardar segredos no repositório nem em `data/`.
- Não fazer commit de `data/`, `dist/` ou `.env`.
