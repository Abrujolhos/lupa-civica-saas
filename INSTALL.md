# ðŸš€ Lupa CÃ­vica Portugal - Guia RÃ¡pido de InstalaÃ§Ã£o & UtilizaÃ§Ã£o

> **Plataforma Open-Source de AnÃ¡lise de Risco na ContrataÃ§Ã£o PÃºblica & Grafo de Redes**

---

## ðŸ“‹ PrÃ©-requisitos
- **Node.js**: v18 ou superior instalado.
- **Navegador Web**: Google Chrome, Microsoft Edge, Brave ou Firefox.
- **(Opcional) Ollama**: Para anÃ¡lise de InteligÃªncia Artificial 100% local e gratuita ([https://ollama.com](https://ollama.com)).

---

## âš¡ Arrancar a AplicaÃ§Ã£o (1-Clique Windows)

1. DÃª duplo clique no ficheiro `start_app.bat` localizado na raiz da pasta `D:\lupa-civica-saas`.
2. A aplicaÃ§Ã£o iniciarÃ¡ o servidor backend (Porta 3001) e o frontend Trycompai UI (Porta 3000).
3. O seu navegador abrirÃ¡ automaticamente em `http://localhost:3000`.

---

## ðŸ› ï¸ Arrancar via Terminal (Manual)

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

## ðŸ’¡ Principais Funcionalidades

### ðŸ“Š 1. Dashboard Executivo & ROI CÃ­vico
- **Volume Auditado (â‚¬)**: Total financiado sob escrutÃ­nio.
- **Tempo Poupado (Horas)**: Calculado com base no padrÃ£o de 2 horas poupadas por auditoria automatizada.
- **ROI MonetÃ¡rio (â‚¬)**: Calculado com a taxa mÃ©dia nacional de **â‚¬20/hora** em Portugal.
- **GrÃ¡ficos Recharts**: DistribuiÃ§Ã£o de risco (Elevado, MÃ©dio, Baixo) e tipos de procedimento.

### ðŸ•¸ï¸ 2. Grafo de Redes de InfluÃªncia (Network Graph Viewer)
- **NÃ³s Visuais**: Organismos PÃºblicos (CÃ¢maras, MinistÃ©rios, Hospitais), Empresas (AdjudicatÃ¡rias) e Contratos.
- **Filtros DinÃ¢micos**: Filtragem por nÃ­vel de risco ou pesquisa por NIF / Nome.
- **DeteÃ§Ã£o de PadrÃµes**: IdentificaÃ§Ã£o imediata de concentraÃ§Ã£o de adjudicaÃ§Ãµes no mesmo fornecedor.

### ðŸ“‹ 3. Lista de Contratos & Inspector JSON Tree
- **Quadro Kanban / Lista**: Organizado por fase de auditoria (Alerte Vermelho, Em AnÃ¡lise, Auditado, Arquivado).
- **Gaveta de Detalhes (Drawer)**: Ficha do contrato, NIFs envolvidos e motivos de alerta.
- **`react-json-tree` Inspector**: InspeÃ§Ã£o interativa da payload JSON oficial para depuraÃ§Ã£o avanÃ§ada.
- **Auditoria com IA (LLM)**: Gerador de parecer tÃ©cnico com 1 clique (suporta Ollama local grÃ¡tis ou Groq/OpenAI/Gemini).

### ðŸ“„ 4. Candidatura a Financiamento (â‚¬75.000)
- **Dossier Institucional**: Proposta completa formatada para submissÃ£o a fundos da FundaÃ§Ã£o Calouste Gulbenkian, Luminate e UniÃ£o Europeia.
- **Escudo Legal Anti-DifamaÃ§Ã£o**: FundamentaÃ§Ã£o jurÃ­dica RGPD Art. 6Âº 1-f (Interesse LegÃ­timo) e modelo estatÃ­stico nÃ£o-acusatÃ³rio.

---

## ðŸ¤– Configurar Modelo de InteligÃªncia Artificial (Ollama / Groq)

1. No canto superior direito da aplicaÃ§Ã£o, clique no botÃ£o **"Ollama"** ou **Settings**.
2. Escolha o seu provedor de preferÃªncia:
   - **Ollama**: Gratuito e 100% offline. Certifique-se de rodar `ollama run llama3` no terminal.
   - **Groq Cloud / OpenAI / Gemini**: Insira a sua API Key no formulÃ¡rio e clique em **Guardar DefiniÃ§Ãµes**.
   - **Motor HeurÃ­stico**: Funciona sem qualquer chave de API ou conexÃ£o Ã  Internet.

---

## ðŸ›¡ï¸ SeguranÃ§a & Anti-Hacking em ProduÃ§Ã£o
- **Zero Data Leakage**: Os dados permanecem alojados localmente no seu computador.
- **SanitizaÃ§Ã£o de Inputs**: ProteÃ§Ã£o contra injeÃ§Ã£o de scripts e requisiÃ§Ãµes maliciosas.
- **AnonimizaÃ§Ã£o RGPD**: Filtragem automÃ¡tica de dados sensÃ­veis de cidadÃ£os sem cargo pÃºblico.

