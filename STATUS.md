# Estado do projeto

Fonte de verdade do estado real. Prevalece sobre roadmaps antigos. Última atualização: 2026-12-09.

## O que funciona (com evidência)

| Funcionalidade | Evidência |
| --- | --- |
| Dados reais oficiais (IMPIC, dados.gov.pt): snapshot semanal de ~208 mil ajustes diretos 2025–2026, carregado no arranque e pelo botão "Atualizar dados oficiais" | GitHub Actions `dados-semanais` (execução de 2026-12-10: 226 842 + 248 420 linhas lidas); `test/liveSync.test.js`; verificado no browser (local e preview Vercel: 208 382 contratos, atualização em 18 s) |
| Demonstração pública com resumo pré-calculado: arranque < 1 s, totais de todos os contratos, lista e grafo dos 3000 de maior risco | `test/liveSync.test.js`; simulação local da função da Vercel (241 ms) |
| Interface em português e inglês (PT/EN), incluindo alertas, análise IA, dossiê e página Sobre/About | `test/liveSync.test.js` (alertas e análise em inglês); verificado no browser (2026-12-10) |
| Recolha em tempo real do Portal BASE (experimental, só API) (ajustes diretos dos últimos N dias + detalhe dos contratos com indícios), persistida | `test/liveSync.test.js` (9 testes, formato real das respostas recolhido a 2026-12-09); pedidos reais ao portal verificados no browser a 2026-12-09 |
| Limites do ajuste direto do CCP revisto (DL 177/2026) por regime/data | `test/liveSync.test.js` |
| Servidor arranca num clone limpo (`npm ci && npm run dev`) | Verificado em 2026-12-01; antes falhava por falta de `axios` |
| Importação de ficheiros XLSX/CSV (dados.gov.pt e exportação base.gov.pt) pela UI e pela CLI | `test/baseOpenDataImporter.test.js`, `test/api.test.js`; importação pela UI verificada em Chrome headless |
| 4 regras de red flags com limiares configuráveis | `test/redFlagAnalyzer.test.js` (11 testes) |
| API REST: contratos (ordenados por risco, filtros, limite), analytics, grafo, importação, reposição, IA | `test/api.test.js` |
| Interface: dashboard, grafo, contratos (kanban/tabela), dossiê, Ctrl+K, aviso de dados de demonstração | Verificado em Chrome headless, sem erros de página |
| Fluxo MVP completo: importar CSV → ver contratos ordenados por risco → abrir ficha com alertas → Analisar com IA → grafo | Verificado em Chrome headless a partir de um clone limpo do `main` (2026-12-01) |
| Análise com IA (Groq/OpenAI/OpenRouter/Ollama) e fallback heurístico sem chave | Fallback testado em `test/api.test.js`; chamada real a fornecedor não testada |
| CI (GitHub Actions, Node 20 e 22: testes + build) | `.github/workflows/ci.yml` |

| Servidor MCP (stdio): `search_contracts`, `get_entity_profile`, `get_kpis`, `list_rules` | `test/mcp.test.js`; arranque e `initialize` verificados |
| Configuração de IA gravada localmente + botão "Testar ligação" com motivo real | `test/platform.test.js`; verificado na UI |
| Limite de pedidos por minuto (429 com motivo e Retry-After) | `test/platform.test.js` |
| KPIs de utilização (importações, contratos importados, análises IA) | `test/platform.test.js`; bloco no dashboard |
| Reportar problema/sugestão (templates de issues + link na UI) | `.github/ISSUE_TEMPLATE/` |
| Página de apresentação `/sobre.html` | Verificada em Chrome headless |

Total: 51 testes, todos a passar.

## Conformidade com a checklist de produto Hey.AI

Detalhe em [docs/AUDIT-2026-12-01.md](docs/AUDIT-2026-12-01.md).

| Requisito | Estado |
| --- | --- |
| Documentação completa | ✅ |
| Testes, CI, branch + PR | ✅ |
| API REST usada pela própria UI | ✅ |
| Dashboard de KPIs | ✅ incluindo KPIs de uso |
| MCP | ✅ stdio local; MCP por HTTP com chaves: fase 4 |
| Chaves de API por conta | ❌ fase 4 |
| Contas, organizações, convites | ❌ fase 4 (reutilizar do HeyLead) |
| Configuração de IA persistida + botão "Testar" | ✅ |
| Suporte na app | ⚠️ link para issues com templates; quadro interno na fase 4 |
| Landing page | ✅ `/sobre.html` |
| Identidade visual Hey.AI na interface | ❌ por decidir |
| Limites por minuto | ✅ por IP; por conta na fase 4 |
| Filas e retries | ❌ fases 1 e 4 |
| Demonstração pública (Vercel) | ✅ https://lupa-civica-saas.vercel.app (verificada 2026-12-01: `/api/health`, dashboard) |

## Limitações conhecidas

- **Dados com atraso de até uma semana**: o IMPIC publica os ficheiros em dados.gov.pt (última versão a 2026-12-06) e o snapshot é refeito às segundas-feiras.
- **Recolha direta do Portal BASE a partir de servidores**: o portal devolveu respostas vazias à Vercel (funciona no browser). Fica disponível só pela API, como experimental.
- **ROI cívico** continua a ser uma estimativa (2 h por contrato), agora sobre 200 mil contratos: valores muito altos, não usar como medição.
- **Portal BASE lento ou instável**: a 2026-12-09 cada pedido demorou 3–8 s e houve períodos de mais de 40 s sem resposta. A recolha tem tempo limite, novas tentativas e guarda o que conseguir; o serviço usado é o da pesquisa pública do portal (não é uma API documentada), por isso pode mudar sem aviso.
- **Histórico dos pares limitado ao período recolhido**: a recorrência e o acumulado só veem os contratos dos dias recolhidos. Para 3 anos completos, importar os ficheiros anuais do IMPIC (dados.gov.pt).
- **Regime legal sem detalhe é estimado pela data de celebração** (antes/depois de 2026-10-01).

- **Mapeamento de colunas não validado contra o ficheiro oficial completo.** Os aliases cobrem os nomes conhecidos das fontes, mas o teste usa amostras construídas. Primeira tarefa: importar um ficheiro anual real e ajustar `COLUMN_ALIASES` se necessário.
- **`EMP_RECENTE` não dispara em dados reais**: os ficheiros do IMPIC não trazem a data de constituição das empresas.
- **Armazenamento em JSON e memória** (`data/contracts.json`). Para ficheiros de vários anos será preciso SQLite (planeado).
- **Sem contas nem chaves de API** (planeado, fase 4). O MCP existe por stdio local.
- **Conteúdo do separador "Dossiê"** (orçamento, entidades financiadoras, marcos) é texto estático de apresentação, não verificado.
- **Métricas de "ROI cívico"** no dashboard são estimativas (2 h poupadas por contrato a 20 €/h), não medições.

## Pendentes do utilizador

- Aprovar o plano da fase 4 ([docs/superpowers/plans/2026-12-01-fase4-contas-plataforma.md](docs/superpowers/plans/2026-12-01-fase4-contas-plataforma.md)).
- Decidir se a interface passa a usar a identidade visual Hey.AI.
- Aprovar o plano da fase 1 ([docs/superpowers/plans/2026-12-01-fase1-sqlite-ingestao.md](docs/superpowers/plans/2026-12-01-fase1-sqlite-ingestao.md)).

- Importar um ficheiro real de dados.gov.pt e confirmar o mapeamento de colunas.

## Próximas prioridades

Ver [docs/PLANO.md](docs/PLANO.md) e [docs/TODO.md](docs/TODO.md).
