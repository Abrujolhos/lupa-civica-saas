import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createContractStore } from '../server/services/contractStore.js';
import { createLiveSync, pickDetailCandidates } from '../server/services/liveSync.js';
import { createBaseLiveClient, normalizeListItem, mergeDetail, normalizeName } from '../server/adapters/baseLiveClient.js';
import { analyzeContractRedFlags, regimeFor } from '../server/services/redFlagAnalyzer.js';
import { createApp } from '../server/app.js';

// Formato real das respostas do Portal BASE (recolhido em 2026-12-09), com entidades fictícias.
const today = new Date().toISOString().slice(0, 10).split('-').reverse().join('-');
const item = (id, extra = {}) => ({
  ccp: false, id, contracting: 'Município de Exemplo', contracted: 'Empresa Exemplo, Lda',
  contractingProcedureType: 'Ajuste Direto Regime Geral', objectBriefDescription: `Aquisição ${id}`,
  initialContractualPrice: '1.000,00 €', publicationDate: today, signingDate: today, ...extra
});
const detail = {
  contracting: [{ nif: '500000001', id: 1, description: 'Município de Exemplo' }],
  contracted: [{ nif: '509000001', id: 2, description: 'Empresa Exemplo, Lda' }],
  contractTypes: 'Aquisição de serviços', cpvs: '72000000-5', cpvsDesignation: 'Serviços de TI',
  contractingProcedureType: 'Ajuste Direto Regime Geral', initialContractualPrice: '74.000,00 €',
  signingDate: today, executionPlace: 'Portugal, Porto', regime: 'Código dos Contratos Públicos, (DL n.º 177/2026, de 04/09)',
  contractFundamentationType: 'Artigo 20.º, n.º 1, alínea d) do Código dos Contratos Públicos',
  description: 'Aquisição de serviços de TI', documents: []
};

function fakeClient({ pages, fail = false }) {
  return {
    calls: { search: 0, detail: 0 },
    async searchContracts({ page }) {
      this.calls.search++;
      if (fail) throw new Error('O Portal BASE não respondeu em 45 s');
      return { total: 100, items: pages[page] || [] };
    },
    async getContractDetail() {
      this.calls.detail++;
      return detail;
    }
  };
}

const tmpFile = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lupa-live-')), 'contracts.json');

test('normaliza item da pesquisa do Portal BASE', () => {
  const c = normalizeListItem(item(16088183, { initialContractualPrice: '37.663,55 €', signingDate: '02-12-2026', publicationDate: '09-12-2026' }));
  assert.equal(c.id, 'BASE-16088183');
  assert.equal(c.valorEuro, 37663.55);
  assert.equal(c.dataCelebracao, '2026-12-02');
  assert.equal(c.dataPublicacao, '2026-12-09');
  assert.match(c.url, /base\.gov\.pt\/Base4\/pt\/detalhe\/\?type=contratos&id=16088183/);
  assert.equal(c.pairKey, `${normalizeName('Município de Exemplo')}|${normalizeName('Empresa Exemplo, Lda')}`);
});

test('junta o detalhe: NIF, CPV, regime e fundamentação', () => {
  const c = mergeDetail(normalizeListItem(item(1)), detail);
  assert.equal(c.nifAdjudicante, '500000001');
  assert.equal(c.nifAdjudicatario, '509000001');
  assert.equal(c.cpv, '72000000-5 - Serviços de TI');
  assert.equal(c.valorEuro, 74000);
  assert.equal(c.detailed, true);
  assert.equal(regimeFor(c), 'ccp2026');
});

test('limites do ajuste direto seguem o regime (antes e depois do DL 177/2026)', () => {
  const base = { tipoProcedimento: 'Ajuste Direto Regime Geral', nifAdjudicante: 'a', nifAdjudicatario: 'b', tipoContrato: 'Aquisição de serviços' };
  const [old] = analyzeContractRedFlags([{ ...base, id: 'o', valorEuro: 19500, dataCelebracao: '2026-06-01' }]);
  assert.ok(old.flags.some(f => f.code === 'FRACIONAMENTO_LIMITE'));
  const [now] = analyzeContractRedFlags([{ ...base, id: 'n', valorEuro: 19500, dataCelebracao: '2026-11-01' }]);
  assert.ok(!now.flags.some(f => f.code === 'FRACIONAMENTO_LIMITE'));
  const [near] = analyzeContractRedFlags([{ ...base, id: 'x', valorEuro: 74000, dataCelebracao: '2026-11-01' }]);
  assert.ok(near.flags.some(f => f.code === 'FRACIONAMENTO_LIMITE' && /177\/2026/.test(f.desc)));
  // Procedimento antigo celebrado depois de outubro: o regime indicado pelo portal prevalece.
  const [legacy] = analyzeContractRedFlags([{ ...base, id: 'l', valorEuro: 19500, dataCelebracao: '2026-11-01', regime: 'Código dos Contratos Públicos ( DL 111-B/2017 )' }]);
  assert.ok(legacy.flags.some(f => f.code === 'FRACIONAMENTO_LIMITE'));
});

test('sincronização recolhe a lista, pede detalhe aos candidatos e guarda', async () => {
  const pages = [
    [item(1, { initialContractualPrice: '74.000,00 €' }), item(2), item(3)],
    [item(4, { publicationDate: '01-01-2020' })]
  ];
  const client = fakeClient({ pages });
  const dataFile = tmpFile();
  const store = createContractStore({ dataFile });
  const sync = createLiveSync({ store, client, log: {} });
  const status = await sync.runAndWait({ days: 7, maxContracts: 100, maxDetails: 5, concurrency: 2 });
  assert.equal(status.phase, 'concluído');
  assert.equal(store.getMeta().source, 'live');
  assert.equal(store.getMeta().count, 3, 'o contrato fora do período não entra');
  assert.ok(client.calls.detail >= 1);
  const top = store.getAnalyzed().find(c => c.id === 'BASE-1');
  assert.equal(top.detailed, true);
  assert.ok(top.flags.some(f => f.code === 'FRACIONAMENTO_LIMITE'));
  assert.ok(top.flags.some(f => f.code === 'RECORRENCIA_AJUSTES'), 'mesmo par: três ajustes diretos');
  // Persistido: um novo arranque lê a mesma recolha.
  const reloaded = createContractStore({ dataFile });
  assert.equal(reloaded.getMeta().source, 'live');
  assert.ok(reloaded.getMeta().sourceInfo.syncedAt);
});

test('portal indisponível: mantém os dados anteriores e mostra o motivo', async () => {
  const store = createContractStore({ dataFile: tmpFile() });
  const sync = createLiveSync({ store, client: fakeClient({ pages: [], fail: true }), log: {} });
  const status = await sync.runAndWait({ days: 7, maxContracts: 50 });
  assert.equal(status.phase, 'erro');
  assert.match(status.error, /não respondeu/);
  assert.equal(store.getMeta().source, 'demo');
});

test('candidatos a detalhe: valores perto de um limite primeiro', () => {
  const list = [normalizeListItem(item(1)), normalizeListItem(item(2, { contracted: 'Outra SA', initialContractualPrice: '72.000,00 €' }))];
  assert.equal(pickDetailCandidates(list, 1)[0], 'BASE-2');
});

test('cliente: lê a versão da página e envia o pedido como o portal', async () => {
  const requests = [];
  const fetchImpl = async (url, init = {}) => {
    requests.push({ url, init });
    if (!init.method) return new Response('<script>var x = { version: "160.0" }</script>');
    return new Response(`\t\t{ "total": 2, "items": [${JSON.stringify(item(9))}] }\r\n`);
  };
  const client = createBaseLiveClient({ fetchImpl, retries: 0 });
  const r = await client.searchContracts({ page: 3 });
  assert.equal(r.total, 2);
  assert.equal(r.items[0].id, 9);
  const body = new URLSearchParams(requests[1].init.body);
  assert.equal(body.get('type'), 'search_contratos');
  assert.equal(body.get('version'), '160.0');
  assert.equal(body.get('page'), '3');
  assert.equal(body.get('sort'), '-publicationDate');
});

test('cliente: erro HTTP do portal tem motivo legível', async () => {
  const client = createBaseLiveClient({ fetchImpl: async () => new Response('x', { status: 503 }), retries: 0, version: '158.0' });
  await assert.rejects(client.searchContracts(), /HTTP 503/);
});

test('API: sincronizar (wait=1), estado e detalhe do contrato', async () => {
  const store = createContractStore({ dataFile: tmpFile() });
  const liveSync = createLiveSync({ store, client: fakeClient({ pages: [[item(1), item(2)]] }), log: {} });
  const server = createApp({ store, liveSync, serveFrontend: false }).listen(0);
  await new Promise(r => server.once('listening', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    const res = await fetch(`${url}/api/sync/base?wait=1`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days: 3, maxDetails: 0 }) });
    assert.equal(res.status, 200);
    const status = await (await fetch(`${url}/api/sync/status`)).json();
    assert.equal(status.data.source, 'live');
    const one = await (await fetch(`${url}/api/contracts/BASE-2`)).json();
    assert.equal(one.contract.detailed, true);
    assert.equal(one.contract.nifAdjudicante, '500000001');
    const missing = await fetch(`${url}/api/contracts/nao-existe`);
    assert.equal(missing.status, 404);
  } finally {
    server.close();
  }
});

test('snapshot oficial: descarrega, carrega e mostra a fonte', async () => {
  const zlib = await import('zlib');
  const { createSnapshotSync } = await import('../server/services/snapshotSync.js');
  const payload = {
    meta: { label: 'Dados abertos oficiais', url: 'https://dados.gov.pt/x', generatedAt: '2026-12-07T05:30:00Z', periodFrom: '2025-01-02', periodTo: '2026-12-05' },
    contracts: [
      { id: '1', objecto: 'Serviços', tipoProcedimento: 'Ajuste Direto Regime Geral', adjudicante: 'Município A', nifAdjudicante: '500000001', adjudicatario: 'Empresa B', nifAdjudicatario: '509000001', valorEuro: 19900, dataCelebracao: '2025-05-01' },
      { id: '2', objecto: 'Serviços', tipoProcedimento: 'Ajuste Direto Regime Geral', adjudicante: 'Município A', nifAdjudicante: '500000001', adjudicatario: 'Empresa B', nifAdjudicatario: '509000001', valorEuro: 19800, dataCelebracao: '2025-06-01' }
    ]
  };
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(payload)));
  const store = createContractStore({ dataFile: tmpFile() });
  const sync = createSnapshotSync({ store, url: 'https://exemplo/x.gz', fetchImpl: async () => new Response(gz) });
  const status = await sync.runAndWait();
  assert.equal(status.phase, 'concluído');
  assert.equal(store.getMeta().source, 'live');
  assert.equal(store.getMeta().sourceInfo.kind, 'snapshot');
  assert.equal(store.getMeta().sourceInfo.periodTo, '2026-12-05');
  assert.ok(store.getSortedByRisk()[0].flags.some(f => f.code === 'ACUMULADO_ACIMA_LIMITE'));

  const failing = createSnapshotSync({ store, url: 'x', fetchImpl: async () => new Response('no', { status: 404 }) });
  const bad = await failing.runAndWait();
  assert.equal(bad.phase, 'erro');
  assert.match(bad.error, /HTTP 404.*mantidos/);
  assert.equal(store.getMeta().count, 2, 'os dados anteriores ficam');
});

test('alertas e análise heurística em inglês', async () => {
  const llm = (await import('../server/services/llmService.js')).default;
  const base = { tipoProcedimento: 'Ajuste Direto Regime Geral', adjudicante: 'Município A', nifAdjudicante: '500000001', adjudicatario: 'Empresa B', nifAdjudicatario: '509000001', tipoContrato: 'Aquisição de serviços' };
  const [c] = analyzeContractRedFlags([{ ...base, id: 'x', valorEuro: 74000, dataCelebracao: '2026-11-01' }]);
  const flag = c.flags.find(f => f.code === 'FRACIONAMENTO_LIMITE');
  assert.match(flag.titleEn, /Direct-Award Legal Limit/);
  assert.match(flag.descEn, /€74,000/);
  const text = llm.generateFallbackAnalysis(c, false, 'en');
  assert.match(text, /Auditor's assessment/);
  assert.doesNotMatch(text, /Parecer/);
});

test('resumo pré-calculado (demonstração pública): totais de todos, lista dos de maior risco', async () => {
  const zlib = await import('zlib');
  const { createSnapshotSync } = await import('../server/services/snapshotSync.js');
  const { computeDataAnalytics } = await import('../server/services/analytics.js');
  const base = { tipoProcedimento: 'Ajuste Direto Regime Geral', adjudicante: 'Município A', nifAdjudicante: '500000001', adjudicatario: 'Empresa B', nifAdjudicatario: '509000001' };
  const all = analyzeContractRedFlags([
    { ...base, id: 'a', valorEuro: 19900, dataCelebracao: '2025-05-01' },
    { ...base, id: 'b', valorEuro: 19800, dataCelebracao: '2025-06-01' },
    { ...base, id: 'c', valorEuro: 500, dataCelebracao: '2025-06-01', nifAdjudicatario: '509000002' }
  ]).sort((x, y) => y.riskScore - x.riskScore);
  const analytics = computeDataAnalytics(all);
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ meta: { generatedAt: '2026-12-07T05:30:00Z', periodTo: '2026-12-05' }, analytics, top: all.slice(0, 2) })));
  const store = createContractStore({ dataFile: tmpFile() });
  const sync = createSnapshotSync({ store, summary: true, url: 'x', fetchImpl: async () => new Response(gz) });
  const status = await sync.runAndWait();
  assert.equal(status.result.precomputed, true);
  assert.equal(store.getMeta().count, 3, 'total de todos os contratos');
  assert.equal(store.getMeta().loadedContracts, 2);
  assert.equal(store.getPrecomputedAnalytics().highRiskCount, analytics.highRiskCount);
  assert.equal(store.getSortedByRisk()[0].id, all[0].id);
});
