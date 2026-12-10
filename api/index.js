/**
 * Função serverless da demonstração pública (Vercel).
 * Modo demonstração: configuração de IA desativada (motor heurístico local),
 * importações guardadas só em /tmp da instância (temporárias) e uploads até 4 MB.
 */
import { createApp } from '../server/app.js';
import { createContractStore } from '../server/services/contractStore.js';
import { createSettingsStore } from '../server/services/settingsStore.js';
import llmService from '../server/services/llmService.js';
import { createSnapshotSync } from '../server/services/snapshotSync.js';

llmService.updateConfig({ provider: 'heuristic', apiKey: '' });

const store = createContractStore({ dataFile: '/tmp/lupa-civica/contracts.json' });
const settings = createSettingsStore({ file: '/tmp/lupa-civica/settings.json' });

// Dados reais por defeito: ao arrancar a instância, carrega o snapshot semanal
// dos dados oficiais (IMPIC / dados.gov.pt). Os pedidos esperam por este passo.
// Resumo pré-calculado (~3 mil contratos de maior risco + indicadores dos ~200 mil):
// a instância arranca em 1-2 s em vez de ~20 s.
const snapshotSync = createSnapshotSync({ store, summary: true, cacheFile: '/tmp/lupa-civica/summary.json.gz' });
const ready = store.getMeta().source === 'demo' ? snapshotSync.loadInitial() : Promise.resolve();

export default createApp({ store, settings, snapshotSync, ready, serveFrontend: false, demoMode: true });
