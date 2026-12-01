/**
 * Armazenamento de contratos.
 *
 * Mantém os contratos em memória e persiste os importados em data/contracts.json
 * (pasta ignorada pelo git). Sem dados importados, usa o conjunto de demonstração.
 * A análise de red flags é calculada uma vez por alteração e guardada em cache.
 *
 * Plano: substituir por SQLite/Postgres (ver docs/PLANO.md, fase 1).
 */

import fs from 'fs';
import path from 'path';
import { getMockPortalBaseContracts } from '../adapters/portalBaseAdapter.js';
import { analyzeContractRedFlags } from './redFlagAnalyzer.js';

export function createContractStore({ dataFile } = {}) {
  let contracts = [];
  let source = 'demo';
  let importedAt = null;
  let analyzedCache = null;

  function setContracts(list, meta) {
    contracts = list;
    source = meta.source;
    importedAt = meta.importedAt || null;
    analyzedCache = null;
  }

  function loadFromDisk() {
    if (dataFile && fs.existsSync(dataFile)) {
      try {
        const saved = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        if (Array.isArray(saved.contracts) && saved.contracts.length) {
          setContracts(saved.contracts, { source: 'imported', importedAt: saved.importedAt });
          return;
        }
      } catch (err) {
        console.warn(`[contractStore] Não foi possível ler ${dataFile}: ${err.message}. A usar dados de demonstração.`);
      }
    }
    setContracts(getMockPortalBaseContracts(), { source: 'demo' });
  }

  function persist() {
    if (!dataFile) return;
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify({ importedAt, contracts }));
  }

  loadFromDisk();

  return {
    getRaw: () => contracts,
    getAnalyzed() {
      if (!analyzedCache) analyzedCache = analyzeContractRedFlags(contracts);
      return analyzedCache;
    },
    getMeta: () => ({ source, importedAt, count: contracts.length }),

    /** mode 'replace' substitui tudo; 'append' junta e remove duplicados por id. */
    importContracts(list, { mode = 'replace' } = {}) {
      let next = list;
      if (mode === 'append' && source === 'imported') {
        const byId = new Map(contracts.map(c => [c.id, c]));
        for (const c of list) byId.set(c.id, c);
        next = Array.from(byId.values());
      }
      setContracts(next, { source: 'imported', importedAt: new Date().toISOString() });
      persist();
      return this.getMeta();
    },

    resetToDemo() {
      if (dataFile && fs.existsSync(dataFile)) fs.rmSync(dataFile);
      setContracts(getMockPortalBaseContracts(), { source: 'demo' });
      return this.getMeta();
    }
  };
}
