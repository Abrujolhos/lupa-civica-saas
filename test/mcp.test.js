import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createContractStore } from '../server/services/contractStore.js';
import { createMcpServer } from '../server/mcp/createMcpServer.js';

async function connect() {
  const server = createMcpServer({ store: createContractStore() });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'teste', version: '1.0.0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}
const json = r => JSON.parse(r.content[0].text);

test('MCP expõe as 4 ferramentas', async () => {
  const client = await connect();
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['get_entity_profile', 'get_kpis', 'list_rules', 'search_contracts']);
});

test('search_contracts filtra por risco e devolve alertas', async () => {
  const client = await connect();
  const r = json(await client.callTool({ name: 'search_contracts', arguments: { risk: 'ELEVADO', limit: 3 } }));
  assert.ok(r.contracts.length > 0 && r.contracts.length <= 3);
  assert.ok(r.contracts.every(c => c.riskLevel === 'ELEVADO' && c.flags.length > 0));
});

test('get_entity_profile agrega por NIF e lida com NIF inexistente', async () => {
  const client = await connect();
  const { contracts } = json(await client.callTool({ name: 'search_contracts', arguments: { limit: 1 } }));
  const profile = json(await client.callTool({ name: 'get_entity_profile', arguments: { nif: contracts[0].nifAdjudicante } }));
  assert.equal(profile.found, true);
  assert.ok(profile.asBuyer.contracts >= 1);
  const missing = json(await client.callTool({ name: 'get_entity_profile', arguments: { nif: '000000000' } }));
  assert.equal(missing.found, false);
});

test('get_kpis e list_rules respondem', async () => {
  const client = await connect();
  const kpis = json(await client.callTool({ name: 'get_kpis', arguments: {} }));
  assert.ok(kpis.totalContracts > 0);
  const rules = json(await client.callTool({ name: 'list_rules', arguments: {} }));
  assert.equal(rules.config.directAwardLimits.default, 20000);
});
