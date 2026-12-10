/**
 * Sincronização em tempo real com o Portal BASE.
 *
 * 1. Lista os ajustes diretos publicados nos últimos N dias (do mais recente
 *    para o mais antigo), até ao limite de contratos.
 * 2. Calcula os alertas e escolhe os contratos que merecem detalhe (alertas,
 *    valor perto de um limite legal, pares repetidos, maiores valores).
 * 3. Pede o detalhe desses contratos (NIF, CPV, regime legal, fundamentação)
 *    e recalcula os alertas.
 *
 * Os dados ficam guardados (data/contracts.json): se o portal estiver lento
 * numa demonstração, a app continua a mostrar a última recolha real, com a data.
 * Pedidos em paralelo limitados (CONCURRENCY) para não sobrecarregar o portal.
 */

import {
  createBaseLiveClient, normalizeListItem, mergeDetail, BASE_PAGE_SIZE, BASE_ORIGIN
} from '../adapters/baseLiveClient.js';
import { analyzeContractRedFlags, directAwardLimitFor, isDirectAward } from './redFlagAnalyzer.js';

export const SYNC_DEFAULTS = {
  days: 7,
  maxContracts: 1000,
  maxDetails: 120,
  concurrency: 3
};

const LIMIT_PROXIMITY = 0.85;

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function isoDaysAgo(days, now = new Date()) {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Ordem de prioridade para pedir o detalhe ao portal. */
export function pickDetailCandidates(contracts, maxDetails) {
  const analyzed = analyzeContractRedFlags(contracts);
  const scored = analyzed.map(c => {
    let priority = c.flags.length * 100;
    if (isDirectAward(c)) {
      const value = Number(c.valorEuro) || 0;
      // Perto de qualquer um dos limites (antigo ou revisto): o detalhe diz o regime.
      const limits = [20000, 30000, 75000, 150000, directAwardLimitFor(c)];
      if (limits.some(l => value >= l * LIMIT_PROXIMITY && value < l)) priority += 80;
    }
    priority += Math.min(50, (Number(c.valorEuro) || 0) / 10000);
    return { id: c.id, priority };
  });
  return scored
    .filter(s => s.priority > 0)
    .sort((a, b) => b.priority - a.priority)
    .slice(0, maxDetails)
    .map(s => s.id);
}

export function createLiveSync({ store, client = createBaseLiveClient(), log = console } = {}) {
  let state = { running: false, phase: 'idle' };
  let current = null;

  function setState(patch) {
    state = { ...state, ...patch };
  }

  async function fetchList({ days, maxContracts, concurrency }) {
    const cutoff = isoDaysAgo(days);
    const maxPages = Math.ceil(maxContracts / BASE_PAGE_SIZE);
    const byId = new Map();
    const errors = [];
    let page = 0;
    let reachedCutoff = false;

    setState({ phase: 'lista', pagesDone: 0, pagesPlanned: maxPages, cutoff });
    while (!reachedCutoff && page < maxPages) {
      const batch = Array.from({ length: Math.min(concurrency, maxPages - page) }, (_, i) => page + i);
      page += batch.length;
      const results = await mapLimit(batch, concurrency, async p => {
        try {
          return await client.searchContracts({ page: p });
        } catch (err) {
          errors.push(`página ${p + 1}: ${err.message}`);
          return null;
        }
      });
      if (results.every(r => r === null)) break; // portal indisponível: parar e guardar o que houver
      for (const r of results) {
        if (!r) continue;
        if (r.items.length === 0) reachedCutoff = true;
        for (const item of r.items) {
          const c = normalizeListItem(item);
          if (c.dataPublicacao && c.dataPublicacao < cutoff) { reachedCutoff = true; continue; }
          if (byId.size < maxContracts) byId.set(c.id, c);
        }
        if (byId.size >= maxContracts) reachedCutoff = true;
      }
      setState({ pagesDone: page, fetched: byId.size, listErrors: errors.length });
    }
    return { contracts: Array.from(byId.values()), errors, cutoff };
  }

  async function fetchDetails(ids, { concurrency }) {
    const errors = [];
    let done = 0;
    setState({ phase: 'detalhe', detailsDone: 0, detailsPlanned: ids.length });
    const updated = [];
    await mapLimit(ids, concurrency, async id => {
      const contract = store.getById(id);
      if (!contract?.baseId) return;
      try {
        const detail = await client.getContractDetail(contract.baseId);
        updated.push(mergeDetail(contract, detail));
      } catch (err) {
        errors.push(`${id}: ${err.message}`);
      }
      done++;
      setState({ detailsDone: done, detailErrors: errors.length });
      if (updated.length >= 20) store.updateContracts(updated.splice(0)); // gravar aos poucos
    });
    store.updateContracts(updated);
    return { errors };
  }

  async function run(options) {
    const opts = { ...SYNC_DEFAULTS, ...options };
    const startedAt = new Date().toISOString();
    setState({
      running: true, phase: 'a iniciar', startedAt, finishedAt: null, error: null,
      options: opts, fetched: 0, detailsDone: 0, detailsPlanned: 0, listErrors: 0, detailErrors: 0
    });
    try {
      const { contracts, errors, cutoff } = await fetchList(opts);
      if (contracts.length === 0) {
        const reason = errors[0] || 'nenhum contrato no período';
        throw new Error(`Não foi possível obter contratos do Portal BASE (${reason}). Os dados anteriores foram mantidos.`);
      }
      const dates = contracts.map(c => c.dataPublicacao).filter(Boolean).sort();
      store.setLiveContracts(contracts, {
        label: 'Portal BASE (base.gov.pt), em tempo real',
        url: BASE_ORIGIN,
        procedure: 'Ajustes diretos',
        syncedAt: new Date().toISOString(),
        periodFrom: dates[0] || cutoff,
        periodTo: dates[dates.length - 1] || null,
        days: opts.days,
        partial: errors.length > 0
      });
      const ids = opts.maxDetails > 0 ? pickDetailCandidates(contracts, opts.maxDetails) : [];
      const detail = ids.length ? await fetchDetails(ids, opts) : { errors: [] };
      const meta = store.getMeta();
      setState({
        running: false, phase: 'concluído', finishedAt: new Date().toISOString(),
        result: {
          contracts: meta.count, detailed: ids.length - detail.errors.length,
          listErrors: errors.slice(0, 5), detailErrors: detail.errors.slice(0, 5)
        }
      });
    } catch (err) {
      log.error?.('[liveSync]', err.message);
      setState({ running: false, phase: 'erro', finishedAt: new Date().toISOString(), error: err.message });
    } finally {
      current = null;
    }
    return state;
  }

  return {
    getStatus: () => state,
    /** Arranca em segundo plano; devolve logo o estado. */
    start(options = {}) {
      if (!current) current = run(options);
      return state;
    },
    /** Arranca e espera pelo fim (usado na Vercel, onde não há trabalho em segundo plano). */
    async runAndWait(options = {}) {
      if (!current) current = run(options);
      await current;
      return state;
    },
    /** Detalhe de um contrato, pedido ao portal quando a ficha é aberta. */
    async fetchOne(id) {
      const contract = store.getById(id);
      if (!contract) {
        const err = new Error('Contrato não encontrado.');
        err.status = 404;
        throw err;
      }
      if (!contract.baseId) return store.getAnalyzedById(id);
      if (!contract.detailed) {
        const detail = await client.getContractDetail(contract.baseId);
        store.updateContracts([mergeDetail(contract, detail)]);
      }
      return store.getAnalyzedById(id);
    }
  };
}
