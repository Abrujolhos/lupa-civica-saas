# API

Base: `http://localhost:3001`. Todas as respostas são JSON. Sem autenticação por agora (só uso local; chaves de API planeadas).

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Estado e origem dos dados (`demo` / `imported`, contagem, data) |
| GET | `/api/contracts` | Contratos analisados, ordenados por risco. Query: `limit` (defeito 500, máx 5000), `risk` (`ELEVADO`/`MÉDIO`/`BAIXO`), `q` (texto ou NIF) |
| GET | `/api/analytics` | Totais, volumes, contagem por nível, por procedimento (`procedureBreakdown`) e por alerta (`flagBreakdown`) |
| GET | `/api/graph` | Nós e ligações dos contratos de maior risco. Query: `limit` (defeito 300) |
| POST | `/api/import` | Multipart, campo `file` (XLSX/CSV). Query: `mode=replace` (defeito) ou `append` |
| POST | `/api/data/reset` | Apaga a importação e repõe a demonstração |
| GET / POST | `/api/ai/config` | Ler / alterar fornecedor, modelo, endpoint e chave de IA (a chave nunca é devolvida) |
| POST | `/api/ai/analyze-contract` | Corpo: `{ contract, customPrompt? }`. Devolve `{ analysis }` em Markdown |
| GET | `/api/dossier` | Texto estático do separador Dossiê |

## Exemplos

```bash
curl "http://localhost:3001/api/contracts?risk=ELEVADO&limit=20"
curl -F "file=@contratos2025.xlsx" "http://localhost:3001/api/import?mode=append"
```

## Erros

| Código | Quando |
| --- | --- |
| 400 | Pedido sem ficheiro, ficheiro ilegível, contrato em falta |
| 404 | Rota `/api/...` inexistente |
| 413 | Ficheiro acima de `MAX_UPLOAD_MB` |
| 422 | Colunas obrigatórias não reconhecidas (lista em `unrecognizedColumns`) ou nenhum contrato válido |

## MCP

Planeado (fase 4): ferramentas `search_contracts`, `get_entity_profile`, `list_flags`, `find_opportunities`, `find_funding_calls`, sobre a mesma camada de serviço da API.
