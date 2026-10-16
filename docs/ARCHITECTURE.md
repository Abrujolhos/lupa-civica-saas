# ðŸ“ Arquitetura do Sistema - Lupa CÃ­vica Portugal

## ðŸ—ï¸ VisÃ£o Geral da Arquitetura

O **Lupa CÃ­vica** foi desenhado segundo os padrÃµes de produÃ§Ã£o de aplicaÃ§Ãµes SaaS de interesse pÃºblico, com separaÃ§Ã£o clara de responsabilidades, execuÃ§Ã£o local de elevada performance e adaptabilidade internacional.

```mermaid
graph TD
    A[Portal BASE / DiÃ¡rio da RepÃºblica] -->|ExtraÃ§Ã£o / IngestÃ£o| B(Adapter Modular Portugal)
    B --> C[Motor de AnÃ¡lise de Red Flags]
    C --> D[Motor de Grafos Network Engine]
    D --> E[Express REST API - Server Node.js]
    E --> F[React + Vite Trycompai UI Dashboard]
    E --> G[LLM Service - Ollama / Groq / Fallback]
```

---

## ðŸ’» MÃ³dulos & Componentes

### 1. Ingestion Adapters (`server/adapters/portalBaseAdapter.js`)
- EstandardizaÃ§Ã£o de esquemas de dados de contratos pÃºblicos.
- Atualmente adaptado ao Portal BASE (Portugal), com campos universais:
  - `id`, `adjudicante`, `nifAdjudicante`, `adjudicatario`, `nifAdjudicatario`, `valorEuro`, `tipoProcedimento`, `dataCelebracao`.
- **Adaptabilidade Internacional**: Basta adicionar um novo adaptador (ex: `tedEUAdapter.js`, `contratarColombiaAdapter.js`) mantendo a mesma interface de contrato.

### 2. Statistical Red Flag Analyzer (`server/services/redFlagAnalyzer.js`)
- Algoritmo de risco estatÃ­stico imparcial (PontuaÃ§Ã£o de 0 a 100).
- CritÃ©rios objetivos:
  - **Ajuste Direto de Elevado Valor**: Ajuste direto prÃ³ximo do limite legal de â‚¬20.000.
  - **ConcentraÃ§Ã£o de AdjudicaÃ§Ãµes**: Fornecedor com mÃºltiplos contratos do mesmo organismo num curto perÃ­odo.
  - **Empresa RecÃ©m-Criada**: AdjudicaÃ§Ãµes a empresas com menos de 60 dias de atividade.
  - **Fracionamento de Despesa**: MÃºltiplos contratos de valor acumulado que excedem o limiar legal.

### 3. Graph Engine (`server/services/graphEngine.js`)
- Transforma tabelas relacionais em estrutura de **NÃ³s (Nodes)** e **ConexÃµes (Links)**.
- Permite renderizaÃ§Ã£o visual de grafos bipartite/tripartite em redes de fornecedores e organismos pÃºblicos.

### 4. Multi-Provider LLM AI Service (`server/services/llmService.js`)
- Suporta mÃºltiplos motores de InteligÃªncia Artificial:
  - **Ollama**: ExecuÃ§Ã£o local sem envio de dados para a cloud.
  - **Groq / OpenAI / Gemini**: IntegraÃ§Ã£o com APIs externas de elevada velocidade.
  - **Motor HeurÃ­stico Local**: Fallback instantÃ¢neo offline caso nÃ£o haja servidor LLM configurado.

### 5. Advanced UI/UX Design System (`src/App.jsx` & Componentes)
- PadrÃµes visuais Trycompai UI (Tailwind CSS, Glassmorphism, Dark Mode Slate/Emerald).
- Componentes chave:
  - `DashboardTab.jsx`: Recharts, ROI financeiro (â‚¬20/h) e mÃ©tricas de tempo poupado.
  - `GraphViewTab.jsx`: Visualizador de grafos interativo.
  - `ContractsTab.jsx`: Quadro Kanban, Ficha de Contrato e `react-json-tree` Inspector.
  - `DossierTab.jsx`: Dossier de candidatura a subsÃ­dios (â‚¬75.000).
  - `CommandMenu.jsx`: Modal de pesquisa rÃ¡pida (Ctrl+K).

---

## ðŸ”’ SeguranÃ§a, Anti-Hacking & RGPD

1. **Escudo Anti-DifamaÃ§Ã£o**: ClassificaÃ§Ã£o baseada estritamente em *Indicador de Risco EstatÃ­stico*, evitando acusaÃ§Ãµes ad hominem ou difamatÃ³rias.
2. **Tratamento de Dados CÃ­vicos**: Em conformidade com o Artigo 6.Âº, n.Âº 1, alÃ­nea f) do RGPD (Interesse LegÃ­timo na TransparÃªncia CÃ­vica).
3. **Isolamento Local**: Sem armazenamento externo de credenciais nem envio de telemetria nÃ£o autorizada.

