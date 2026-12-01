# Segurança e dados

## Dados tratados

- Registos públicos de contratação (entidades públicas, empresas, valores, datas). Fontes oficiais com licença aberta.
- Fora de âmbito: dados de pessoas singulares que não constem desses registos.
- Os contratos importados ficam só na máquina de quem corre a app (`data/`, ignorado pelo git).

## Segredos

- Chaves de IA: introduzidas na UI ou em `.env`; ficam em memória no servidor e nunca são devolvidas pela API (`hasApiKey: true/false`).
- `.env` e `data/` estão no `.gitignore`. Nunca fazer commit de chaves.

## Ameaças e mitigações atuais

| Ameaça | Mitigação |
| --- | --- |
| Ficheiro enorme ou malicioso no upload | Limite `MAX_UPLOAD_MB`, leitura em memória, erros devolvidos sem stack trace |
| Chamada a fornecedor de IA que bloqueia | Timeout (20 s remoto, 60 s Ollama) e fallback heurístico |
| Exposição da API na rede | A app é pensada para uso local; não há autenticação. Não expor a porta 3001 à internet até existirem contas e chaves (fase 4) |
| Alertas lidos como acusações | [ADR-0001](decisions/ADR-0001-indicadores-nao-acusacoes.md) |

## Reportar vulnerabilidades

Abra um issue sem detalhes exploráveis a pedir contacto privado ao mantenedor.
