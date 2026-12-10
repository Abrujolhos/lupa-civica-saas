/**
 * Carrega o snapshot semanal de dados reais (dados abertos oficiais do IMPIC /
 * Portal BASE, construído por scripts/build-snapshot.js e publicado no ramo
 * "dados" do repositório) para o armazenamento da app.
 *
 * Fases visíveis na interface: a descarregar -> a ler -> a analisar -> concluído.
 */
import zlib from 'zlib';
import { promisify } from 'util';

const gunzip = promisify(zlib.gunzip);

export const DEFAULT_SNAPSHOT_URL = process.env.SNAPSHOT_URL
  || 'https://raw.githubusercontent.com/Abrujolhos/lupa-civica-saas/dados/contracts.json.gz';

export function createSnapshotSync({ store, url = DEFAULT_SNAPSHOT_URL, fetchImpl = globalThis.fetch, timeoutMs = 120000 } = {}) {
  let state = { running: false, phase: 'idle' };
  let current = null;
  const set = patch => { state = { ...state, ...patch }; };

  async function run() {
    const t0 = Date.now();
    set({ running: true, phase: 'a descarregar', startedAt: new Date().toISOString(), finishedAt: null, error: null, bytes: 0, result: null });
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let buffer;
      try {
        const res = await fetchImpl(url, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
        if (!res.ok) throw new Error(`HTTP ${res.status} ao descarregar o snapshot`);
        const chunks = [];
        let bytes = 0;
        for await (const chunk of res.body) {
          chunks.push(chunk);
          bytes += chunk.length;
          set({ bytes });
        }
        buffer = Buffer.concat(chunks);
      } catch (err) {
        throw new Error(err.name === 'AbortError' ? 'O download do snapshot excedeu o tempo limite' : err.message);
      } finally {
        clearTimeout(timer);
      }

      set({ phase: 'a ler' });
      const json = JSON.parse((await gunzip(buffer)).toString('utf8'));
      if (!Array.isArray(json.contracts) || !json.contracts.length) throw new Error('Snapshot sem contratos');
      const meta = json.meta || {};

      set({ phase: 'a analisar', contracts: json.contracts.length });
      store.setLiveContracts(json.contracts, {
        kind: 'snapshot',
        label: meta.label || 'Dados abertos oficiais do Portal BASE (IMPIC)',
        url: meta.url || 'https://dados.gov.pt',
        procedure: meta.procedure || 'Ajustes diretos',
        syncedAt: new Date().toISOString(),
        generatedAt: meta.generatedAt || null,
        periodFrom: meta.periodFrom || null,
        periodTo: meta.periodTo || null,
        resources: meta.resources || []
      });
      store.getAnalyzed(); // calcula já os alertas, para a interface abrir rápido
      set({
        running: false, phase: 'concluído', finishedAt: new Date().toISOString(),
        result: { contracts: json.contracts.length, seconds: Math.round((Date.now() - t0) / 100) / 10, generatedAt: meta.generatedAt, periodTo: meta.periodTo }
      });
    } catch (err) {
      set({ running: false, phase: 'erro', finishedAt: new Date().toISOString(), error: `${err.message}. Os dados anteriores foram mantidos.` });
    } finally {
      current = null;
    }
    return state;
  }

  return {
    getStatus: () => state,
    start() { if (!current) current = run(); return state; },
    async runAndWait() { if (!current) current = run(); await current; return state; }
  };
}
