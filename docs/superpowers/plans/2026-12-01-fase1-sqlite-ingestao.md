# Fase 1: SQLite e ingestão — plano de implementação

Status: proposto, **por aprovar pelo dono**. Não implementar antes da aprovação.

> **Para agentes:** usar superpowers:subagent-driven-development ou superpowers:executing-plans, tarefa a tarefa. Passos em checkbox.

**Objetivo:** substituir o armazenamento JSON por SQLite e importar automaticamente os ficheiros anuais do IMPIC, para analisar vários anos de contratos sem carregar tudo em memória.

**Arquitetura:** `server/db/` com esquema e migrações; `contractStore` passa a ser uma interface com implementação SQLite (a JSON fica para testes); a análise corre por ano e grava os alertas numa tabela, em vez de recalcular a cada pedido. Ingestão em `server/ingest/`, chamada por CLI e por agendamento local.

**Stack:** Node 20+, SQLite (`node:sqlite` se estável no Node 22 LTS; senão better-sqlite3), `node:test`.

## Restrições globais

- Sem serviços pagos nem cloud. Tudo corre numa máquina.
- Importação idempotente: reimportar o mesmo ficheiro não duplica contratos (chave: id do contrato no BASE).
- Cada passo de ingestão tem timeout, retries com teto e motivo de falha guardado.
- Nenhum alerta é gravado sem o limiar e o valor observado.

## Tarefas

- [ ] **1. Esquema.** Tabelas `contracts`, `entities` (NIF, nome normalizado, tipo), `flags` (contrato, código, valor, limiar, versão das regras), `imports` (ficheiro, hash, linhas, ignoradas, erro, datas). Índices por NIF, ano, procedimento. Testes de migração.
- [ ] **2. Store SQLite.** Mesma interface do `contractStore` atual; `npm test` continua verde com as duas implementações.
- [ ] **3. Análise por ano.** Recalcular alertas só para os anos afetados por uma importação; endpoints passam a paginar a partir da BD.
- [ ] **4. Validação com ficheiro real.** Importar um ano completo do IMPIC, medir tempo e memória, ajustar `COLUMN_ALIASES`, guardar fixture anonimizado.
- [ ] **5. Ingestão agendada.** Descarregar os ficheiros anuais de dados.gov.pt, comparar hash, importar só o que mudou; registo em `imports`; comando `npm run ingest`.
- [ ] **6. Diário da República.** Integrar o pipeline Python existente (cruzamento IMPIC/DR, segmentação, triagem) como passo de ingestão.
- [ ] **7. Interface.** Página "Importações" com histórico, estado e motivo de falha; filtro por ano.
- [ ] **8. Fecho.** Docs, CHANGELOG, STATUS, verificação no browser com dados reais, PR.

## Foco da revisão

- Ficheiros de anos diferentes com colunas diferentes.
- Contratos com vários adjudicatários.
- Reimportação parcial (`--append`) e idempotência.
- Memória com um ano completo carregado.
