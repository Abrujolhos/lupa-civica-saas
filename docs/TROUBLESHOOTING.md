# Problemas conhecidos

## A interface mostra "Não foi possível ligar ao servidor"
**Causa:** a API não está a correr. **Solução:** use `npm run dev` (arranca API e interface) e não `npm run dev:client` sozinho.

## `EADDRINUSE: address already in use :::3001`
**Causa:** outra instância do servidor já está a correr. **Solução:** feche-a ou use `PORT=3002 npm run dev:server`.

## Importação devolve "Colunas obrigatórias não reconhecidas"
**Causa:** o ficheiro usa nomes de coluna ainda não mapeados. **Solução:** a resposta lista as colunas encontradas; acrescente o nome normalizado a `COLUMN_ALIASES` em `server/adapters/baseOpenDataImporter.js` e abra um PR com um fixture de teste.

## Ficheiro rejeitado por tamanho (413)
**Solução:** aumente `MAX_UPLOAD_MB` ou importe pela CLI (`npm run import -- ficheiro.xlsx`).

## A análise de IA mostra "Motor Heurístico Local"
**Causa:** sem chave de API ou o fornecedor não respondeu. **Solução:** configure no botão **API**. O motivo aparece nos logs do servidor.

## Configuração de IA desaparece ao reiniciar
**Causa:** ainda é guardada só em memória. Use `.env` para valores iniciais (persistência na UI planeada).
