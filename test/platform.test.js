import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createApp } from '../server/app.js';
import { createContractStore } from '../server/services/contractStore.js';
import { createSettingsStore } from '../server/services/settingsStore.js';

async function start(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lupa-p-'));
  const settingsFile = path.join(dir, 'settings.json');
  const store = createContractStore({ dataFile: path.join(dir, 'contracts.json') });
  const settings = createSettingsStore({ file: settingsFile });
  const server = createApp({ store, settings, serveFrontend: false, ...options }).listen(0);
  await new Promise(r => server.once('listening', r));
  return { url: `http://127.0.0.1:${server.address().port}`, server, settingsFile };
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

test('configuração de IA fica gravada e a chave nunca é devolvida', async () => {
  const { url, server, settingsFile } = await start();
  const res = await post(`${url}/api/ai/config`, { provider: 'openai', apiKey: 'sk-teste', model: 'gpt-x', endpoint: 'http://127.0.0.1:9/v1/chat' });
  const body = await res.json();
  assert.equal(body.config.hasApiKey, true);
  assert.ok(!JSON.stringify(body).includes('sk-teste'));
  const saved = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  assert.equal(saved.ai.model, 'gpt-x');
  assert.equal(createSettingsStore({ file: settingsFile }).getAi().provider, 'openai');
  server.close();
});

test('testar ligação devolve o motivo real da falha', async () => {
  const { url, server } = await start();
  await post(`${url}/api/ai/config`, { provider: 'openai', apiKey: 'sk-teste', endpoint: 'http://127.0.0.1:9/v1/chat' });
  const result = await (await post(`${url}/api/ai/test`)).json();
  assert.equal(result.ok, false);
  assert.ok(result.reason && result.reason.length > 3, result.reason);
  await post(`${url}/api/ai/config`, { provider: 'heuristic' });
  assert.equal((await (await post(`${url}/api/ai/test`)).json()).ok, true);
  server.close();
});

test('analytics inclui KPIs de utilização', async () => {
  const { url, server } = await start();
  await post(`${url}/api/ai/config`, { provider: 'heuristic' });
  const { contracts } = await (await fetch(`${url}/api/contracts?limit=1`)).json();
  await post(`${url}/api/ai/analyze-contract`, { contract: contracts[0] });
  const a = await (await fetch(`${url}/api/analytics`)).json();
  assert.equal(a.usage.aiAnalyses, 1);
  assert.equal(a.usage.imports, 0);
  server.close();
});

test('modo demonstração bloqueia a configuração de IA', async () => {
  const { url, server } = await start({ demoMode: true });
  assert.equal((await post(`${url}/api/ai/config`, { provider: 'openai' })).status, 403);
  assert.equal((await post(`${url}/api/ai/test`)).status, 403);
  assert.equal((await (await fetch(`${url}/api/health`)).json()).demoMode, true);
  server.close();
});

test('limite de pedidos por minuto devolve 429 com motivo', async () => {
  const { url, server } = await start({ limits: { general: 3, heavy: 1 } });
  for (let i = 0; i < 3; i++) assert.equal((await fetch(`${url}/api/health`)).status, 200);
  const res = await fetch(`${url}/api/health`);
  assert.equal(res.status, 429);
  assert.ok(res.headers.get('retry-after'));
  assert.match((await res.json()).error, /máximo 3 por minuto/);
  server.close();
});
