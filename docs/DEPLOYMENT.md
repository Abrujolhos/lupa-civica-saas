# Deployment

A app foi pensada para correr numa máquina (portátil, servidor de uma redação ou associação).

```bash
npm ci
npm run build
PORT=3001 npm start
```

O servidor serve a API e a interface compilada (`dist/`) na mesma porta.

- Dados persistidos em `DATA_FILE` (defeito `data/contracts.json`); fazer cópia de segurança desse ficheiro.
- Atualizar: `git pull && npm ci && npm run build` e reiniciar.
- Rollback: `git checkout <tag-anterior>` e repetir o build.
- Não expor diretamente à internet enquanto não houver autenticação (ver [SECURITY.md](SECURITY.md)). Para acesso remoto, usar VPN ou túnel com autenticação.

## Demonstração pública na Vercel

Online em https://lupa-civica-saas.vercel.app (projeto `lupa-civica-saas`, equipa nunosoaresfs-5168s-projects). Cada push para `main` publica automaticamente.

O repositório já tem tudo o que é preciso: `vercel.json` (build Vite para `dist/`, reescrita de `/api/*`) e `api/index.js` (a API como função serverless em **modo demonstração**).

Passos (uma vez):
1. Em vercel.com → **Add New → Project** → importar `Abrujolhos/lupa-civica-saas`.
2. Manter as definições detetadas pelo `vercel.json` e clicar **Deploy**.
3. Cada push para `main` publica automaticamente.

O que o modo demonstração faz:
- Configuração de IA bloqueada (403); a análise usa o motor heurístico local. Assim ninguém pode apontar o servidor para outro endereço nem usar uma chave alheia.
- Importações guardadas só em `/tmp` da instância (desaparecem); uploads até 4 MB.
- Limites de pedidos por IP e por minuto (`RATE_LIMIT_PER_MIN`, `RATE_LIMIT_HEAVY_PER_MIN`).
