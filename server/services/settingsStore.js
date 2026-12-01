/**
 * Definições e contadores de uso, guardados em data/settings.json (ignorado pelo git).
 * Guarda a configuração de IA feita na interface e KPIs de utilização da app.
 * A chave de IA fica só neste ficheiro local (permissões 0600) e nunca é devolvida pela API.
 */

import fs from 'fs';
import path from 'path';

const EMPTY = () => ({ ai: {}, usage: { imports: 0, contractsImported: 0, aiAnalyses: 0, lastImportAt: null, lastAnalysisAt: null } });

export function createSettingsStore({ file } = {}) {
  let data = EMPTY();
  if (file && fs.existsSync(file)) {
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      data = { ai: saved.ai || {}, usage: { ...EMPTY().usage, ...(saved.usage || {}) } };
    } catch (err) {
      console.warn(`[settings] Não foi possível ler ${file}: ${err.message}. A usar valores por defeito.`);
    }
  }

  function save() {
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(data, null, 2), { mode: 0o600 });
    } catch (err) {
      console.warn(`[settings] Não foi possível gravar ${file}: ${err.message}`);
    }
  }

  return {
    getAi: () => ({ ...data.ai }),
    setAi(ai) { data.ai = { ...data.ai, ...ai }; save(); },
    getUsage: () => ({ ...data.usage }),
    recordImport(count) {
      data.usage.imports += 1;
      data.usage.contractsImported += count;
      data.usage.lastImportAt = new Date().toISOString();
      save();
    },
    recordAnalysis() {
      data.usage.aiAnalyses += 1;
      data.usage.lastAnalysisAt = new Date().toISOString();
      save();
    }
  };
}
