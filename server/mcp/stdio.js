#!/usr/bin/env node
/**
 * Servidor MCP por stdio. Lê os mesmos dados que a app (data/contracts.json ou demonstração).
 * Uso num cliente MCP: { "command": "node", "args": ["<repo>/server/mcp/stdio.js"] }
 */
import path from 'path';
import { fileURLToPath } from 'url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createContractStore } from '../services/contractStore.js';
import { createMcpServer } from './createMcpServer.js';
import { createLiveSync } from '../services/liveSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.DATA_FILE || path.join(__dirname, '..', '..', 'data', 'contracts.json');

const store = createContractStore({ dataFile });
const server = createMcpServer({ store, liveSync: createLiveSync({ store, log: { error: (...a) => console.error(...a) } }) });
await server.connect(new StdioServerTransport());
console.error(`[lupa-civica MCP] pronto (${store.getMeta().source}, ${store.getMeta().count} contratos)`);
