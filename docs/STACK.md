# Stack

| Componente | Tecnologia | Porquê |
| --- | --- | --- |
| Runtime | Node.js 20+ (ES modules) | `fetch`, `AbortSignal.timeout` e `node:test` nativos, sem dependências extra |
| API | Express 4, multer (upload em memória), cors, dotenv | Simples e conhecido por contribuidores |
| Leitura XLSX | exceljs | Já usado; lê os ficheiros anuais do IMPIC |
| Interface | React 18, Vite 5, Tailwind CSS, Recharts, lucide-react | Interface rápida e local |
| Testes | `node:test` + `node:assert` | Sem configuração |
| CI | GitHub Actions (Node 20 e 22) | Testes e build em cada PR |

## Próxima fase

- SQLite (`node:sqlite` ou better-sqlite3) como fonte de verdade
- Python para os pipelines de ingestão já existentes, orquestrados pelo executor local
- SDK MCP oficial para o servidor MCP
- Tamanho do bundle: separar o grafo e os gráficos em chunks (aviso atual do Vite > 500 kB)
