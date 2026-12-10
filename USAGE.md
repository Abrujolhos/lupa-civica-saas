# Utilização

## 1. Carregar dados

### Dados reais oficiais (por defeito)

A app arranca com os **dados abertos oficiais de contratação pública** (IMPIC / Portal BASE, publicados em dados.gov.pt): todos os ajustes diretos do ano atual e do anterior (cerca de 200 mil contratos). A faixa verde no topo indica a fonte, o período e quando os dados foram processados.

- **Ver no Portal BASE**, na ficha de cada contrato, abre o registo original.
- Os dados são atualizados **todas as semanas** (segunda-feira, 05:17 UTC) pelo GitHub Actions (`.github/workflows/dados-semanais.yml`): descarrega os ficheiros oficiais, normaliza-os e publica um snapshot no ramo `dados`.
- Na demonstração pública (Vercel) a app usa um resumo pré-calculado no mesmo processo semanal: os indicadores contam todos os contratos e a lista mostra os 3000 de maior risco. Localmente carrega todos.
- **Atualizar dados oficiais** carrega a versão mais recente desse snapshot (cerca de 30 MB; 10–20 s), com o progresso na faixa.
- Para correr a atualização completa à mão: GitHub → Actions → "Dados semanais" → Run workflow; ou localmente `npm run snapshot` (descarrega cerca de 190 MB do dados.gov.pt).
- No computador, a última versão fica em `data/snapshot.json.gz` e é usada no arranque seguinte (funciona sem internet).

### Recolha direta do Portal BASE (experimental, só pela API)

`POST /api/sync/base` recolhe do Portal BASE (base.gov.pt) os ajustes diretos publicados nos últimos 7 dias e depois pede o detalhe (NIF, CPV, regime legal, fundamentação) dos contratos com indícios. A faixa no topo mostra o progresso e, no fim, a fonte, o período e a hora da recolha.

- Demora alguns minutos: o portal responde em vários segundos por página, e a app limita os pedidos em paralelo para não o sobrecarregar.
- A recolha fica guardada. Se o portal estiver lento ou em baixo, a app continua a mostrar a última recolha real e indica o motivo da falha.
- Ao abrir um contrato desta recolha ainda sem detalhe, a app pede-o ao portal nesse momento.
- Corpo opcional: `{ "days": 7, "maxContracts": 1000, "maxDetails": 120 }`; estado em `GET /api/sync/status`.
- Limitação: a 2026-12-09 o portal devolveu respostas vazias a pedidos feitos a partir da Vercel (no browser funciona).

### Ficheiros de dados abertos

**Repor demonstração** mostra os dados fictícios (faixa amarela). Para analisar outro ficheiro, clique em **Importar dados** e escolha o ficheiro de contratos descarregado de dados.gov.pt ou exportado de base.gov.pt. A faixa passa a verde e mostra quantos contratos foram importados. **Repor demonstração** volta aos dados fictícios e apaga a importação.

## 2. Dashboard

- Volume total, volume em alerta e percentagem de contratos com risco elevado.
- Distribuição por nível de risco (elevado ≥ 70, médio 40–69, baixo < 40).
- Distribuição por tipo de procedimento.
- Estimativa de horas de análise poupadas (valor indicativo).

## 3. Contratos

- Vista em colunas por nível de risco ou em tabela, ordenada do maior para o menor risco.
- Pesquisa por entidade, empresa, NIF ou objeto; filtro por nível.
- Ao abrir um contrato, vê cada alerta com o critério, o valor observado e o limiar.
- **Análise com IA**: gera um parecer com hipóteses de verificação e perguntas para um pedido de acesso a documentos administrativos. Sem chave configurada, usa o motor heurístico local.

## 4. Grafo de redes

Liga cada entidade adjudicante às empresas a quem adjudicou. Com muitos dados, mostra os 300 contratos de maior risco.

## 5. Configurar a IA

Clique no botão **API** no topo e escolha o fornecedor (Groq, OpenAI, OpenRouter ou Ollama local), o modelo e a chave.

## 6. Idioma

Botão **PT | EN** no topo. A escolha fica gravada no browser. Para abrir diretamente em inglês: `https://lupa-civica-saas.vercel.app/?lang=en`. Os dados dos contratos (objeto, CPV, nomes) ficam no original, em português.

## 7. Atalhos

- `Ctrl + K`: pesquisa rápida e navegação.

## Como ler um alerta

Um alerta indica que o contrato corresponde a um padrão objetivo. Não indica ilegalidade. Antes de tirar conclusões, consulte o registo original em base.gov.pt, o caderno de encargos e a fundamentação do procedimento.
