# Arquitetura

```mermaid
graph TD
    A[Ficheiro XLSX/CSV<br/>dados.gov.pt / base.gov.pt] -->|POST /api/import ou npm run import| B[baseOpenDataImporter]
    D[Dados de demonstração] --> C
    B --> C[contractStore<br/>memória + data/contracts.json]
    C --> E[redFlagAnalyzer<br/>regras configuráveis]
    E --> F[API Express<br/>server/app.js]
    C --> G[graphEngine]
    G --> F
    F --> H[Interface React + Vite]
    F --> I[llmService<br/>Groq / OpenAI / OpenRouter / Ollama / heurístico]
```

## Camadas

| Camada | Ficheiro | Responsabilidade |
| --- | --- | --- |
| Importação | `server/adapters/baseOpenDataImporter.js` | Ler XLSX/CSV, mapear colunas por aliases, normalizar valores, datas e entidades (NIF + nome) |
| Demonstração | `server/adapters/portalBaseAdapter.js` | Conjunto fictício para a app funcionar sem dados |
| Armazenamento | `server/services/contractStore.js` | Contratos em memória, persistência JSON, cache da análise, modo substituir/juntar |
| Análise | `server/services/redFlagAnalyzer.js` | Regras, pesos e níveis; função pura e testável |
| Grafo | `server/services/graphEngine.js` | Nós (entidades, empresas) e ligações (contratos) |
| IA | `server/services/llmService.js` | Chamada ao fornecedor com timeout; fallback heurístico local |
| API | `server/app.js` | Rotas REST, upload (multer em memória), erros |
| Interface | `src/` | Dashboard, grafo, contratos, dossiê, importação, configuração de IA |

## Modelo normalizado de contrato

```json
{
  "id": "10001",
  "objecto": "Consultoria informática",
  "tipoContrato": "Aquisição de serviços",
  "tipoProcedimento": "Ajuste Direto Regime Geral",
  "adjudicante": "Município de Lisboa",
  "nifAdjudicante": "501306099",
  "adjudicatario": "Empresa Exemplo Lda",
  "nifAdjudicatario": "509111222",
  "adjudicatarios": [{ "nif": "509111222", "name": "Empresa Exemplo Lda" }],
  "valorEuro": 19950,
  "dataCelebracao": "2025-02-10",
  "dataPublicacao": "2025-02-12",
  "cpv": "72000000-5",
  "distrito": "Portugal, Lisboa, Lisboa",
  "fundamentacao": "",
  "dataConstituicaoEmpresa": null,
  "source": "contratos2025.xlsx"
}
```

Depois da análise, cada contrato ganha `riskScore` (0–100), `riskLevel` (`ELEVADO` / `MÉDIO` / `BAIXO`) e `flags` (`code`, `severity`, `title`, `desc`).

## Evolução planeada

SQLite como fonte de verdade, ingestão agendada localmente, resolução de entidades por NIF, servidor MCP e contas. Ver [PLANO.md](PLANO.md).
