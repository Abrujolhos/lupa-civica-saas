# Changelog

## [Unreleased] — 2026-12-09

### Added
- Resumo pré-calculado no snapshot semanal (`summary.json.gz`: indicadores dos ~208 mil contratos + 3000 de maior risco já analisados). A demonstração pública arranca em menos de 1 s em vez de ~20 s. Workflow `manter-ativo` (pedido a cada 10 min durante o dia).
- **Interface em português e inglês**: botão PT | EN no topo (escolha guardada no browser; também `?lang=en` no endereço). Alertas com `titleEn`/`descEn`, análise com IA e heurística em inglês (`lang` em `POST /api/ai/analyze-contract`), dossiê em inglês (`GET /api/dossier?lang=en`), página `/about.html`.
- **Dados reais oficiais por defeito**: snapshot semanal dos ficheiros do IMPIC em dados.gov.pt (ajustes diretos do ano atual e anterior, ~208 mil contratos), construído pelo GitHub Actions (`scripts/build-snapshot.js`, `.github/workflows/dados-semanais.yml`) e publicado no ramo `dados`. A app carrega-o no arranque (Vercel e local) e com o botão **Atualizar dados oficiais** (`POST /api/sync/oficial`). Cópia local em `data/snapshot.json.gz`.
- Importador: formato real dos ficheiros do IMPIC (entidades `nifEntContrato=…|descEntContrato=…`, datas em série do Excel, CPV `cpvID=…`, regime, concorrentes, PME, região NUTS).
- Recolha em tempo real do Portal BASE (`server/adapters/baseLiveClient.js`, `server/services/liveSync.js`): ajustes diretos publicados nos últimos N dias e detalhe (NIF, CPV, regime, fundamentação, concorrentes) dos contratos com indícios.
- API: `POST /api/sync/base` (segundo plano; `?wait=1` espera), `GET /api/sync/status`, `GET /api/contracts/:id` (pede o detalhe ao portal quando falta). Ferramenta MCP `sync_portal_base`.
- Interface: botão **Dados reais (Portal BASE)**, progresso da recolha, faixa com fonte, período e hora, ficha do contrato com ligação **Ver no Portal BASE**.

### Changed
- Regra `ACUMULADO_ACIMA_LIMITE` calculada com listas ordenadas e somas acumuladas (208 mil contratos: 13 s → 5 s).
- O botão principal passou a ser **Atualizar dados oficiais**; a recolha direta do Portal BASE fica só na API (o portal devolve respostas vazias a pedidos feitos a partir de servidores).
- Limites do ajuste direto segundo o regime: CCP revisto pelo DL 177/2026 (75.000 € bens/serviços/outros, 150.000 € empreitadas) a partir de 2026-10-01; regras antigas para procedimentos anteriores (o regime indicado pelo portal prevalece sobre a data).
- Recorrência e acumulado agrupam por par adjudicante/adjudicatário normalizado (`pairKey`) nos dados do portal.

## 2026-12-01

### Added
- Demonstração pública em https://lupa-civica-saas.vercel.app.
- Servidor MCP (stdio): `search_contracts`, `get_entity_profile`, `get_kpis`, `list_rules`.
- Configuração de IA gravada em `data/settings.json` e botão "Testar ligação" com o motivo real da falha.
- Limite de pedidos por IP e por minuto.
- KPIs de utilização no dashboard e em `/api/analytics`.
- Templates de issues e link "Reportar problema" na interface.
- Página de apresentação `/sobre.html`.
- Modo demonstração e configuração para a Vercel (`vercel.json`, `api/index.js`).
- Plano da fase 4 (contas e plataforma).
- Auditoria de conformidade (`docs/AUDIT-2026-12-01.md`), spec do MVP e plano da fase 1 em `docs/superpowers/`, tabela de conformidade no STATUS, marca "by Hey.AI" no README.
- Botão **Analisar com IA** na ficha do contrato, com o parecer formatado (antes só existia na API).
- Importador de dados abertos do Portal BASE / IMPIC (XLSX e CSV) pela interface (`POST /api/import`) e pela CLI (`npm run import`), com mapeamento tolerante de colunas e relatório de colunas em falta.
- Persistência local dos contratos importados (`data/contracts.json`) e reposição da demonstração.
- Regra `ACUMULADO_ACIMA_LIMITE` (acumulado de ajustes diretos do mesmo par em 3 anos económicos).
- Limiares e pesos configuráveis (`DEFAULT_RULES_CONFIG`); limite de 30.000 € para empreitadas.
- Filtros, ordenação por risco e limite em `/api/contracts`; `procedureBreakdown` e `flagBreakdown` em `/api/analytics`; `/api/health`.
- 28 testes automáticos e CI no GitHub Actions.
- Documentação completa: README, STATUS, INSTALL, USAGE, AGENTS, docs/*, ADR-0001, roadmap.

### Fixed
- A ficha do contrato passa a fechar com Escape ou clique fora.
- O servidor não arrancava num clone limpo (`axios` não estava nas dependências); substituído por `fetch` nativo com timeout.
- A interface não passava dados aos separadores e o dashboard falhava ao abrir.
- O menu Ctrl+K não navegava (prop com nome errado) e não recebia contratos.
- URLs da API fixos em `localhost:3001`; agora relativos (funcionam em dev e produção).
- A análise de IA lia campos inexistentes (`objectoContrato`, `redFlags`).
- A regra de recorrência contava contratos que não eram ajustes diretos.
- `start_app.bat` arrancava o servidor duas vezes.
- Documentos com codificação corrompida ou só com texto de template.

### Changed
- Dados de demonstração passam a usar apenas entidades fictícias.
- Gráfico de procedimentos calculado a partir dos dados reais.
