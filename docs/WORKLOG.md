# Registo de trabalho

## 2026-12-01 — Claude (sessão com Nuno)

**Feito:** correção de bugs que impediam a app de arrancar e de mostrar dados; importador de dados reais (UI e CLI); regras configuráveis e nova regra de acumulado; 28 testes; CI; documentação completa e roadmap de 6 meses.

**Verificado:** `npm ci && npm test` (28/28); `npm run build`; servidor e interface em Chrome headless (dashboard, grafo, contratos, importação de CSV, Ctrl+K) sem erros de página.

**Pendente:** tornar o repositório público; validar a importação com um ficheiro real do IMPIC.

## 2026-12-01 (2) — Claude

**Feito:** merge do PR #1; botão de análise com IA na ficha do contrato (faltava na UI); ficha fecha com Escape/clique fora.

**Verificado:** clone limpo do `main`: `npm ci`, 28/28 testes, build; fluxo completo na interface (importar, contratos, ficha, IA, grafo) sem erros.

## 2026-12-01 (3) — Claude

**Feito:** PR #3 (auditoria) e PR #4 (MCP, config IA + Testar, limites, KPIs de uso, reportar problema, landing, modo demo/Vercel); plano da fase 4.

**Verificado:** 37/37 testes, build, MCP `initialize` por stdio, UI em Chrome headless (KPIs de uso, Testar ligação com motivo, `/sobre.html`).

**Pendente:** importar o projeto na Vercel (403 no conector); aprovação dos planos das fases 1 e 4.
