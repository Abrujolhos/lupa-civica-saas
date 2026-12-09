# Lupa Cívica — by Hey.AI

**Open-source tool for analysing Portuguese public procurement data, with a focus on direct awards (*ajustes diretos*).**

Lupa Cívica loads the official open data published by IMPIC (the agency that runs the Portal BASE) and turns hundreds of thousands of contract records into something a citizen, journalist, researcher or small business can actually read: who contracts with whom, how often, through which procedure, and which contracts show statistical patterns that deserve a closer look.

> **Risk indicators are not accusations.** A flag means a contract matches an objective, documented pattern (for example, a direct award just below the legal limit). It is a starting point for verification with the original documents, never a conclusion. See [ADR-0001](docs/decisions/ADR-0001-indicadores-nao-acusacoes.md).

**Live demo:** https://lupa-civica-saas.vercel.app (fictitious demo data, AI in offline mode) · [About page](https://lupa-civica-saas.vercel.app/sobre.html)

*Versão em português: ver [Resumo em português](#resumo-em-português) no fim.*

---

## Why

Portugal publishes every public contract on [base.gov.pt](https://www.base.gov.pt) and as open data on [dados.gov.pt](https://dados.gov.pt). The data is public but hard to use: large spreadsheets, inconsistent columns, no cross-referencing, and no way to see patterns across years or between the same buyer and supplier.

Two groups lose out the most:

- **Citizens and local journalists**, who lack the tools and time that well-funded newsrooms or audit bodies have.
- **Micro and small businesses**, who rarely see the opportunities and funding calls that larger companies (with dedicated consultants) win routinely.

Lupa Cívica aims to give both groups free, self-hostable tools.

## Current status (December 2026)

This is an **early-stage project**. What works today, with tests:

| Area | Status |
| --- | --- |
| Import of official open data (XLSX/CSV from dados.gov.pt and CSV exports from base.gov.pt) | ✅ Working, tolerant column mapping, reports unrecognised columns |
| Red-flag engine with configurable thresholds (4 rules) | ✅ Working, unit-tested |
| Buyer → supplier relationship graph | ✅ Working |
| Dashboard, contract explorer (kanban/table), Ctrl+K search | ✅ Working |
| AI-assisted contract review (Groq/OpenAI/OpenRouter/Ollama, or offline heuristic fallback) | ✅ Working, configured in the UI |
| REST API and MCP server (stdio) | ✅ Working (see [docs/API.md](docs/API.md)) |
| Automated ingestion, database, accounts, API keys, MCP over HTTP | 🗓️ Planned, see [roadmap](docs/PLANO.md) |

The app ships with a small **fictitious demo dataset** so it runs without any download. To analyse real contracts, import the official file (see [Quick start](#quick-start)).

The detailed, evidence-based status is in [STATUS.md](STATUS.md).

## Red-flag rules

| Code | What it checks | Default threshold |
| --- | --- | --- |
| `FRACIONAMENTO_LIMITE` | Direct award with a value just below the legal direct-award limit | ≥ 95% of the limit: €75,000 (goods/services) or €150,000 (public works) under the revised CCP (DL 177/2026, from 2026-10-01); €20,000 / €30,000 before |
| `RECORRENCIA_AJUSTES` | Several direct awards between the same buyer and the same supplier | > 1 in the loaded data |
| `ACUMULADO_ACIMA_LIMITE` | Cumulative value of direct awards between the same pair (same CPV division when known), in the contract year and the two previous years, at or above the limit | ≥ limit |
| `EMP_RECENTE` | Supplier incorporated shortly before signing (needs company registry data) | ≤ 60 days |

Every flag explains the observed value and the threshold. All thresholds live in [`DEFAULT_RULES_CONFIG`](server/services/redFlagAnalyzer.js) and can be changed. The score (0–100) is a simple, transparent sum of rule weights, so anyone can reproduce it by hand.

## Quick start

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/Abrujolhos/lupa-civica-saas.git
cd lupa-civica-saas
npm install
npm run dev          # API on :3001, interface on http://localhost:3000
```

On Windows you can double-click `start_app.bat`.

**Analyse real data:**

1. Download a contracts file from dados.gov.pt (dataset *"Contratos Públicos - Portal Base - IMPIC - Contratos"*) or export a search from base.gov.pt as CSV.
2. In the app, click **Importar dados** and pick the file. Or from the terminal:

```bash
npm run import -- path/to/contratos2025.xlsx
```

Imported data stays on your machine in `data/contracts.json` (git-ignored).

**Use it from an AI assistant (MCP):** add `node server/mcp/stdio.js` as an MCP server in your client. Tools: `search_contracts`, `get_entity_profile`, `get_kpis`, `list_rules`. See [INSTALL.md](INSTALL.md#servidor-mcp).

**Run the tests:**

```bash
npm test
```

## Roadmap (next 6 months)

The full plan is in [docs/PLANO.md](docs/PLANO.md). In short:

1. **Real data, automatically**: scheduled ingestion from the IMPIC open data and the *Diário da República*, SQLite as the source of truth, entity resolution by tax number (NIF), links back to the original records.
2. **Better detection**: contract modifications and price increases, market concentration per buyer, splitting over time by CPV, publication delays, all documented in a public methodology.
3. **Opportunity finder for small suppliers**: detect open procurement procedures (prior consultations, direct-award invitations, tenders) that match a supplier's profile (CPV codes, region) and rank them.
4. **Funding finder**: search EU and national funding programmes, check eligibility and help micro and small businesses assemble application dossiers.
5. **Open platform**: REST API and MCP server (so any AI assistant can query the data), accounts and organisations, KPI dashboard, a local job runner for the scheduled pipelines, and a daily briefing of new flags, opportunities and calls.

## Documentation

| Document | Purpose |
| --- | --- |
| [STATUS.md](STATUS.md) | Real state of the project (source of truth) |
| [INSTALL.md](INSTALL.md) · [USAGE.md](USAGE.md) | Install, import data, use the app |
| [AGENTS.md](AGENTS.md) | Commands, code map and conventions for contributors and AI agents |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, normalised contract model |
| [docs/FEATURES.md](docs/FEATURES.md) | Implemented vs planned |
| [docs/API.md](docs/API.md) | REST API (MCP planned) |
| [docs/SECURITY.md](docs/SECURITY.md) | Data, secrets, threats |
| [docs/PLANO.md](docs/PLANO.md) | Vision and 6-month roadmap |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) · [docs/TODO.md](docs/TODO.md) | History and next steps |
| [docs/AUDIT-2026-12-01.md](docs/AUDIT-2026-12-01.md) | Latest audit (docs, product checklist, code) |

Full index: [docs/INDEX.md](docs/INDEX.md).

## Contributing

Contributions are welcome: new rules, data adapters (other countries, EU TED), translations, accessibility and documentation. Read [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md). Good first issues are listed in [docs/TODO.md](docs/TODO.md).

## Data and legal notes

- Data sources are official public records (Portal BASE / IMPIC open data, *Diário da República*), published under open licences.
- The project processes data about legal entities (public bodies and companies). Information about private individuals is out of scope; see [docs/SECURITY.md](docs/SECURITY.md).
- Nothing in this tool constitutes legal advice or a finding of wrongdoing.

## License

[MIT](LICENSE)

---

## Resumo em português

O **Lupa Cívica** é uma ferramenta open-source que importa os dados abertos oficiais da contratação pública portuguesa (Portal BASE / IMPIC), cruza contratos entre entidades adjudicantes e empresas e assinala padrões estatísticos que merecem verificação, com destaque para os ajustes diretos. Os alertas são indicadores objetivos e explicáveis, nunca acusações.

Para começar: `npm install`, `npm run dev` e abrir http://localhost:3000. Para dados reais, descarregue o ficheiro de contratos em dados.gov.pt e use **Importar dados**. O estado atual está em [STATUS.md](STATUS.md) e o plano em [docs/PLANO.md](docs/PLANO.md).
