# Tarefas

## Alta prioridade
- [ ] Importar o projeto na Vercel para pôr a demonstração online (passo manual, ver DEPLOYMENT.md)
- [ ] Importar um ficheiro anual real do IMPIC e validar `COLUMN_ALIASES` (adicionar fixture anonimizado)
- [ ] Esquema SQLite e migração do `contractStore`
- [ ] Ingestão agendada dos ficheiros IMPIC e avisos do Diário da República
- [ ] Integrar o pipeline Python existente na camada de ingestão
- [ ] Ligação de cada contrato ao registo original em base.gov.pt

## Média prioridade
- [ ] Regras: modificações contratuais, concentração por entidade, fracionamento a 12 meses, atraso de publicação, concorrente único
- [ ] Paginação na tabela de contratos e no grafo
- [ ] Separar o bundle (aviso de chunk > 500 kB)
- [ ] Página de metodologia

## Bons primeiros issues
- [ ] Traduzir a interface para inglês
- [ ] Converter `class=` para `className=` nos componentes
- [ ] Estados vazios no grafo e na tabela
- [ ] Exportar contratos filtrados para CSV
