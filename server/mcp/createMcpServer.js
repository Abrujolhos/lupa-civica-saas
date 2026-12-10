/**
 * Servidor MCP do Lupa Cívica: expõe os mesmos dados e regras da API REST
 * (mesmo contractStore e redFlagAnalyzer) como ferramentas para assistentes de IA.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { DEFAULT_RULES_CONFIG } from '../services/redFlagAnalyzer.js';

const RISK_LEVELS = ['ELEVADO', 'MÉDIO', 'BAIXO'];
const asText = data => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });

function summarize(c) {
  return {
    id: c.id, objecto: c.objecto, adjudicante: c.adjudicante, nifAdjudicante: c.nifAdjudicante,
    adjudicatario: c.adjudicatario, nifAdjudicatario: c.nifAdjudicatario, valorEuro: c.valorEuro,
    tipoProcedimento: c.tipoProcedimento, dataCelebracao: c.dataCelebracao, cpv: c.cpv,
    riskScore: c.riskScore, riskLevel: c.riskLevel, url: c.url || null,
    flags: c.flags.map(f => ({ code: f.code, title: f.title, desc: f.desc }))
  };
}

export function createMcpServer({ store, liveSync = null, version = '0.1.0' }) {
  const server = new McpServer({ name: 'lupa-civica', version });

  if (liveSync) {
    server.registerTool('sync_portal_base', {
      title: 'Recolher dados reais do Portal BASE',
      description: 'Recolhe em tempo real os ajustes diretos publicados no Portal BASE nos últimos dias, com detalhe dos contratos com indícios. Demora alguns minutos.',
      inputSchema: {
        days: z.number().int().min(1).max(60).optional().describe('Dias para trás (defeito 7)'),
        maxContracts: z.number().int().min(25).max(5000).optional().describe('Máximo de contratos (defeito 1000)')
      }
    }, async ({ days, maxContracts }) => {
      const status = await liveSync.runAndWait({ ...(days ? { days } : {}), ...(maxContracts ? { maxContracts } : {}) });
      return asText({ status, data: store.getMeta() });
    });
  }

  server.registerTool('search_contracts', {
    title: 'Pesquisar contratos',
    description: 'Pesquisa contratos públicos carregados, ordenados por índice de risco. Os alertas são indicadores para verificação, não acusações.',
    inputSchema: {
      query: z.string().optional().describe('Texto ou NIF a procurar em entidade, empresa ou objeto'),
      risk: z.enum(RISK_LEVELS).optional().describe('Filtrar por nível de risco'),
      limit: z.number().int().min(1).max(200).optional().describe('Máximo de resultados (defeito 20)')
    }
  }, async ({ query, risk, limit = 20 }) => {
    const q = String(query || '').toLowerCase();
    let list = store.getAnalyzed();
    if (risk) list = list.filter(c => c.riskLevel === risk);
    if (q) list = list.filter(c => [c.adjudicante, c.adjudicatario, c.objecto, c.nifAdjudicante, c.nifAdjudicatario].some(v => String(v || '').toLowerCase().includes(q)));
    const sorted = [...list].sort((a, b) => b.riskScore - a.riskScore || b.valorEuro - a.valorEuro);
    return asText({ total: sorted.length, data: store.getMeta(), contracts: sorted.slice(0, limit).map(summarize) });
  });

  server.registerTool('get_entity_profile', {
    title: 'Perfil de entidade ou empresa',
    description: 'Resumo por NIF: contratos como adjudicante e como adjudicatário, valores, procedimentos e alertas.',
    inputSchema: { nif: z.string().min(3).describe('NIF da entidade pública ou da empresa') }
  }, async ({ nif }) => {
    const all = store.getAnalyzed();
    const asBuyer = all.filter(c => c.nifAdjudicante === nif);
    const asSupplier = all.filter(c => c.nifAdjudicatario === nif);
    const total = list => list.reduce((s, c) => s + (Number(c.valorEuro) || 0), 0);
    const byProcedure = list => list.reduce((acc, c) => { acc[c.tipoProcedimento] = (acc[c.tipoProcedimento] || 0) + 1; return acc; }, {});
    const counterparts = (list, field) => Object.entries(list.reduce((acc, c) => { acc[c[field]] = (acc[c[field]] || 0) + (Number(c.valorEuro) || 0); return acc; }, {}))
      .sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, valorEuro]) => ({ name, valorEuro }));
    if (!asBuyer.length && !asSupplier.length) return asText({ nif, found: false, message: 'NIF não encontrado nos dados carregados.' });
    return asText({
      nif, found: true,
      name: asBuyer[0]?.adjudicante || asSupplier[0]?.adjudicatario,
      asBuyer: { contracts: asBuyer.length, valorEuro: total(asBuyer), procedures: byProcedure(asBuyer), topSuppliers: counterparts(asBuyer, 'adjudicatario') },
      asSupplier: { contracts: asSupplier.length, valorEuro: total(asSupplier), procedures: byProcedure(asSupplier), topBuyers: counterparts(asSupplier, 'adjudicante') },
      flaggedContracts: [...asBuyer, ...asSupplier].filter(c => c.flags.length).slice(0, 20).map(summarize)
    });
  });

  server.registerTool('get_kpis', {
    title: 'KPIs',
    description: 'Totais, volumes, contratos por nível de risco, por procedimento e por tipo de alerta.',
    inputSchema: {}
  }, async () => {
    const all = store.getAnalyzed();
    const count = key => all.reduce((acc, c) => { acc[key(c)] = (acc[key(c)] || 0) + 1; return acc; }, {});
    const flags = {};
    for (const c of all) for (const f of c.flags) flags[f.code] = (flags[f.code] || 0) + 1;
    return asText({
      data: store.getMeta(),
      totalContracts: all.length,
      totalVolumeEuro: all.reduce((s, c) => s + (Number(c.valorEuro) || 0), 0),
      byRiskLevel: count(c => c.riskLevel),
      byProcedure: count(c => c.tipoProcedimento || 'Desconhecido'),
      byFlag: flags
    });
  });

  server.registerTool('list_rules', {
    title: 'Regras de alerta',
    description: 'Regras de alerta, limiares e pesos em uso, para explicar e reproduzir o índice de risco.',
    inputSchema: {}
  }, async () => asText({
    config: DEFAULT_RULES_CONFIG,
    rules: {
      FRACIONAMENTO_LIMITE: 'Ajuste direto com valor >= nearLimitRatio x limite e abaixo do limite (limites do CCP revisto pelo DL 177/2026 a partir de ccp2026StartDate)',
      RECORRENCIA_AJUSTES: 'Mais de um ajuste direto entre o mesmo adjudicante e adjudicatário',
      ACUMULADO_ACIMA_LIMITE: 'Acumulado de ajustes diretos do mesmo par (mesma divisão CPV) na janela de anos >= limite',
      EMP_RECENTE: 'Empresa constituída até recentCompanyMaxDays antes da celebração'
    },
    note: 'Indicadores para verificação, nunca acusações (docs/decisions/ADR-0001).'
  }));

  return server;
}
