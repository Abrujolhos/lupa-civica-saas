# Funcionalidades

## Implementadas e verificadas

- [x] Importação XLSX/CSV de dados abertos do IMPIC e exportações base.gov.pt (UI e CLI), com relatório de colunas não reconhecidas
- [x] Modo substituir ou juntar (sem duplicados por id); persistência local em `data/contracts.json`
- [x] Regra `FRACIONAMENTO_LIMITE`: ajuste direto ≥ 95% do limite (CCP revisto, desde 2026-10-01: 75.000 € bens/serviços, 150.000 € empreitadas; antes: 20.000 € e 30.000 €)
- [x] Recolha em tempo real do Portal BASE (ajustes diretos dos últimos N dias, com detalhe dos contratos com indícios)
- [x] Regra `RECORRENCIA_AJUSTES`: vários ajustes diretos entre o mesmo par
- [x] Regra `ACUMULADO_ACIMA_LIMITE`: acumulado do par (mesma divisão CPV) em 3 anos económicos ≥ limite
- [x] Regra `EMP_RECENTE`: empresa constituída ≤ 60 dias antes (só com dados de registo)
- [x] Limiares e pesos configuráveis
- [x] API REST com ordenação por risco, filtros e limite
- [x] Dashboard, grafo, explorador de contratos, Ctrl+K
- [x] Análise com IA (4 fornecedores) e fallback heurístico offline
- [x] Servidor MCP (stdio) com 4 ferramentas
- [x] Configuração de IA gravada localmente e botão "Testar ligação"
- [x] Limite de pedidos por minuto
- [x] KPIs de utilização
- [x] Reportar problema (templates de issues)
- [x] Página de apresentação `/sobre.html`
- [x] Modo demonstração e configuração para Vercel
- [x] Testes automáticos (37) e CI

## Planeadas

- [ ] SQLite e ingestão agendada (IMPIC + Diário da República)
- [ ] Integração do pipeline Python existente (cruzamento IMPIC/DR, segmentação, triagem)
- [ ] Resolução de entidades e páginas de perfil
- [ ] Regras: modificações contratuais, concentração (HHI), fracionamento a 12 meses, atraso de publicação, concorrente único
- [ ] Ligações para o registo original em base.gov.pt
- [ ] Página pública de metodologia
- [ ] Detetor de oportunidades para pequenos fornecedores
- [ ] Catálogo de fundos, verificação de elegibilidade e construtor de dossiês
- [ ] Chaves de API, MCP por HTTP, contas e organizações, listas de seguimento, suporte interno (fase 4)
- [ ] Executor local de tarefas agendadas e briefing diário
- [ ] Interface em inglês, revisão de acessibilidade
