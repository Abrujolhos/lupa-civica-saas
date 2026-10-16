# 🚀 Lupa Cívica Portugal - Guia Rápido de Instalação & Utilização

> **Plataforma Open-Source de Análise de Risco na Contratação Pública & Grafo de Redes**

---

## 📋 Pré-requisitos
- **Node.js**: v18 ou superior instalado.
- **Navegador Web**: Google Chrome, Microsoft Edge, Brave ou Firefox.
- **(Opcional) Ollama**: Para análise de Inteligência Artificial 100% local e gratuita ([https://ollama.com](https://ollama.com)).

---

## ⚡ Arrancar a Aplicação (1-Clique Windows)

1. Dê duplo clique no ficheiro `start_app.bat` localizado na raiz da pasta `D:\lupa-civica-saas`.
2. A aplicação iniciará o servidor backend (Porta 3001) e o frontend Trycompai UI (Porta 3000).
3. O seu navegador abrirá automaticamente em `http://localhost:3000`.

---

## 🛠️ Arrancar via Terminal (Manual)

### 1. Iniciar o Backend
```bash
cd D:\lupa-civica-saas
node server/index.js
```

### 2. Iniciar o Frontend em Segunda Janela
```bash
cd D:\lupa-civica-saas
npm run dev
```

---

## 💡 Principais Funcionalidades

### 📊 1. Dashboard Executivo & ROI Cívico
- **Volume Auditado (€)**: Total financiado sob escrutínio.
- **Tempo Poupado (Horas)**: Calculado com base no padrão de 2 horas poupadas por auditoria automatizada.
- **ROI Monetário (€)**: Calculado com a taxa média nacional de **€20/hora** em Portugal.
- **Gráficos Recharts**: Distribuição de risco (Elevado, Médio, Baixo) e tipos de procedimento.

### 🕸️ 2. Grafo de Redes de Influência (Network Graph Viewer)
- **Nós Visuais**: Organismos Públicos (Câmaras, Ministérios, Hospitais), Empresas (Adjudicatárias) e Contratos.
- **Filtros Dinâmicos**: Filtragem por nível de risco ou pesquisa por NIF / Nome.
- **Deteção de Padrões**: Identificação imediata de concentração de adjudicações no mesmo fornecedor.

### 📋 3. Lista de Contratos & Inspector JSON Tree
- **Quadro Kanban / Lista**: Organizado por fase de auditoria (Alerte Vermelho, Em Análise, Auditado, Arquivado).
- **Gaveta de Detalhes (Drawer)**: Ficha do contrato, NIFs envolvidos e motivos de alerta.
- **`react-json-tree` Inspector**: Inspeção interativa da payload JSON oficial para depuração avançada.
- **Auditoria com IA (LLM)**: Gerador de parecer técnico com 1 clique (suporta Ollama local grátis ou Groq/OpenAI/Gemini).

### 📄 4. Candidatura a Financiamento (€75.000)
- **Dossier Institucional**: Proposta completa formatada para submissão a fundos da Fundação Calouste Gulbenkian, Luminate e União Europeia.
- **Escudo Legal Anti-Difamação**: Fundamentação jurídica RGPD Art. 6º 1-f (Interesse Legítimo) e modelo estatístico não-acusatório.

---

## 🤖 Configurar Modelo de Inteligência Artificial (Ollama / Groq)

1. No canto superior direito da aplicação, clique no botão **"Ollama"** ou **Settings**.
2. Escolha o seu provedor de preferência:
   - **Ollama**: Gratuito e 100% offline. Certifique-se de rodar `ollama run llama3` no terminal.
   - **Groq Cloud / OpenAI / Gemini**: Insira a sua API Key no formulário e clique em **Guardar Definições**.
   - **Motor Heurístico**: Funciona sem qualquer chave de API ou conexão à Internet.

---

## 🛡️ Segurança & Anti-Hacking em Produção
- **Zero Data Leakage**: Os dados permanecem alojados localmente no seu computador.
- **Sanitização de Inputs**: Proteção contra injeção de scripts e requisições maliciosas.
- **Anonimização RGPD**: Filtragem automática de dados sensíveis de cidadãos sem cargo público.
