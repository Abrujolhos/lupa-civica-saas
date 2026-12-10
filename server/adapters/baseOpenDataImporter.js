/**
 * Importador de dados abertos de contratos públicos (Portal BASE / IMPIC).
 *
 * Aceita:
 *  - o ficheiro de contratos publicado pelo IMPIC em dados.gov.pt (XLSX ou CSV);
 *  - a exportação CSV da pesquisa de contratos em www.base.gov.pt.
 *
 * Os nomes de coluna variam entre fontes e anos, por isso o mapeamento é feito
 * por aliases normalizados (sem acentos, espaços ou maiúsculas). O resultado
 * diz sempre que colunas foram reconhecidas e quais faltam.
 */

import ExcelJS from 'exceljs';

// Campo interno -> nomes de coluna aceites (já normalizados por normalizeHeader).
export const COLUMN_ALIASES = {
  id: ['idcontrato', 'id', 'idcontratos', 'ncontrato', 'numerocontrato'],
  objecto: ['objectocontrato', 'objetocontrato', 'objetodocontrato', 'objectodocontrato', 'desccontrato', 'descricao', 'objeto', 'objecto'],
  tipoContrato: ['tipocontrato', 'tipodecontrato', 'tiposcontrato'],
  tipoProcedimento: ['tipoprocedimento', 'tipodeprocedimento', 'procedimento'],
  adjudicante: ['adjudicante', 'adjudicantes', 'entidadeadjudicante', 'entidadesadjudicantes'],
  nifAdjudicante: ['nifadjudicante', 'nifentidadeadjudicante'],
  adjudicatario: ['adjudicatario', 'adjudicatarios', 'entidadeadjudicataria', 'entidadesadjudicatarias'],
  nifAdjudicatario: ['nifadjudicatario', 'nifentidadeadjudicataria'],
  valorEuro: ['precocontratual', 'precocontratualeur', 'preco', 'valor', 'valorcontratual'],
  dataCelebracao: ['datacelebracaocontrato', 'datadecelebracaodocontrato', 'datacelebracao', 'datadecelebracao'],
  dataPublicacao: ['datapublicacao', 'datadepublicacao'],
  cpv: ['cpv', 'cpvs', 'codigocpv'],
  localExecucao: ['localexecucao', 'localdeexecucao', 'local'],
  fundamentacao: ['fundamentacao', 'fundamentacaoajustedireto'],
  fundamentacaoAjusteDireto: ['fundamentajustedireto'],
  regime: ['regime'],
  concorrentes: ['concorrentes'],
  precoBase: ['precobaseprocedimento'],
  pecas: ['linkpecasproc']
};

export const REQUIRED_FIELDS = ['adjudicante', 'adjudicatario', 'valorEuro', 'tipoProcedimento', 'dataCelebracao'];

export function normalizeHeader(header) {
  return String(header ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function buildColumnMap(headers) {
  const normalized = headers.map(normalizeHeader);
  const map = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const index = normalized.findIndex(h => aliases.includes(h));
    if (index !== -1) map[field] = index;
  }
  const missingRequired = REQUIRED_FIELDS.filter(f => !(f in map));
  const unmapped = headers.filter((_, i) => !Object.values(map).includes(i));
  return { map, missingRequired, unmapped };
}

/** "1.234,56 €" / "1234.56" / 1234.56 -> 1234.56 */
export function parseEuro(raw) {
  if (typeof raw === 'number') return raw;
  let s = String(raw ?? '').replace(/[€\s ]/g, '');
  if (!s) return 0;
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

/** Date | "2024-03-05" | "05-03-2024" | "05/03/2024" -> "2024-03-05" (ou null) */
export function parseDate(raw) {
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw.toISOString().slice(0, 10);
  // Data em número de série do Excel (dias desde 1899-12-30), como nos ficheiros do IMPIC.
  if (typeof raw === 'number' || /^\d{5}(\.\d+)?$/.test(String(raw).trim())) {
    const serial = Number(raw);
    if (serial > 20000 && serial < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000).toISOString().slice(0, 10);
    return null;
  }
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}

/**
 * "501306099 - Município de Lisboa" -> { nif: '501306099', name: 'Município de Lisboa' }
 * Campos com várias entidades (separadas por "|" ou ";") ficam com a primeira em
 * nif/name e todas em `all`.
 */
export function parseEntity(raw) {
  // Formato dos ficheiros do IMPIC: "nifEntContrato=503933813|descEntContrato=Nome|NUTsDesc=..."
  // (várias entidades: um bloco destes por entidade).
  if (/descEntContrato=/.test(String(raw ?? ''))) {
    const blocks = String(raw).split(/(?=nifEntContrato=)/).map(b => b.trim()).filter(Boolean);
    const all = blocks.map(block => {
      const fields = Object.fromEntries(block.split('|').map(kv => {
        const i = kv.indexOf('=');
        return i > 0 ? [kv.slice(0, i).trim(), kv.slice(i + 1).trim().replace(/[;,]$/, '')] : [kv.trim(), ''];
      }));
      const nif = /^\d{9}$/.test(fields.nifEntContrato || '') ? fields.nifEntContrato : null;
      return {
        nif, name: fields.descEntContrato || '', country: fields.codPaisEntContrato || null,
        region: fields.NUTsDesc || null, type: fields.tipoEntidade || null,
        sme: fields.adjudicatarioPME ? fields.adjudicatarioPME === 'Sim' : null
      };
    }).filter(e => e.name);
    return { ...(all[0] || { nif: null, name: '' }), all };
  }
  const parts = String(raw ?? '').split(/\s*[|;]\s*|\n/).map(p => p.trim()).filter(Boolean);
  const all = parts.map(part => {
    const m = part.match(/^(\d{9})\s*[-–]\s*(.+)$/) || part.match(/^(.+?)\s*\((\d{9})\)$/);
    if (!m) return { nif: null, name: part };
    return /^\d{9}$/.test(m[1]) ? { nif: m[1], name: m[2].trim() } : { nif: m[2], name: m[1].trim() };
  });
  return { ...(all[0] || { nif: null, name: '' }), all };
}

/** Parser CSV com aspas, separador detetado (";" ou ","). */
export function parseCsv(text) {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] || '';
  const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field); field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some(v => v !== '')) rows.push(row);
  return rows;
}

async function readXlsx(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  const rows = [];
  sheet.eachRow({ includeEmpty: false }, r => {
    const values = [];
    for (let i = 1; i <= sheet.columnCount; i++) {
      let v = r.getCell(i).value;
      if (v && typeof v === 'object' && !(v instanceof Date)) v = v.text ?? v.result ?? v.richText?.map(t => t.text).join('') ?? '';
      values.push(v ?? '');
    }
    rows.push(values);
  });
  return rows;
}

/** Uma linha (valores pela ordem dos cabeçalhos) -> contrato normalizado, ou null se inválida. */
export function rowToContract(row, columns, i, source = 'import') {
  const get = field => (field in columns.map ? row[columns.map[field]] : undefined);
  const adjudicante = parseEntity(get('adjudicante'));
  const adjudicatario = parseEntity(get('adjudicatario'));
  const dataCelebracao = parseDate(get('dataCelebracao'));
  const valorEuro = parseEuro(get('valorEuro'));
  if (!adjudicante.name || !adjudicatario.name || !dataCelebracao) return null;
  return {
    id: String(get('id') || `${source}-${i + 1}`),
    objecto: String(get('objecto') || '').trim(),
    tipoContrato: String(get('tipoContrato') || '').trim(),
    tipoProcedimento: String(get('tipoProcedimento') || '').trim(),
    adjudicante: adjudicante.name,
    nifAdjudicante: String(get('nifAdjudicante') || adjudicante.nif || adjudicante.name),
    adjudicatario: adjudicatario.name,
    nifAdjudicatario: String(get('nifAdjudicatario') || adjudicatario.nif || adjudicatario.name),
    adjudicatarios: adjudicatario.all,
    valorEuro,
    dataCelebracao,
    dataPublicacao: parseDate(get('dataPublicacao')),
    cpv: parseCpv(get('cpv')),
    distrito: String(adjudicante.region || get('localExecucao') || '').trim(),
    fundamentacao: [get('fundamentacao'), get('fundamentacaoAjusteDireto')].map(v => String(v || '').trim()).filter(Boolean).join(' · '),
    regime: String(get('regime') || '').trim(),
    tipoEntidade: adjudicante.type || '',
    pme: adjudicatario.sme ?? undefined,
    concorrentes: countEntities(get('concorrentes')),
    precoBaseEuro: get('precoBase') ? parseEuro(get('precoBase')) : undefined,
    pecas: String(get('pecas') || '').trim(),
    source
  };
}

function countEntities(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return undefined;
  const n = (s.match(/nifEntContrato=/g) || []).length;
  return n || s.split(/\s*[|;]\s*/).filter(Boolean).length;
}

/** "cpvID=48800000-6|cpvdescricao=Sistemas...|cpvValor=..." -> "48800000-6 - Sistemas..." */
export function parseCpv(raw) {
  const s = String(raw ?? '').trim();
  if (!/cpvID=/.test(s)) return s;
  const id = (s.match(/cpvID=([^|]+)/) || [])[1] || '';
  const desc = (s.match(/cpvdescricao=([^|]+)/) || [])[1] || '';
  return [id.trim(), desc.trim()].filter(Boolean).join(' - ');
}

export function rowsToContracts(rows, { source = 'import' } = {}) {
  if (rows.length === 0) {
    return { contracts: [], skipped: 0, columns: { map: {}, missingRequired: REQUIRED_FIELDS, unmapped: [] } };
  }
  const [headers, ...data] = rows;
  const columns = buildColumnMap(headers);
  if (columns.missingRequired.length) return { contracts: [], skipped: data.length, columns };

  const contracts = [];
  let skipped = 0;
  data.forEach((row, i) => {
    const c = rowToContract(row, columns, i, source);
    if (c) contracts.push(c); else skipped++;
  });

  return { contracts, skipped, columns };
}

/**
 * @param {Buffer} buffer conteúdo do ficheiro
 * @param {string} filename usado para detetar o formato
 */
export async function importContractsFile(buffer, filename = '') {
  const isXlsx = /\.xlsx$/i.test(filename);
  const rows = isXlsx ? await readXlsx(buffer) : parseCsv(buffer.toString('utf8'));
  return rowsToContracts(rows, { source: filename || 'import' });
}
