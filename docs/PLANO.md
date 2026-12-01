# Plan and roadmap (PLANO)

*Written in English so external contributors and reviewers can follow it. Last updated: 1 December 2026.*

## Vision

Make public money in Portugal readable and usable by everyone, not only by organisations that can afford analysts and consultants:

- **Scrutiny**: citizens, local journalists and researchers can see who contracts with whom, how, and where patterns deserve a closer look.
- **Opportunity**: micro and small businesses can find the procurement procedures and funding calls they qualify for, and prepare to compete, instead of leaving them to larger companies with dedicated consultants.

Both sides use the same data (procurement records, official journal, funding programmes), so they live in one open-source project.

## Principles

1. **Indicators, not accusations.** Every flag is an objective, reproducible pattern with its threshold shown ([ADR-0001](decisions/ADR-0001-indicadores-nao-acusacoes.md)).
2. **Official sources and traceability.** Every number links back to the public record it came from.
3. **Local-first and free.** Runs on a laptop with no paid services; AI providers are optional and configurable in the UI, with an offline fallback.
4. **Open by default.** MIT licence, documented methodology, public tests.
5. **API and MCP for everything.** Anything the interface can do, the API and the MCP server can do too, so journalists can query the data from their own tools and AI assistants.

## Modules

### 1. Procurement intelligence (core, exists today in early form)

Today: importer for IMPIC open data and base.gov.pt exports, 4 red-flag rules, relationship graph, dashboard, AI-assisted review.

Planned:
- **Automated ingestion** of the yearly IMPIC contract files (contracts, announcements, contract modifications) and of the *Diário da República* procurement notices, on a schedule.
- **Integration of an existing Python prototype pipeline** (five scripts that already cross IMPIC/dados.gov.pt data with the *Diário da República*, segment by sector and triage results), refactored into the project's ingestion layer.
- **SQLite as the source of truth** (Postgres optional for larger deployments). CSV and spreadsheets become exports, not storage.
- **Entity resolution** by NIF, with name normalisation for records that lack it, and a single profile page per public body and per company.
- **New indicators**: contract modifications and price increases versus the original value; market concentration per buyer (share of the top supplier, HHI); splitting over 12 months by CPV; long delays between signing and publication; single-bidder competitive procedures.
- **Company age and registry data** to make the `EMP_RECENTE` rule work on real data, using only official public sources.
- **Public methodology page** describing each rule, its legal context and its known false-positive cases.

### 2. Opportunity finder for small suppliers

- Detect open procedures (prior consultations, direct-award invitations, public tenders) published in the *Diário da República* and on procurement platforms.
- Supplier profile: CPV codes, region, size, capacity. Score and rank opportunities against the profile.
- Use historical award data (module 1) to show who usually wins similar contracts from each buyer, at what prices.
- Contact and deadline tracking, exportable to CSV.

### 3. Funding finder and dossier builder

- Searchable catalogue of EU and national funding programmes (e.g. Portugal 2030, PRR, regional programmes), with deadlines, eligible activities and company sizes.
- Eligibility check from a short company profile.
- Dossier builder: checklist of required documents, structured draft sections, and AI-assisted drafting that the applicant reviews and owns.
- Free for micro and small businesses, self-hostable by business associations and municipalities.

### 4. Open platform (shared by all modules)

- **REST API** with per-account keys and an **MCP server** exposing search, flags, entity profiles, opportunities and funding calls as tools.
- **Accounts and organisations** (newsrooms, associations), with saved searches and watchlists.
- **KPI dashboard** of what the tool does: contracts processed, flags raised and reviewed, opportunities matched, applications prepared.
- **Local job runner**: a small, free, local-first scheduler for the Python and Node pipelines (run history, logs, retries, timeouts, failure reasons), so ingestion runs on a single machine with no cloud services.
- **Daily briefing**: a morning digest of new flags on watched entities, new opportunities matching a profile and funding calls closing soon, in the app and by email.
- **Quality**: tests for every rule and adapter, CI, accessibility review, English and Portuguese interface.

## Six-month timeline

| Month | Focus | Deliverables |
| --- | --- | --- |
| 1 (Dec 2026) | Foundations | Real-data importer ✅, tests and CI ✅, honest documentation ✅. SQLite schema, first full-year import benchmark, methodology page draft. |
| 2 (Jan 2027) | Automated ingestion | Scheduled download of IMPIC files and *Diário da República* notices; Python pipeline integrated; local job runner v0; entity resolution by NIF. |
| 3 (Feb 2027) | Detection | Modifications/price increases, concentration, 12-month splitting, publication delays, single bidder; entity profile pages; links to original records. |
| 4 (Mar 2027) | Open platform | API keys, MCP server, accounts and organisations, watchlists, KPI dashboard. |
| 5 (Apr 2027) | Opportunities and funding | Supplier profiles and opportunity ranking; funding catalogue and eligibility check; first dossier builder. |
| 6 (May 2027) | Adoption | Daily briefing, English UI, accessibility and security review, deployment guide, outreach to journalists, civic tech groups and business associations, v1.0 release. |

## Architecture decisions

| Decision | Status |
| --- | --- |
| Risk indicators are objective patterns, never labels of wrongdoing | Accepted ([ADR-0001](decisions/ADR-0001-indicadores-nao-acusacoes.md)) |
| Ingestion runs locally on a schedule (OS scheduler / local job runner), no paid workflow services | Accepted |
| SQLite as source of truth; CSV/spreadsheets as exports only | Accepted, implementation in month 1–2 |
| AI provider configured by the user in the UI; offline heuristic fallback when none | Implemented |
| Rule thresholds in configuration, not hard-coded | Implemented |

## Risks

- **Data quality**: official files have inconsistent columns across years. Mitigation: tolerant importer that reports unrecognised columns, fixtures per year in the tests.
- **Misreading flags as accusations**: mitigation in ADR-0001, wording in the interface, methodology page.
- **Scale**: full history is millions of rows. Mitigation: SQLite with indexes, analysis per year, list endpoints paginated by risk.
- **Single maintainer**: mitigation through documentation good enough for new contributors and AI agents to pick up any task.
