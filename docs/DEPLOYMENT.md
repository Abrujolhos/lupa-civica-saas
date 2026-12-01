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
