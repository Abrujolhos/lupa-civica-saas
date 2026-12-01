# Fase 4: contas, chaves de API e plataforma — plano de implementação

Status: proposto, **por aprovar pelo dono**. Não implementar antes da aprovação. Depende da fase 1 (SQLite).

> **Para agentes:** usar superpowers:subagent-driven-development ou superpowers:executing-plans, tarefa a tarefa. Reutilizar código provado do HeyLead (`Abrujolhos/AutoLeadScraper`, pasta `web/`) em vez de reconstruir.

**Objetivo:** fechar os itens da checklist de produto que dependem de contas: registo e login reais, organizações, convites, chaves de API por conta, MCP por HTTP com essas chaves, suporte na app e personalização da conta do dono.

## Restrições globais

- Contas reais: nunca palavra-passe única nem token estático. Ids de utilizador estáveis.
- Decidir antes de começar se a conta é partilhada com os outros produtos Hey.AI (recomendação: não bloquear uma conta única futura).
- Chaves de API: mostradas uma vez, só o hash guardado, permissões por âmbito, expiração e revogação (como no HeyLead).
- Papéis de plataforma separados dos papéis de organização; isolamento por organização em todas as consultas.
- Nenhum segredo em logs, docs ou repositório.
- Revisão de segurança obrigatória em tudo o que toca em contas, convites e chaves.

## Tarefas

- [ ] **1. Autenticação.** Registo, login, verificação de email, reset de palavra-passe (biblioteca usada no HeyLead).
- [ ] **2. Organizações e convites.** Redações e associações com membros e papéis (dono, editor, leitor).
- [ ] **3. Dados por organização.** Importações, listas de seguimento e notas isoladas por organização; dados públicos partilhados.
- [ ] **4. Chaves de API.** Página "API & MCP" nas definições; `Authorization: Bearer`; âmbitos `contracts:read`, `import:write`, `ai:use`.
- [ ] **5. MCP por HTTP.** Mesmo `createMcpServer`, autenticado com as chaves; o MCP stdio local mantém-se.
- [ ] **6. Configuração por organização.** Fornecedor e chave de IA por organização, cifrada em repouso; botão "Testar" (já existe) passa a usar a configuração da organização.
- [ ] **7. Suporte na app.** Reportar bug ou sugestão com imagem, "Os meus reports", quadro de administração com estado, resposta e notas internas (nunca visíveis ao autor). Substitui o link para issues do GitHub.
- [ ] **8. Conta do dono.** Configuração personalizada para a conta do Nuno (listas de seguimento iniciais, fornecedor de IA).
- [ ] **9. Robustez.** Fila para importações grandes e análises de IA, retries com teto, limites por conta e por minuto (hoje só por IP).
- [ ] **10. Identidade visual.** Aplicar cores, tipografia e logótipo da Hey.AI se o dono decidir; correr `design-review`.
- [ ] **11. Fecho.** OpenAPI 3.1 em `/api/v1/openapi`, docs, CHANGELOG, STATUS, verificação no browser, PR.
