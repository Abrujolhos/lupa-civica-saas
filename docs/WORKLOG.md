# Registo de trabalho

## 2026-12-01 — Claude (sessão com Nuno)

**Feito:** correção de bugs que impediam a app de arrancar e de mostrar dados; importador de dados reais (UI e CLI); regras configuráveis e nova regra de acumulado; 28 testes; CI; documentação completa e roadmap de 6 meses.

**Verificado:** `npm ci && npm test` (28/28); `npm run build`; servidor e interface em Chrome headless (dashboard, grafo, contratos, importação de CSV, Ctrl+K) sem erros de página.

**Pendente:** tornar o repositório público; validar a importação com um ficheiro real do IMPIC.
