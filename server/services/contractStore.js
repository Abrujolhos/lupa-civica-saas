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
  let sourceInfo = null;
  let analyzedCache = null;
  let sortedCache = null;
  let precomputedAnalytics = null;

  function setContracts(list, meta) {
    precomputedAnalytics = null;
    contracts = list;
    source = meta.source;
    importedAt = meta.importedAt || null;
    sourceInfo = meta.sourceInfo || null;
    analyzedCache = null;
    sortedCache = null;
  }

  function loadFromDisk() {
    if (dataFile && fs.existsSync(dataFile)) {
      try {
        const saved = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        if (Array.isArray(saved.contracts) && saved.contracts.length) {
          setContracts(saved.contracts, { source: saved.source || 'imported', importedAt: saved.importedAt, sourceInfo: saved.sourceInfo });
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
    fs.writeFileSync(dataFile, JSON.stringify({ source, importedAt, sourceInfo, contracts }));
  }

  loadFromDisk();

  return {
    getRaw: () => contracts,
    getAnalyzed() {
      if (!analyzedCache) analyzedCache = analyzeContractRedFlags(contracts);
      return analyzedCache;
    },
    /** Contratos analisados, do maior para o menor risco (em cache). */
    getSortedByRisk() {
      const analyzed = this.getAnalyzed();
      if (!sortedCache) sortedCache = [...analyzed].sort((a, b) => b.riskScore - a.riskScore || (b.valorEuro || 0) - (a.valorEuro || 0));
      return sortedCache;
    },
    getMeta: () => ({
      source, importedAt,
      count: precomputedAnalytics ? precomputedAnalytics.totalContracts : contracts.length,
      ...(precomputedAnalytics ? { loadedContracts: contracts.length, summary: true } : {}),
      ...(sourceInfo ? { sourceInfo } : {})
    }),
    getPrecomputedAnalytics: () => precomputedAnalytics,

    /**
     * Resumo pré-calculado pelo snapshot semanal: os contratos de maior risco já
     * analisados (por ordem) e os indicadores de todos os contratos. Usado na
     * demonstração pública para arrancar em segundos.
     */
    setPrecomputed(topAnalyzed, analytics, info) {
      setContracts(topAnalyzed, { source: 'live', importedAt: new Date().toISOString(), sourceInfo: info });
      analyzedCache = topAnalyzed;
      sortedCache = topAnalyzed;
      precomputedAnalytics = analytics;
      if (dataFile && fs.existsSync(dataFile)) fs.rmSync(dataFile);
      return this.getMeta();
    },
    getById: id => contracts.find(c => String(c.id) === String(id)) || null,
    getAnalyzedById(id) {
      return this.getAnalyzed().find(c => String(c.id) === String(id)) || null;
    },

    /**
     * Dados recolhidos em tempo real do Portal BASE. Substitui os dados atuais.
     * sourceInfo: { label, url, syncedAt, ... } mostrado na interface.
     */
    setLiveContracts(list, sourceInfo, { persist: shouldPersist = true } = {}) {
      setContracts(list, { source: 'live', importedAt: new Date().toISOString(), sourceInfo });
      if (shouldPersist) persist();
      else if (dataFile && fs.existsSync(dataFile)) fs.rmSync(dataFile); // o snapshot tem cache própria
      return this.getMeta();
    },

    /** Atualiza contratos existentes (ex.: detalhe obtido do portal). */
    updateContracts(updated) {
      const byId = new Map(updated.map(c => [String(c.id), c]));
      if (!byId.size) return 0;
      let changed = 0;
      contracts = contracts.map(c => {
        const next = byId.get(String(c.id));
        if (!next) return c;
        changed++;
        return next;
      });
      if (changed) {
        analyzedCache = null;
    sortedCache = null;
        persist();
      }
      return changed;
    },

    /** mode 'replace' substitui tudo; 'append' junta e remove duplicados por id. */
    importContracts(list, { mode = 'replace' } = {}) {
      let next = list;
      if (mode === 'append' && source !== 'demo') {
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
