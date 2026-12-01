# Estado do projeto

Fonte de verdade do estado real. Prevalece sobre roadmaps antigos. Última atualização: 2026-12-01.

## O que funciona (com evidência)

| Funcionalidade | Evidência |
| --- | --- |
| Servidor arranca num clone limpo (`npm ci && npm run dev`) | Verificado em 2026-12-01; antes falhava por falta de `axios` |
| Importação de ficheiros XLSX/CSV (dados.gov.pt e exportação base.gov.pt) pela UI e pela CLI | `test/baseOpenDataImporter.test.js`, `test/api.test.js`; importação pela UI verificada em Chrome headless |
| 4 regras de red flags com limiares configuráveis | `test/redFlagAnalyzer.test.js` (11 testes) |
| API REST: contratos (ordenados por risco, filtros, limite), analytics, grafo, importação, reposição, IA | `test/api.test.js` |
| Interface: dashboard, grafo, contratos (kanban/tabela), dossiê, Ctrl+K, aviso de dados de demonstração | Verificado em Chrome headless, sem erros de página |
| Fluxo MVP completo: importar CSV → ver contratos ordenados por risco → abrir ficha com alertas → Analisar com IA → grafo | Verificado em Chrome headless a partir de um clone limpo do `main` (2026-12-01) |
| Análise com IA (Groq/OpenAI/OpenRouter/Ollama) e fallback heurístico sem chave | Fallback testado em `test/api.test.js`; chamada real a fornecedor não testada |
| CI (GitHub Actions, Node 20 e 22: testes + build) | `.github/workflows/ci.yml` |

Total: 28 testes, todos a passar.

## Limitações conhecidas

- **Mapeamento de colunas não validado contra o ficheiro oficial completo.** Os aliases cobrem os nomes conhecidos das fontes, mas o teste usa amostras construídas. Primeira tarefa: importar um ficheiro anual real e ajustar `COLUMN_ALIASES` se necessário.
- **`EMP_RECENTE` não dispara em dados reais**: os ficheiros do IMPIC não trazem a data de constituição das empresas.
- **Armazenamento em JSON e memória** (`data/contracts.json`). Para ficheiros de vários anos será preciso SQLite (planeado).
- **Sem contas, sem chaves de API, sem MCP** (planeado, fase 4).
- **Configuração de IA em memória**: perde-se ao reiniciar o servidor; a chave não é persistida.
- **Conteúdo do separador "Dossiê"** (orçamento, entidades financiadoras, marcos) é texto estático de apresentação, não verificado.
- **Métricas de "ROI cívico"** no dashboard são estimativas (2 h poupadas por contrato a 20 €/h), não medições.

## Pendentes do utilizador

- Importar um ficheiro real de dados.gov.pt e confirmar o mapeamento de colunas.

## Próximas prioridades

Ver [docs/PLANO.md](docs/PLANO.md) e [docs/TODO.md](docs/TODO.md).
