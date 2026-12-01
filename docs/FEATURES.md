# Funcionalidades

## Implementadas e verificadas

- [x] Importação XLSX/CSV de dados abertos do IMPIC e exportações base.gov.pt (UI e CLI), com relatório de colunas não reconhecidas
- [x] Modo substituir ou juntar (sem duplicados por id); persistência local em `data/contracts.json`
- [x] Regra `FRACIONAMENTO_LIMITE`: ajuste direto ≥ 95% do limite (20.000 € bens/serviços, 30.000 € empreitadas)
- [x] Regra `RECORRENCIA_AJUSTES`: vários ajustes diretos entre o mesmo par
- [x] Regra `ACUMULADO_ACIMA_LIMITE`: acumulado do par (mesma divisão CPV) em 3 anos económicos ≥ limite
- [x] Regra `EMP_RECENTE`: empresa constituída ≤ 60 dias antes (só com dados de registo)
- [x] Limiares e pesos configuráveis
- [x] API REST com ordenação por risco, filtros e limite
- [x] Dashboard, grafo, explorador de contratos, Ctrl+K
- [x] Análise com IA (4 fornecedores) e fallback heurístico offline
- [x] Testes automáticos (28) e CI

## Planeadas

- [ ] SQLite e ingestão agendada (IMPIC + Diário da República)
- [ ] Integração do pipeline Python existente (cruzamento IMPIC/DR, segmentação, triagem)
- [ ] Resolução de entidades e páginas de perfil
- [ ] Regras: modificações contratuais, concentração (HHI), fracionamento a 12 meses, atraso de publicação, concorrente único
- [ ] Ligações para o registo original em base.gov.pt
- [ ] Página pública de metodologia
- [ ] Detetor de oportunidades para pequenos fornecedores
- [ ] Catálogo de fundos, verificação de elegibilidade e construtor de dossiês
- [ ] Chaves de API, servidor MCP, contas e organizações, listas de seguimento
- [ ] Executor local de tarefas agendadas e briefing diário
- [ ] Interface em inglês, revisão de acessibilidade
