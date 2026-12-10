/**
 * Motor de Red Flags - Lupa Cívica
 *
 * Calcula um Índice de Risco Estatístico (0 a 100) por contrato a partir de
 * critérios objetivos e explicáveis. Cada alerta indica o critério, o valor
 * observado e o limiar usado. Um alerta NÃO é uma acusação: assinala um
 * padrão que merece verificação humana.
 *
 * Todos os limiares estão em DEFAULT_RULES_CONFIG e podem ser alterados por
 * chamada (ex.: testes, outros países, revisões do CCP).
 */

export const DEFAULT_RULES_CONFIG = {
  baseScore: 10,
  // Limite do ajuste direto (regime geral do CCP) por tipo de contrato, em euros,
  // antes da revisão do CCP (DL n.º 177/2026).
  directAwardLimits: {
    empreitada: 30000,
    default: 20000
  },
  // Limites após a revisão do CCP (DL n.º 177/2026, em vigor desde 2026-10-01):
  // 75 000 € em bens, serviços e restantes contratos; 150 000 € em empreitadas.
  directAwardLimits2026: {
    empreitada: 150000,
    default: 75000
  },
  ccp2026StartDate: '2026-10-01',
  // Faixa "imediatamente abaixo do limite": valor >= limite * nearLimitRatio e < limite.
  nearLimitRatio: 0.95,
  // Empresa constituída há poucos dias quando celebra o contrato.
  recentCompanyMaxDays: 60,
  // Janela (em anos económicos, incluindo o atual) para o acumulado entre o mesmo par.
  cumulativeWindowYears: 3,
  weights: {
    EMP_RECENTE: 45,
    FRACIONAMENTO_LIMITE: 35,
    RECORRENCIA_AJUSTES: 20,
    ACUMULADO_ACIMA_LIMITE: 30
  },
  levels: {
    high: 70,
    medium: 40
  }
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function isDirectAward(contract) {
  return String(contract.tipoProcedimento || '').toLowerCase().includes('ajuste');
}

/**
 * Regime aplicável: 'ccp2026' se o portal indicar o DL 177/2026; 'anterior' se indicar
 * outro diploma; sem essa informação, decide pela data de celebração (aproximação:
 * procedimentos iniciados antes de 2026-10-01 seguem as regras antigas).
 */
export function regimeFor(contract, config = DEFAULT_RULES_CONFIG) {
  const regime = String(contract.regime || '');
  if (/177\/2026/.test(regime)) return 'ccp2026';
  if (regime) return 'anterior';
  const date = String(contract.dataCelebracao || '');
  return date && date >= (config.ccp2026StartDate || '9999') ? 'ccp2026' : 'anterior';
}

export function directAwardLimitFor(contract, config = DEFAULT_RULES_CONFIG) {
  const type = String(contract.tipoContrato || contract.objecto || '').toLowerCase();
  const limits = regimeFor(contract, config) === 'ccp2026' && config.directAwardLimits2026
    ? config.directAwardLimits2026
    : config.directAwardLimits;
  return type.includes('empreitada') ? limits.empreitada : limits.default;
}

function pairKeyOf(c) {
  return c.pairKey || `${c.nifAdjudicante}_${c.nifAdjudicatario}`;
}

function yearOf(contract) {
  const d = new Date(contract.dataCelebracao);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear();
}

function cpvDivision(contract) {
  const match = String(contract.cpv || '').match(/^(\d{2})/);
  return match ? match[1] : null;
}

function formatEuroEn(value) {
  return `€${Number(value || 0).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;
}

function formatEuro(value) {
  return `€${Number(value || 0).toLocaleString('pt-PT', { maximumFractionDigits: 2 })}`;
}

function mergeConfig(overrides = {}) {
  return {
    ...DEFAULT_RULES_CONFIG,
    ...overrides,
    directAwardLimits: { ...DEFAULT_RULES_CONFIG.directAwardLimits, ...(overrides.directAwardLimits || {}) },
    directAwardLimits2026: { ...DEFAULT_RULES_CONFIG.directAwardLimits2026, ...(overrides.directAwardLimits2026 || {}) },
    weights: { ...DEFAULT_RULES_CONFIG.weights, ...(overrides.weights || {}) },
    levels: { ...DEFAULT_RULES_CONFIG.levels, ...(overrides.levels || {}) }
  };
}

/**
 * @param {Array<object>} contracts contratos normalizados (ver docs/ARCHITECTURE.md)
 * @param {object} [overrides] alterações a DEFAULT_RULES_CONFIG
 * @returns {Array<object>} contratos com riskScore, riskLevel e flags
 */
export function analyzeContractRedFlags(contracts, overrides = {}) {
  const config = mergeConfig(overrides);

  // Ajustes diretos agrupados por par adjudicante/adjudicatário.
  const directAwardsByPair = new Map();
  for (const c of contracts) {
    if (!isDirectAward(c)) continue;
    const key = pairKeyOf(c);
    if (!directAwardsByPair.has(key)) directAwardsByPair.set(key, []);
    directAwardsByPair.get(key).push(c);
  }

  // Janelas do acumulado: listas do par ordenadas por data, com somas acumuladas,
  // para responder a cada contrato em O(log n) (dados reais têm pares com milhares de contratos).
  const windowLists = new Map();
  function sortedListFor(pairKey, division) {
    const key = `${pairKey}#${division ?? '*'}`;
    if (windowLists.has(key)) return windowLists.get(key);
    const items = (directAwardsByPair.get(pairKey) || [])
      .filter(o => yearOf(o) !== null)
      .filter(o => {
        if (division === null) return true;
        const od = cpvDivision(o);
        return od === null || od === division;
      })
      .map(o => ({ date: String(o.dataCelebracao).slice(0, 10), value: Number(o.valorEuro) || 0 }))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const prefix = [0];
    for (const it of items) prefix.push(prefix[prefix.length - 1] + it.value);
    const list = { dates: items.map(i => i.date), prefix };
    windowLists.set(key, list);
    return list;
  }
  const lowerBound = (arr, x) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < x) lo = m + 1; else hi = m; } return lo; };
  const upperBound = (arr, x) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= x) lo = m + 1; else hi = m; } return lo; };
  function cumulativeWindow(c, year, division) {
    const { dates, prefix } = sortedListFor(pairKeyOf(c), division);
    const from = lowerBound(dates, `${year - config.cumulativeWindowYears + 1}-01-01`);
    const to = upperBound(dates, String(c.dataCelebracao).slice(0, 10));
    const count = Math.max(0, to - from);
    return { count, sum: count ? prefix[to] - prefix[from] : 0 };
  }

  return contracts.map(c => {
    let riskScore = config.baseScore;
    const flags = [];
    const value = Number(c.valorEuro) || 0;
    const direct = isDirectAward(c);

    // Critério 1: empresa constituída pouco antes da celebração.
    if (c.dataConstituicaoEmpresa && c.dataCelebracao) {
      const diffDays = Math.floor((new Date(c.dataCelebracao) - new Date(c.dataConstituicaoEmpresa)) / DAY_MS);
      if (diffDays >= 0 && diffDays <= config.recentCompanyMaxDays) {
        riskScore += config.weights.EMP_RECENTE;
        flags.push({
          code: 'EMP_RECENTE',
          severity: 'HIGH',
          title: 'Empresa Recém-Criada',
          desc: `A empresa foi constituída ${diffDays} dias antes da celebração do contrato de ${formatEuro(value)} (limiar: ${config.recentCompanyMaxDays} dias).`,
          titleEn: 'Newly Created Company',
          descEn: `The company was incorporated ${diffDays} days before signing this ${formatEuroEn(value)} contract (threshold: ${config.recentCompanyMaxDays} days).`
        });
      }
    }

    // Critério 2: ajuste direto com valor imediatamente abaixo do limite legal.
    if (direct) {
      const limit = directAwardLimitFor(c, config);
      if (value >= limit * config.nearLimitRatio && value < limit) {
        riskScore += config.weights.FRACIONAMENTO_LIMITE;
        flags.push({
          code: 'FRACIONAMENTO_LIMITE',
          severity: 'MEDIUM',
          title: 'Valor Próximo do Limite Legal de Ajuste Direto',
          desc: `Contrato de ${formatEuro(value)}, a ${formatEuro(limit - value)} do limite de ${formatEuro(limit)} para ajuste direto (${regimeFor(c, config) === 'ccp2026' ? 'CCP revisto, DL 177/2026' : 'CCP antes da revisão de 2026'}).`,
          titleEn: 'Value Just Below the Direct-Award Legal Limit',
          descEn: `A ${formatEuroEn(value)} contract, ${formatEuroEn(limit - value)} below the ${formatEuroEn(limit)} legal limit for direct awards (${regimeFor(c, config) === 'ccp2026' ? 'revised Public Procurement Code, Decree-Law 177/2026' : 'Public Procurement Code before the 2026 revision'}).`
        });
      }
    }

    const pairHistory = direct ? directAwardsByPair.get(pairKeyOf(c)) || [] : [];

    // Critério 3: vários ajustes diretos entre a mesma entidade e a mesma empresa.
    if (direct && pairHistory.length > 1) {
      riskScore += config.weights.RECORRENCIA_AJUSTES;
      flags.push({
        code: 'RECORRENCIA_AJUSTES',
        severity: 'MEDIUM',
        title: 'Recorrência de Ajustes Diretos',
        desc: `Existem ${pairHistory.length} contratos por ajuste direto entre esta entidade e esta empresa nos dados carregados.`,
        titleEn: 'Repeated Direct Awards',
        descEn: `There are ${pairHistory.length} direct-award contracts between this public body and this company in the loaded data.`
      });
    }

    // Critério 4: acumulado de ajustes diretos (mesmo par, mesma divisão CPV quando conhecida)
    // no ano do contrato e nos anos anteriores da janela, igual ou superior ao limite.
    // Indicador inspirado na regra de limitação de convites (art. 113.º do CCP); não substitui análise jurídica.
    const year = yearOf(c);
    if (direct && year !== null && pairHistory.length > 1) {
      const division = cpvDivision(c);
      const window = cumulativeWindow(c, year, division);
      const { count: windowCount, sum: cumulative } = window;
      const limit = directAwardLimitFor(c, config);
      if (windowCount > 1 && cumulative >= limit) {
        riskScore += config.weights.ACUMULADO_ACIMA_LIMITE;
        flags.push({
          code: 'ACUMULADO_ACIMA_LIMITE',
          severity: 'HIGH',
          title: 'Acumulado de Ajustes Diretos Acima do Limite',
          desc: `Somando ${windowCount} ajustes diretos entre este par (${year - config.cumulativeWindowYears + 1}–${year}${division ? `, CPV ${division}` : ''}), o acumulado é ${formatEuro(cumulative)}, acima do limite de ${formatEuro(limit)}.`,
          titleEn: 'Cumulative Direct Awards Above the Limit',
          descEn: `Adding up ${windowCount} direct awards between this pair (${year - config.cumulativeWindowYears + 1}–${year}${division ? `, CPV ${division}` : ''}), the total is ${formatEuroEn(cumulative)}, above the ${formatEuroEn(limit)} limit.`
        });
      }
    }

    const finalScore = Math.min(100, riskScore);
    let riskLevel = 'BAIXO';
    if (finalScore >= config.levels.high) riskLevel = 'ELEVADO';
    else if (finalScore >= config.levels.medium) riskLevel = 'MÉDIO';

    return { ...c, riskScore: finalScore, riskLevel, flags };
  });
}
