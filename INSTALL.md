# Instalação

## Requisitos

- Node.js 20 ou superior
- (Opcional) [Ollama](https://ollama.com) para análise com IA totalmente local

## Desenvolvimento local

```bash
git clone https://github.com/Abrujolhos/lupa-civica-saas.git
cd lupa-civica-saas
npm install
npm run dev
```

- Interface: http://localhost:3000 (Vite, com proxy de `/api` para a porta 3001)
- API: http://localhost:3001/api/health

No Windows, `start_app.bat` instala as dependências se faltarem, arranca tudo e abre o browser.

## Variáveis de ambiente (opcionais)

Copie `.env.example` para `.env`. Todas têm valores por defeito:

| Variável | Defeito | Para quê |
| --- | --- | --- |
| `PORT` | `3001` | Porta do servidor |
| `DATA_FILE` | `./data/contracts.json` | Onde ficam os contratos importados |
| `MAX_UPLOAD_MB` | `200` | Tamanho máximo do ficheiro importado |
| `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_ENDPOINT` | Groq sem chave | Valores iniciais da IA; também se configuram na UI |

## Importar dados reais

1. Em [dados.gov.pt](https://dados.gov.pt), abra o conjunto *"Contratos Públicos - Portal Base - IMPIC - Contratos"* e descarregue o ficheiro do ano pretendido (XLSX ou CSV). Em alternativa, exporte uma pesquisa de contratos em base.gov.pt (CSV).
2. Na interface, clique em **Importar dados**, ou no terminal:

```bash
npm run import -- caminho/para/ficheiro.xlsx            # substitui os dados
npm run import -- caminho/para/outro.xlsx --append      # junta aos existentes
```

Se o ficheiro tiver colunas com nomes desconhecidos, a importação diz quais faltam. Acrescente o nome em `COLUMN_ALIASES` (`server/adapters/baseOpenDataImporter.js`).

## Produção (uma só máquina)

```bash
npm ci
npm run build
npm start          # serve API e interface compilada na porta PORT
```

Ver [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Servidor MCP

Para consultar os dados a partir de um assistente de IA (Claude Desktop, Claude Code ou outro cliente MCP), acrescente à configuração do cliente:

```json
{
  "mcpServers": {
    "lupa-civica": { "command": "node", "args": ["/caminho/para/lupa-civica-saas/server/mcp/stdio.js"] }
  }
}
```

Ou `npm run mcp` para arrancar à mão. Usa os mesmos dados da app (`data/contracts.json`, ou a demonstração).

## Testes

```bash
npm test
```
