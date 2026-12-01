/**
 * Função serverless da demonstração pública (Vercel).
 * Modo demonstração: configuração de IA desativada (motor heurístico local),
 * importações guardadas só em /tmp da instância (temporárias) e uploads até 4 MB.
 */
import { createApp } from '../server/app.js';
import { createContractStore } from '../server/services/contractStore.js';
import { createSettingsStore } from '../server/services/settingsStore.js';
import llmService from '../server/services/llmService.js';

llmService.updateConfig({ provider: 'heuristic', apiKey: '' });

const store = createContractStore({ dataFile: '/tmp/lupa-civica/contracts.json' });
const settings = createSettingsStore({ file: '/tmp/lupa-civica/settings.json' });

export default createApp({ store, settings, serveFrontend: false, demoMode: true });
