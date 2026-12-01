import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createApp } from '../server/app.js';
import { createContractStore } from '../server/services/contractStore.js';

let server;
let baseUrl;
const dataFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lupa-')), 'contracts.json');

before(async () => {
  const store = createContractStore({ dataFile });
  server = createApp({ store, serveFrontend: false }).listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

const getJson = async p => (await fetch(baseUrl + p)).json();

function upload(name, content, mode) {
  const form = new FormData();
  form.append('file', new Blob([content]), name);
  return fetch(`${baseUrl}/api/import${mode ? `?mode=${mode}` : ''}`, { method: 'POST', body: form });
}

test('arranca com dados de demonstração', async () => {
  const health = await getJson('/api/health');
  assert.equal(health.ok, true);
  assert.equal(health.data.source, 'demo');
});

test('contratos vêm ordenados por risco e aceitam filtros', async () => {
  const { contracts, total } = await getJson('/api/contracts');
  assert.ok(total > 0);
  for (let i = 1; i < contracts.length; i++) assert.ok(contracts[i - 1].riskScore >= contracts[i].riskScore);
  const high = await getJson('/api/contracts?risk=ELEVADO');
  assert.ok(high.contracts.every(c => c.riskLevel === 'ELEVADO'));
  const limited = await getJson('/api/contracts?limit=2');
  assert.equal(limited.contracts.length, 2);
});

test('analytics inclui contagem por procedimento e por alerta', async () => {
  const a = await getJson('/api/analytics');
  assert.equal(a.highRiskCount + a.mediumRiskCount + a.lowRiskCount, a.totalContracts);
  assert.ok(Object.keys(a.procedureBreakdown).length > 0);
});

test('importa CSV, persiste em disco e permite repor a demonstração', async () => {
  const csv = fs.readFileSync(new URL('./fixtures/dadosgov-sample.csv', import.meta.url));
  const res = await upload('contratos.csv', csv);
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.equal(body.imported, 3);
  assert.equal(body.data.source, 'imported');
  assert.ok(fs.existsSync(dataFile));

  const reloaded = createContractStore({ dataFile });
  assert.equal(reloaded.getMeta().count, 3);

  const graph = await getJson('/api/graph');
  assert.ok(graph.nodes.length >= 4);

  const reset = await (await fetch(`${baseUrl}/api/data/reset`, { method: 'POST' })).json();
  assert.equal(reset.data.source, 'demo');
  assert.ok(!fs.existsSync(dataFile));
});

test('ficheiro com colunas desconhecidas é rejeitado com explicação', async () => {
  const res = await upload('x.csv', 'foo,bar\n1,2\n');
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.match(body.error, /Colunas obrigatórias/);
  assert.deepEqual(body.unrecognizedColumns, ['foo', 'bar']);
});

test('pedido sem ficheiro devolve 400 e endpoint inexistente devolve 404', async () => {
  const res = await fetch(`${baseUrl}/api/import`, { method: 'POST' });
  assert.equal(res.status, 400);
  assert.equal((await fetch(`${baseUrl}/api/nao-existe`)).status, 404);
});

test('análise IA sem chave cai no motor heurístico local', async () => {
  const { contracts } = await getJson('/api/contracts?limit=1');
  const res = await fetch(`${baseUrl}/api/ai/analyze-contract`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contract: contracts[0] })
  });
  const { analysis } = await res.json();
  assert.equal(res.status, 200);
  assert.match(analysis, /Motor Heurístico Local/);
  assert.match(analysis, contracts[0].flags.length ? new RegExp(contracts[0].flags[0].title) : /Nenhum alerta/);
});
