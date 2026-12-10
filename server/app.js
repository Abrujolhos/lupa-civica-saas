import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { buildGraphFromContracts } from './services/graphEngine.js';
import { importContractsFile } from './adapters/baseOpenDataImporter.js';
import llmService from './services/llmService.js';
import { dossier, dossierEn } from './content/dossier.js';
import { createSettingsStore } from './services/settingsStore.js';
import { rateLimit } from './middleware/rateLimit.js';
import { createLiveSync, SYNC_DEFAULTS } from './services/liveSync.js';
import { createSnapshotSync } from './services/snapshotSync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuração do "ROI cívico" mostrado no dashboard (estimativa, não medição).
export const ROI_CONFIG = {
  hourlyRateEuro: 20,
  minutesSavedPerAudit: 120
};

const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || (process.env.VERCEL ? 4 : 200));
const DEFAULT_LIST_LIMIT = 500;
const DEFAULT_GRAPH_LIMIT = 300;

function byRiskDesc(a, b) {
  return b.riskScore - a.riskScore || (b.valorEuro || 0) - (a.valorEuro || 0);
}

export function createApp({
  store,
  settings = createSettingsStore(),
  serveFrontend = true,
  liveSync = createLiveSync({ store }),
  snapshotSync = createSnapshotSync({ store }),
  ready = null,
  demoMode = process.env.DEMO_MODE === '1',
  limits = { general: Number(process.env.RATE_LIMIT_PER_MIN || 300), heavy: Number(process.env.RATE_LIMIT_HEAVY_PER_MIN || 20) }
}) {
  const app = express();
  app.set('trust proxy', 1);
  const heavyLimit = rateLimit({ max: limits.heavy, name: 'pedidos de importação/IA' });
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 } });

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', rateLimit({ max: limits.general }));
  // Na Vercel, o primeiro pedido espera pelo carregamento inicial dos dados reais.
  if (ready) app.use('/api', (req, res, next) => { ready.then(() => next(), () => next()); });

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, demoMode, data: store.getMeta() });
  });

  // Lista de contratos analisados, ordenados por risco. ?limit=&risk=ELEVADO|MÉDIO|BAIXO&q=
  app.get('/api/contracts', (req, res) => {
    const limit = Math.min(Number(req.query.limit) || DEFAULT_LIST_LIMIT, 5000);
    const q = String(req.query.q || '').toLowerCase();
    let list = store.getSortedByRisk ? store.getSortedByRisk() : store.getAnalyzed();
    if (req.query.risk) list = list.filter(c => c.riskLevel === req.query.risk);
    if (q) {
      list = list.filter(c =>
        [c.adjudicante, c.adjudicatario, c.objecto, c.nifAdjudicante, c.nifAdjudicatario]
          .some(v => String(v || '').toLowerCase().includes(q)));
    }
    const sorted = store.getSortedByRisk ? list : [...list].sort(byRiskDesc);
    res.json({ total: sorted.length, count: Math.min(limit, sorted.length), contracts: sorted.slice(0, limit), data: store.getMeta() });
  });

  // Grafo entidade -> empresa. Com muitos dados, mostra os contratos de maior risco. ?limit=
  app.get('/api/graph', (req, res) => {
    const limit = Math.min(Number(req.query.limit) || DEFAULT_GRAPH_LIMIT, 3000);
    const top = (store.getSortedByRisk ? store.getSortedByRisk() : [...store.getAnalyzed()].sort(byRiskDesc)).slice(0, limit);
    res.json({ ...buildGraphFromContracts(top), contractsIncluded: top.length, totalContracts: store.getMeta().count });
  });

  app.get('/api/analytics', (req, res) => {
    const analyzed = store.getAnalyzed();
    const total = analyzed.length;
    const sum = list => list.reduce((acc, c) => acc + (Number(c.valorEuro) || 0), 0);
    const high = analyzed.filter(c => c.riskLevel === 'ELEVADO');
    const medium = analyzed.filter(c => c.riskLevel === 'MÉDIO');
    const low = analyzed.filter(c => c.riskLevel === 'BAIXO');

    const procedureBreakdown = {};
    const flagBreakdown = {};
    for (const c of analyzed) {
      const p = c.tipoProcedimento || 'Desconhecido';
      procedureBreakdown[p] = (procedureBreakdown[p] || 0) + 1;
      for (const f of c.flags) flagBreakdown[f.code] = (flagBreakdown[f.code] || 0) + 1;
    }

    const totalTimeSavedHours = Number(((total * ROI_CONFIG.minutesSavedPerAudit) / 60).toFixed(1));
    res.json({
      totalContracts: total,
      totalVolumeEuro: sum(analyzed),
      flaggedVolumeEuro: sum([...high, ...medium]),
      highRiskCount: high.length,
      mediumRiskCount: medium.length,
      lowRiskCount: low.length,
      highRiskRatio: total ? ((high.length / total) * 100).toFixed(1) : '0.0',
      procedureBreakdown,
      flagBreakdown,
      hourlyRateEuro: ROI_CONFIG.hourlyRateEuro,
      totalTimeSavedHours,
      totalMoneySavedEuro: Number((totalTimeSavedHours * ROI_CONFIG.hourlyRateEuro).toFixed(2)),
      usage: settings.getUsage(),
      data: store.getMeta()
    });
  });

  // Importar ficheiro de dados abertos (XLSX/CSV). Campo "file"; ?mode=replace|append
  app.post('/api/import', heavyLimit, upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Envie um ficheiro no campo "file" (XLSX ou CSV).' });
    try {
      const { contracts, skipped, columns } = await importContractsFile(req.file.buffer, req.file.originalname);
      if (columns.missingRequired.length) {
        return res.status(422).json({
          error: `Colunas obrigatórias não reconhecidas: ${columns.missingRequired.join(', ')}.`,
          recognized: Object.keys(columns.map),
          unrecognizedColumns: columns.unmapped
        });
      }
      if (contracts.length === 0) return res.status(422).json({ error: 'Nenhum contrato válido encontrado no ficheiro.', skipped });
      const meta = store.importContracts(contracts, { mode: req.query.mode === 'append' ? 'append' : 'replace' });
      settings.recordImport(contracts.length);
      res.json({ imported: contracts.length, skipped, recognized: Object.keys(columns.map), data: meta });
    } catch (err) {
      console.error('[import] Falha:', err);
      res.status(400).json({ error: `Não foi possível ler o ficheiro: ${err.message}` });
    }
  });

  // Recolha em tempo real do Portal BASE. Corpo: { days, maxContracts, maxDetails }.
  // Na Vercel (sem trabalho em segundo plano) espera pelo fim, com limites menores.
  app.post('/api/sync/base', heavyLimit, async (req, res) => {
    const body = req.body || {};
    const clamp = (v, def, max) => Math.max(0, Math.min(Number(v ?? def) || 0, max));
    const options = demoMode
      ? { days: clamp(body.days, 3, 7), maxContracts: clamp(body.maxContracts, 100, 150), maxDetails: clamp(body.maxDetails, 12, 20), concurrency: 4 }
      : {
          days: clamp(body.days, SYNC_DEFAULTS.days, 60),
          maxContracts: clamp(body.maxContracts, SYNC_DEFAULTS.maxContracts, 5000),
          maxDetails: clamp(body.maxDetails, SYNC_DEFAULTS.maxDetails, 1000)
        };
    if (demoMode || req.query.wait === '1') {
      const status = await liveSync.runAndWait(options);
      return res.status(status.error ? 502 : 200).json({ status, data: store.getMeta() });
    }
    res.status(202).json({ status: liveSync.start(options), data: store.getMeta() });
  });

  // Atualizar com o snapshot semanal dos dados oficiais (IMPIC / dados.gov.pt).
  app.post('/api/sync/oficial', heavyLimit, async (req, res) => {
    if (demoMode || req.query.wait === '1') {
      const status = await snapshotSync.runAndWait();
      return res.status(status.error ? 502 : 200).json({ status, data: store.getMeta() });
    }
    res.status(202).json({ status: snapshotSync.start(), data: store.getMeta() });
  });

  app.get('/api/sync/status', (req, res) => {
    res.json({ status: liveSync.getStatus(), official: snapshotSync.getStatus(), data: store.getMeta() });
  });

  // Detalhe de um contrato. Para contratos do Portal BASE ainda sem detalhe, pede-o ao portal.
  app.get('/api/contracts/:id', async (req, res) => {
    try {
      const contract = await liveSync.fetchOne(req.params.id);
      res.json({ contract });
    } catch (err) {
      const fallback = store.getAnalyzedById(req.params.id);
      if (err.status === 404 || !fallback) return res.status(err.status || 502).json({ error: err.message });
      res.json({ contract: fallback, warning: `Detalhe do Portal BASE indisponível: ${err.message}` });
    }
  });

  app.post('/api/data/reset', heavyLimit, (req, res) => {
    res.json({ data: store.resetToDemo() });
  });

  app.get('/api/ai/config', (req, res) => {
    res.json(llmService.getConfig());
  });

  app.post('/api/ai/config', (req, res) => {
    if (demoMode) return res.status(403).json({ error: 'Na demonstração pública a configuração de IA está desativada. Instale a app localmente para usar a sua chave.' });
    const { provider, apiKey, model, endpoint } = req.body || {};
    const update = { provider, model, endpoint };
    if (apiKey) update.apiKey = apiKey;
    llmService.updateConfig(update);
    settings.setAi(Object.fromEntries(Object.entries(update).filter(([, v]) => v !== undefined)));
    res.json({ success: true, config: llmService.getConfig() });
  });

  app.post('/api/ai/test', heavyLimit, async (req, res) => {
    if (demoMode) return res.status(403).json({ ok: false, reason: 'Desativado na demonstração pública.' });
    res.json(await llmService.testConnection());
  });

  app.post('/api/ai/analyze-contract', heavyLimit, async (req, res) => {
    try {
      const { contract, customPrompt, lang } = req.body || {};
      if (!contract) return res.status(400).json({ error: 'Dados do contrato em falta.' });
      const analysis = await llmService.analyzeContract(contract, customPrompt, lang === 'en' ? 'en' : 'pt');
      settings.recordAnalysis();
      res.json({ analysis });
    } catch (err) {
      console.error('Erro no endpoint de análise AI:', err);
      res.status(500).json({ error: 'Erro ao gerar análise com IA.' });
    }
  });

  app.get('/api/dossier', (req, res) => {
    res.json(req.query.lang === 'en' ? dossierEn : dossier);
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint não encontrado.' }));

  // Erros do multer (ficheiro demasiado grande, etc.)
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      return res.status(413).json({ error: `Ficheiro rejeitado: ${err.message} (máximo ${MAX_UPLOAD_MB} MB).` });
    }
    next(err);
  });

  const distDir = path.join(__dirname, '..', 'dist');
  if (serveFrontend && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }

  return app;
}
