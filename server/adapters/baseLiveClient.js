/**
 * Cliente do Portal BASE (www.base.gov.pt), em tempo real.
 *
 * Usa o mesmo serviço que a página de pesquisa pública do portal usa
 * (POST /Base4/pt/resultados/), com pedidos espaçados, tempo limite e novas
 * tentativas. Não precisa de chave. Formato verificado em 2026-12-09:
 *
 *  - type=search_contratos: { total, items: [{ id, contracting, contracted,
 *    contractingProcedureType, objectBriefDescription, initialContractualPrice,
 *    publicationDate, signingDate, ccp }] }, ordenado por -publicationDate,
 *    no máximo 25 itens por página.
 *  - type=detail_contratos: contrato completo, com NIFs (contracting[],
 *    contracted[]), CPV, regime legal, fundamentação e documentos.
 *
 * O parâmetro "version" é lido da página de pesquisa (muda com as versões do
 * portal); se não for possível, usa BASE_API_VERSION ou o último conhecido.
 */

import { parseDate, parseEuro } from './baseOpenDataImporter.js';

export const BASE_ORIGIN = 'https://www.base.gov.pt';
const RESULTS_URL = `${BASE_ORIGIN}/Base4/pt/resultados/`;
const SEARCH_PAGE_URL = `${BASE_ORIGIN}/Base4/pt/pesquisa/?type=contratos`;
const KNOWN_VERSION = '158.0';
export const BASE_PAGE_SIZE = 25;
// Filtro da pesquisa pública que devolve ajustes diretos (verificado 2026-12-09).
export const DIRECT_AWARD_QUERY = 'tipo=1';

const USER_AGENT = 'LupaCivica/1.0 (+https://github.com/Abrujolhos/lupa-civica-saas)';

export function contractUrl(id) {
  return `${BASE_ORIGIN}/Base4/pt/detalhe/?type=contratos&id=${encodeURIComponent(id)}`;
}

/** Nome para comparar entidades: sem acentos, pontuação nem forma jurídica. */
export function normalizeName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(lda|limitada|unipessoal|sa|s a|e p e|epe|sociedade|soc)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createBaseLiveClient({
  fetchImpl = globalThis.fetch,
  timeoutMs = Number(process.env.BASE_TIMEOUT_MS || 45000),
  retries = 2,
  version = process.env.BASE_API_VERSION || null
} = {}) {
  let cachedVersion = version;

  async function request(url, init, { timeout = timeoutMs } = {}) {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        const res = await fetchImpl(url, { ...init, signal: controller.signal });
        const text = await res.text();
        if (res.status >= 500 || res.status === 429) throw new Error(`Portal BASE respondeu HTTP ${res.status}`);
        if (!res.ok) {
          const err = new Error(`Portal BASE respondeu HTTP ${res.status}`);
          err.fatal = true;
          throw err;
        }
        return text;
      } catch (err) {
        lastError = err.name === 'AbortError'
          ? new Error(`O Portal BASE não respondeu em ${Math.round(timeout / 1000)} s`)
          : err;
        if (err.fatal || attempt === retries) break;
        await sleep(1500 * (attempt + 1));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }

  async function getVersion() {
    if (cachedVersion) return cachedVersion;
    try {
      const html = await request(SEARCH_PAGE_URL, { headers: { 'User-Agent': USER_AGENT } }, { timeout: 20000 });
      const match = html.match(/version\s*[:=]\s*["']?(\d+(?:\.\d+)?)/);
      cachedVersion = match ? match[1] : KNOWN_VERSION;
    } catch {
      cachedVersion = KNOWN_VERSION;
    }
    return cachedVersion;
  }

  async function post(params) {
    const body = new URLSearchParams({ ...params, version: await getVersion() });
    const text = await request(RESULTS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        'User-Agent': USER_AGENT,
        Referer: SEARCH_PAGE_URL
      },
      body
    });
    const trimmed = text.trim();
    if (!trimmed) throw new Error('O Portal BASE devolveu uma resposta vazia');
    try {
      return JSON.parse(trimmed);
    } catch {
      throw new Error('O Portal BASE devolveu uma resposta que não é JSON (o formato pode ter mudado)');
    }
  }

  return {
    getVersion,
    /** Uma página de contratos, do mais recente para o mais antigo. */
    async searchContracts({ page = 0, size = BASE_PAGE_SIZE, query = DIRECT_AWARD_QUERY } = {}) {
      const json = await post({ type: 'search_contratos', query, sort: '-publicationDate', page: String(page), size: String(size) });
      return { total: Number(json.total) || 0, items: Array.isArray(json.items) ? json.items : [] };
    },
    async getContractDetail(id) {
      return post({ type: 'detail_contratos', id: String(id) });
    }
  };
}

/** Item da lista de pesquisa -> contrato normalizado (sem NIFs nem CPV). */
export function normalizeListItem(item) {
  const adjudicante = String(item.contracting || '').trim();
  const adjudicatario = String(item.contracted || '').trim();
  return {
    id: `BASE-${item.id}`,
    baseId: item.id,
    objecto: String(item.objectBriefDescription || '').trim(),
    tipoContrato: '',
    tipoProcedimento: String(item.contractingProcedureType || '').trim(),
    adjudicante,
    nifAdjudicante: adjudicante,
    adjudicatario,
    nifAdjudicatario: adjudicatario,
    pairKey: `${normalizeName(adjudicante)}|${normalizeName(adjudicatario)}`,
    valorEuro: parseEuro(item.initialContractualPrice),
    dataCelebracao: parseDate(item.signingDate) || parseDate(item.publicationDate),
    dataPublicacao: parseDate(item.publicationDate),
    cpv: '',
    distrito: '',
    fundamentacao: '',
    url: contractUrl(item.id),
    source: 'base.gov.pt',
    detailed: false
  };
}

function joinEntities(list) {
  return (Array.isArray(list) ? list : []).map(e => String(e.description || '').trim()).filter(Boolean);
}

/** Junta o detalhe do portal ao contrato normalizado. */
export function mergeDetail(contract, detail) {
  if (!detail || typeof detail !== 'object') return contract;
  const contracting = Array.isArray(detail.contracting) ? detail.contracting : [];
  const contracted = Array.isArray(detail.contracted) ? detail.contracted : [];
  const cpvCode = String(detail.cpvs || detail.cpvsCode || '').trim();
  const cpvName = String(detail.cpvsDesignation || '').trim();
  return {
    ...contract,
    objecto: String(detail.description || contract.objecto || '').trim(),
    tipoContrato: Array.isArray(detail.contractTypes)
      ? detail.contractTypes.map(t => t.description || t).join(', ')
      : String(detail.contractTypes || contract.tipoContrato || ''),
    tipoProcedimento: String(detail.contractingProcedureType || contract.tipoProcedimento || ''),
    nifAdjudicante: contracting[0]?.nif ? String(contracting[0].nif) : contract.nifAdjudicante,
    nifAdjudicatario: contracted[0]?.nif ? String(contracted[0].nif) : contract.nifAdjudicatario,
    adjudicatarios: contracted.map(e => ({ nif: e.nif ? String(e.nif) : null, name: e.description })),
    concorrentes: joinEntities(detail.contestants),
    convidados: joinEntities(detail.invitees),
    valorEuro: detail.initialContractualPrice ? parseEuro(detail.initialContractualPrice) : contract.valorEuro,
    precoBaseEuro: detail.estimatedBasePrice ? parseEuro(detail.estimatedBasePrice) : null,
    dataCelebracao: parseDate(detail.signingDate) || contract.dataCelebracao,
    cpv: [cpvCode, cpvName].filter(Boolean).join(' - '),
    distrito: String(detail.executionPlace || '').trim(),
    prazoExecucao: detail.executionDeadline || null,
    fundamentacao: [detail.contractFundamentationType, detail.directAwardFundamentationType].filter(Boolean).join(' · '),
    regime: String(detail.regime || '').trim(),
    documentos: (Array.isArray(detail.documents) ? detail.documents : []).length,
    detailed: true
  };
}
