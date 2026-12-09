# Utilização

## 1. Carregar dados

### Dados reais em tempo real (recomendado)

Clique em **Dados reais (Portal BASE)**. A app recolhe do Portal BASE (base.gov.pt) os ajustes diretos publicados nos últimos 7 dias e depois pede o detalhe (NIF, CPV, regime legal, fundamentação) dos contratos com indícios. A faixa no topo mostra o progresso e, no fim, a fonte, o período e a hora da recolha.

- Demora alguns minutos: o portal responde em vários segundos por página, e a app limita os pedidos em paralelo para não o sobrecarregar.
- A recolha fica guardada. Se o portal estiver lento ou em baixo, a app continua a mostrar a última recolha real e indica o motivo da falha.
- Ao abrir um contrato sem detalhe, a app pede-o ao portal nesse momento. **Ver no Portal BASE** abre o registo original.
- Pela API: `POST /api/sync/base` com `{ "days": 7, "maxContracts": 1000, "maxDetails": 120 }`; estado em `GET /api/sync/status`.
- Recomendação para uma demonstração: fazer a recolha antes e usar o botão ao vivo só para atualizar.

### Ficheiros de dados abertos

Ao abrir a app pela primeira vez vê **dados de demonstração** (entidades fictícias), assinalados por uma faixa amarela no topo.

Para analisar contratos reais, clique em **Importar dados** e escolha o ficheiro de contratos descarregado de dados.gov.pt ou exportado de base.gov.pt. A faixa passa a verde e mostra quantos contratos foram importados. **Repor demonstração** volta aos dados fictícios e apaga a importação.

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

## 6. Atalhos

- `Ctrl + K`: pesquisa rápida e navegação.

## Como ler um alerta

Um alerta indica que o contrato corresponde a um padrão objetivo. Não indica ilegalidade. Antes de tirar conclusões, consulte o registo original em base.gov.pt, o caderno de encargos e a fundamentação do procedimento.
