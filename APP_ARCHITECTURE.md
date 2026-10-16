# 📐 Arquitetura do Sistema - Lupa Cívica Portugal

## 🏗️ Visão Geral da Arquitetura

O **Lupa Cívica** foi desenhado segundo os padrões de produção de aplicações SaaS de interesse público, com separação clara de responsabilidades, execução local de elevada performance e adaptabilidade internacional.

```mermaid
graph TD
    A[Portal BASE / Diário da República] -->|Extração / Ingestão| B(Adapter Modular Portugal)
    B --> C[Motor de Análise de Red Flags]
    C --> D[Motor de Grafos Network Engine]
    D --> E[Express REST API - Server Node.js]
    E --> F[React + Vite Trycompai UI Dashboard]
    E --> G[LLM Service - Ollama / Groq / Fallback]
```

---

## 💻 Módulos & Componentes

### 1. Ingestion Adapters (`server/adapters/portalBaseAdapter.js`)
- Estandardização de esquemas de dados de contratos públicos.
- Atualmente adaptado ao Portal BASE (Portugal), com campos universais:
  - `id`, `adjudicante`, `nifAdjudicante`, `adjudicatario`, `nifAdjudicatario`, `valorEuro`, `tipoProcedimento`, `dataCelebracao`.
- **Adaptabilidade Internacional**: Basta adicionar um novo adaptador (ex: `tedEUAdapter.js`, `contratarColombiaAdapter.js`) mantendo a mesma interface de contrato.

### 2. Statistical Red Flag Analyzer (`server/services/redFlagAnalyzer.js`)
- Algoritmo de risco estatístico imparcial (Pontuação de 0 a 100).
- Critérios objetivos:
  - **Ajuste Direto de Elevado Valor**: Ajuste direto próximo do limite legal de €20.000.
  - **Concentração de Adjudicações**: Fornecedor com múltiplos contratos do mesmo organismo num curto período.
  - **Empresa Recém-Criada**: Adjudicações a empresas com menos de 60 dias de atividade.
  - **Fracionamento de Despesa**: Múltiplos contratos de valor acumulado que excedem o limiar legal.

### 3. Graph Engine (`server/services/graphEngine.js`)
- Transforma tabelas relacionais em estrutura de **Nós (Nodes)** e **Conexões (Links)**.
- Permite renderização visual de grafos bipartite/tripartite em redes de fornecedores e organismos públicos.

### 4. Multi-Provider LLM AI Service (`server/services/llmService.js`)
- Suporta múltiplos motores de Inteligência Artificial:
  - **Ollama**: Execução local sem envio de dados para a cloud.
  - **Groq / OpenAI / Gemini**: Integração com APIs externas de elevada velocidade.
  - **Motor Heurístico Local**: Fallback instantâneo offline caso não haja servidor LLM configurado.

### 5. Advanced UI/UX Design System (`src/App.jsx` & Componentes)
- Padrões visuais Trycompai UI (Tailwind CSS, Glassmorphism, Dark Mode Slate/Emerald).
- Componentes chave:
  - `DashboardTab.jsx`: Recharts, ROI financeiro (€20/h) e métricas de tempo poupado.
  - `GraphViewTab.jsx`: Visualizador de grafos interativo.
  - `ContractsTab.jsx`: Quadro Kanban, Ficha de Contrato e `react-json-tree` Inspector.
  - `DossierTab.jsx`: Dossier de candidatura a subsídios (€75.000).
  - `CommandMenu.jsx`: Modal de pesquisa rápida (Ctrl+K).

---

## 🔒 Segurança, Anti-Hacking & RGPD

1. **Escudo Anti-Difamação**: Classificação baseada estritamente em *Indicador de Risco Estatístico*, evitando acusações ad hominem ou difamatórias.
2. **Tratamento de Dados Cívicos**: Em conformidade com o Artigo 6.º, n.º 1, alínea f) do RGPD (Interesse Legítimo na Transparência Cívica).
3. **Isolamento Local**: Sem armazenamento externo de credenciais nem envio de telemetria não autorizada.
