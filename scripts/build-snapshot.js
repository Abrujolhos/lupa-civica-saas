#!/usr/bin/env node
/**
 * Constrói o "snapshot" semanal de contratos reais a partir dos dados abertos
 * oficiais do IMPIC / Portal BASE publicados em dados.gov.pt.
 *
 *  1. Lê o catálogo do conjunto de dados (API do dados.gov.pt) e escolhe os
 *     ficheiros contratosAAAA.xlsx dos anos pedidos.
 *  2. Descarrega cada ficheiro (dezenas de MB) para disco.
 *  3. Lê o XLSX em streaming, normaliza cada linha (mesmo mapeamento de colunas
 *     do importador da app) e guarda os ajustes diretos.
 *  4. Escreve snapshot/contracts.json.gz e snapshot/meta.json.
 *
 * Corre todas as semanas no GitHub Actions (.github/workflows/dados-semanais.yml)
 * e pode correr localmente: npm run snapshot
 *
 * Variáveis: SNAPSHOT_YEARS (defeito: ano atual e anterior), SNAPSHOT_PROCEDURE
 * (ajuste | todos), SNAPSHOT_OUT (defeito: snapshot/), SNAPSHOT_MAX_ROWS (testes).
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import ExcelJS from 'exceljs';
import { buildColumnMap, rowToContract } from '../server/adapters/baseOpenDataImporter.js';
import { contractUrl } from '../server/adapters/baseLiveClient.js';
import { isDirectAward, analyzeContractRedFlags } from '../server/services/redFlagAnalyzer.js';
import { computeDataAnalytics } from '../server/services/analytics.js';

export const DATASET_ID = '66d72d488ca4b7cb2de28712'; // "Contratos Públicos - Portal Base - IMPIC - Contratos de 2012 a ..."
const API = 'https://dados.gov.pt/api/1/datasets';
const UA = 'LupaCivica/1.0 (+https://github.com/Abrujolhos/lupa-civica-saas)';

const thisYear = new Date().getUTCFullYear();
const YEARS = (process.env.SNAPSHOT_YEARS || `${thisYear},${thisYear - 1}`).split(',').map(s => s.trim()).filter(Boolean);
const PROCEDURE = process.env.SNAPSHOT_PROCEDURE || 'ajuste';
const OUT = process.env.SNAPSHOT_OUT || path.join(process.cwd(), 'snapshot');
const MAX_ROWS = Number(process.env.SNAPSHOT_MAX_ROWS || 0);
const TOP_N = Number(process.env.SNAPSHOT_TOP || 3000);
// Para testes: reconstruir só o resumo a partir de um contracts.json.gz já existente.
const FROM_FILE = process.env.SNAPSHOT_FROM_FILE || '';

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchRetry(url, { attempts = 5, ...init } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...(init.headers || {}) }, redirect: 'follow' });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} em ${url}`), { fatal: true });
      return res;
    } catch (err) {
      last = err;
      if (err.fatal) break;
      log(`  tentativa ${i + 1} falhou (${err.message}); nova tentativa...`);
      await sleep(5000 * (i + 1));
    }
  }
  throw last;
}

async function listResources() {
  const res = await fetchRetry(`${API}/${DATASET_ID}/`);
  const ds = await res.json();
  return {
    title: ds.title,
    page: ds.page || `https://dados.gov.pt/pt/datasets/${ds.slug || DATASET_ID}/`,
    resources: ds.resources.map(r => ({ title: r.title, url: r.url, format: r.format, size: r.filesize, lastModified: r.last_modified }))
  };
}

async function download(url, file) {
  const res = await fetchRetry(url);
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(file));
  return fs.statSync(file).size;
}

function cellValue(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v;
  if (typeof v === 'object') return v.text ?? v.result ?? v.richText?.map(t => t.text).join('') ?? '';
  return v;
}

async function parseXlsx(file, year, onContract) {
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(file, {
    sharedStrings: 'cache', hyperlinks: 'ignore', styles: 'ignore', worksheets: 'emit', entries: 'emit'
  });
  const stats = { rows: 0, kept: 0, skipped: 0, procedures: {} };
  let columns = null;
  for await (const worksheet of reader) {
    for await (const row of worksheet) {
      const values = (row.values || []).slice(1).map(cellValue);
      if (!columns) {
        columns = buildColumnMap(values.map(v => String(v)));
        log(`  colunas (${values.length}): ${values.join(' | ')}`);
        log(`  reconhecidas: ${JSON.stringify(columns.map)}`);
        if (columns.missingRequired.length) {
          throw new Error(`Colunas obrigatórias não reconhecidas em ${year}: ${columns.missingRequired.join(', ')}. Não mapeadas: ${columns.unmapped.join(' | ')}`);
        }
        continue;
      }
      stats.rows++;
      if (stats.rows <= 2) log(`  exemplo: ${JSON.stringify(values).slice(0, 600)}`);
      const c = rowToContract(values, columns, stats.rows, `impic-${year}`);
      if (!c) { stats.skipped++; continue; }
      stats.procedures[c.tipoProcedimento || '?'] = (stats.procedures[c.tipoProcedimento || '?'] || 0) + 1;
      if (PROCEDURE === 'ajuste' && !isDirectAward(c)) continue;
      stats.kept++;
      onContract(c);
      if (MAX_ROWS && stats.rows >= MAX_ROWS) return stats;
      if (stats.rows % 50000 === 0) log(`  ${stats.rows} linhas lidas, ${stats.kept} guardadas`);
    }
    break; // só a primeira folha
  }
  return stats;
}

/** Reduz o tamanho: retira campos vazios e o que é igual em todos. */
function compact(c) {
  const out = {};
  for (const [k, v] of Object.entries(c)) {
    if (v === '' || v === null || v === undefined) continue;
    if (k === 'adjudicatarios' && Array.isArray(v) && v.length <= 1) continue;
    if (k === 'nifAdjudicante' && v === c.adjudicante) continue;
    if (k === 'nifAdjudicatario' && v === c.adjudicatario) continue;
    out[k] = v;
  }
  if (/^\d+$/.test(String(c.id))) out.url = contractUrl(c.id);
  return out;
}

/** Resumo para a demonstração pública: indicadores de todos e os TOP_N contratos de maior risco. */
function writeSummary(meta, contracts) {
  const analyzed = analyzeContractRedFlags(contracts)
    .sort((a, b) => b.riskScore - a.riskScore || (b.valorEuro || 0) - (a.valorEuro || 0));
  const analytics = computeDataAnalytics(analyzed);
  const top = analyzed.slice(0, TOP_N);
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ meta: { ...meta, top: top.length }, analytics, top })), { level: 9 });
  fs.writeFileSync(path.join(OUT, 'summary.json.gz'), gz);
  log(`Resumo: ${top.length} contratos de maior risco, ${Math.round(gz.length / 1e3)} KB; ${analytics.highRiskCount} risco elevado, ${analytics.mediumRiskCount} médio`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  if (FROM_FILE) {
    const { meta, contracts } = JSON.parse(zlib.gunzipSync(fs.readFileSync(FROM_FILE)).toString('utf8'));
    writeSummary(meta, contracts);
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lupa-snapshot-'));
  log(`Catálogo dados.gov.pt (${DATASET_ID})...`);
  const catalog = await listResources();
  log(`  ${catalog.title}: ${catalog.resources.length} ficheiros`);

  const contracts = [];
  const used = [];
  const yearStats = {};
  for (const year of YEARS) {
    const resource = catalog.resources.find(r => r.title === `contratos${year}.xlsx`);
    if (!resource) { log(`  sem ficheiro para ${year}; ignorado`); continue; }
    const file = path.join(tmp, resource.title);
    log(`${year}: a descarregar ${resource.url} (${Math.round((resource.size || 0) / 1e6)} MB)...`);
    const bytes = await download(resource.url, file);
    log(`  descarregado: ${Math.round(bytes / 1e6)} MB. A ler...`);
    const stats = await parseXlsx(file, year, c => contracts.push(compact(c)));
    log(`  ${year}: ${stats.rows} linhas, ${stats.kept} ajustes diretos guardados, ${stats.skipped} ignoradas`);
    yearStats[year] = stats;
    used.push({ ...resource, year });
    fs.rmSync(file, { force: true });
  }
  if (!contracts.length) throw new Error('Nenhum contrato recolhido.');

  const dates = contracts.map(c => c.dataPublicacao || c.dataCelebracao).filter(Boolean).sort();
  const meta = {
    generatedAt: new Date().toISOString(),
    label: 'Dados abertos oficiais do Portal BASE (IMPIC), via dados.gov.pt',
    url: catalog.page,
    procedure: PROCEDURE === 'ajuste' ? 'Ajustes diretos' : 'Contratos',
    years: YEARS,
    periodFrom: dates[0],
    periodTo: dates[dates.length - 1],
    count: contracts.length,
    resources: used.map(r => ({ title: r.title, url: r.url, lastModified: r.lastModified, year: r.year })),
    yearStats
  };
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ meta, contracts })), { level: 9 });
  fs.writeFileSync(path.join(OUT, 'contracts.json.gz'), gz);
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 2));
  writeSummary(meta, contracts);
  log(`Snapshot: ${contracts.length} contratos, ${Math.round(gz.length / 1e6)} MB comprimido, ${meta.periodFrom} a ${meta.periodTo}`);
}

main().catch(err => {
  console.error('ERRO:', err.message);
  process.exit(1);
});
