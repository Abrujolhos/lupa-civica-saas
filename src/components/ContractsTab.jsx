import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, Download, AlertCircle, CheckCircle2, Clock, X, Code, LayoutGrid, List, FileSpreadsheet, ExternalLink, Bot, RefreshCw } from 'lucide-react';
import { JSONTree } from 'react-json-tree';
import { useI18n } from '../i18n';

// Formatação mínima do Markdown devolvido pela IA (títulos, listas, negrito, itálico).
function renderInline(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={`${keyPrefix}-${i}`} class="text-white">{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={`${keyPrefix}-${i}`} class="text-gray-400">{part.slice(1, -1)}</em>;
    return <span key={`${keyPrefix}-${i}`}>{part}</span>;
  });
}

function SimpleMarkdown({ text }) {
  return (
    <div class="space-y-1.5">
      {text.split('\n').map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} class="h-1" />;
        const heading = trimmed.match(/^#{1,6}\s+(.*)$/);
        if (heading) return <p key={i} class="font-bold text-white text-[13px] pt-1">{renderInline(heading[1], i)}</p>;
        const bullet = trimmed.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
        if (bullet) return <p key={i} class="pl-3">• {renderInline(bullet[1], i)}</p>;
        return <p key={i}>{renderInline(trimmed, i)}</p>;
      })}
    </div>
  );
}

export default function ContractsTab({ contracts = [] }) {
  const { t, lang, locale } = useI18n();
  const flagTitle = f => (lang === 'en' && f.titleEn) || f.title;
  const flagDesc = f => (lang === 'en' && f.descEn) || f.desc;
  const money = v => Number(v || 0).toLocaleString(locale);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('KANBAN'); // KANBAN | TABLE
  const [selectedContract, setSelectedContract] = useState(null);
  const [aiState, setAiState] = useState({ contractId: null, loading: false, text: '', error: '' });

  const [detailState, setDetailState] = useState({ loading: false, warning: '' });

  const openContract = async (contract) => {
    setSelectedContract(contract);
    setAiState({ contractId: null, loading: false, text: '', error: '' });
    setDetailState({ loading: false, warning: '' });
    // Contratos do Portal BASE sem detalhe: pedir NIF, CPV, regime e fundamentação ao portal.
    if (contract.baseId && !contract.detailed) {
      setDetailState({ loading: true, warning: '' });
      try {
        const res = await fetch(`/api/contracts/${encodeURIComponent(contract.id)}`);
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
        setSelectedContract(prev => (prev && prev.id === contract.id ? body.contract : prev));
        setDetailState({ loading: false, warning: body.warning || '' });
      } catch (err) {
        setDetailState({ loading: false, warning: t('Não foi possível obter o detalhe do Portal BASE: {msg}', { msg: err.message }) });
      }
    }
  };

  const euro = v => (lang === 'en'
    ? `€${Number(v || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `${Number(v || 0).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`);
  const ptDate = d => (d ? new Date(d).toLocaleDateString(locale) : '—');

  useEffect(() => {
    if (!selectedContract) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSelectedContract(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedContract]);

  const runAiAnalysis = async () => {
    const contract = selectedContract;
    setAiState({ contractId: contract.id, loading: true, text: '', error: '' });
    try {
      const res = await fetch('/api/ai/analyze-contract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contract, lang })
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setAiState({ contractId: contract.id, loading: false, text: body.analysis, error: '' });
    } catch (err) {
      setAiState({ contractId: contract.id, loading: false, text: '', error: err.message });
    }
  };

  const themeJSON = {
    scheme: 'monokai',
    author: 'wimer hazenberg (http://www.monokai.nl)',
    base00: '#0B0F19',
    base01: '#161F33',
    base02: '#2A3654',
    base03: '#75715E',
    base04: '#A59F85',
    base05: '#F8F8F2',
    base06: '#F8F8F2',
    base07: '#F9F8F5',
    base08: '#F92672',
    base09: '#FD971F',
    base0A: '#E6DB74',
    base0B: '#A6E22E',
    base0C: '#66D9EF',
    base0D: '#AE81FF',
    base0E: '#A6E22E',
    base0F: '#A6E22E'
  };

  const filteredContracts = contracts.filter(c => {
    const matchesSearch =
      (c.adjudicante || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.adjudicatario || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.nifAdjudicatario || '').includes(searchTerm) ||
      (c.nifAdjudicante || '').includes(searchTerm) ||
      (c.objecto || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (riskFilter === 'ALL') return matchesSearch;
    if (riskFilter === 'HIGH') return matchesSearch && c.riskLevel === 'ELEVADO';
    if (riskFilter === 'MEDIUM') return matchesSearch && c.riskLevel === 'MÉDIO';
    if (riskFilter === 'LOW') return matchesSearch && c.riskLevel === 'BAIXO';
    return matchesSearch;
  });

  const highRisk = filteredContracts.filter(c => c.riskLevel === 'ELEVADO');
  const mediumRisk = filteredContracts.filter(c => c.riskLevel === 'MÉDIO');
  const lowRisk = filteredContracts.filter(c => c.riskLevel === 'BAIXO');

  return (
    <div class="space-y-6">
      {/* Header & Filtros */}
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-card p-4 rounded-2xl">
        <div class="relative flex-1">
          <Search class="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
          <input
            type="text"
            placeholder={t('Pesquisar por NIF, Autarquia, Empresa ou Objeto do Contrato...')}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            class="w-full bg-slate-900 border border-slate-700 text-sm text-white pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-trycompai-500"
          />
        </div>

        <div class="flex items-center gap-3">
          <div class="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setViewMode('KANBAN')}
              class={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${viewMode === 'KANBAN' ? 'bg-trycompai-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              <LayoutGrid class="w-4 h-4" /> {t('Pipeline de Risco')}
            </button>
            <button
              onClick={() => setViewMode('TABLE')}
              class={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${viewMode === 'TABLE' ? 'bg-trycompai-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              <List class="w-4 h-4" /> {t('Tabela')}
            </button>
          </div>

          <select
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value)}
            class="bg-slate-900 border border-slate-700 text-sm text-gray-200 px-4 py-2.5 rounded-xl focus:outline-none focus:border-trycompai-500"
          >
            <option value="ALL">{t('Todos os Níveis de Risco')}</option>
            <option value="HIGH">{t('Risco Elevado (70+)')}</option>
            <option value="MEDIUM">{t('Risco Médio (40-69)')}</option>
            <option value="LOW">{t('Risco Baixo (<40)')}</option>
          </select>
        </div>
      </div>

      {/* Renderização Condicional: Pipeline Kanban de Risco vs Tabela */}
      {viewMode === 'KANBAN' ? (
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: t('Alerta Elevado (70+)'), items: highRisk, color: 'text-rose-400', border: 'border-rose-500/30', bg: 'bg-rose-500/10' },
            { title: t('Alerta Médio (40-69)'), items: mediumRisk, color: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
            { title: t('Sem Alerta Ativo (<40)'), items: lowRisk, color: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' }
          ].map((col, idx) => (
            <div key={idx} class="glass-card p-4 rounded-2xl border border-slate-800 space-y-4 flex flex-col h-[600px]">
              <div class={`p-3 rounded-xl border ${col.border} ${col.bg} flex items-center justify-between`}>
                <h3 class={`font-bold text-xs ${col.color}`}>{col.title}</h3>
                <span class="bg-slate-900 text-white text-xs font-bold px-2 py-0.5 rounded-full border border-slate-800">
                  {col.items.length}
                </span>
              </div>

              <div class="flex-1 overflow-y-auto space-y-3 pr-1">
                {col.items.map((c, cIdx) => (
                  <div
                    key={cIdx}
                    onClick={() => openContract(c)}
                    class="glass-card glass-card-hover p-4 rounded-xl cursor-pointer border border-slate-800 hover:border-trycompai-500 space-y-2.5 transition-all"
                  >
                    <div class="flex justify-between items-start">
                      <span class={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                        c.riskLevel === 'ELEVADO' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        c.riskLevel === 'MÉDIO' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {t('Risco {s}/100', { s: c.riskScore })}
                      </span>
                      <span class="text-[10px] font-mono text-gray-500">{c.dataCelebracao}</span>
                    </div>

                    <h4 class="font-bold text-white text-xs leading-snug line-clamp-2">{c.objecto}</h4>

                    <div class="text-[11px] text-gray-400 space-y-1 pt-1">
                      <p><strong class="text-gray-300">{t('Adjudicante:')}</strong> {c.adjudicante}</p>
                      <p><strong class="text-indigo-300">{t('Empresa:')}</strong> {c.adjudicatario}{/^\d{9}$/.test(c.nifAdjudicatario || '') ? ` (NIF ${c.nifAdjudicatario})` : ''}</p>
                    </div>

                    <div class="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                      <span class="font-mono font-bold text-emerald-400">€{money(c.valorEuro)}</span>
                      <span class="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-gray-400">{t(c.tipoProcedimento)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div class="glass-card rounded-2xl overflow-hidden border border-slate-800">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-gray-300">
              <thead class="bg-slate-900 text-xs uppercase font-bold text-gray-400 border-b border-slate-800">
                <tr>
                  <th class="px-6 py-4">{t('Procedimento / Objeto')}</th>
                  <th class="px-6 py-4">{t('Adjudicante (Organismo)')}</th>
                  <th class="px-6 py-4">{t('Adjudicatário (Empresa)')}</th>
                  <th class="px-6 py-4">{t('Valor (€)')}</th>
                  <th class="px-6 py-4">{t('Pontuação de Risco')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800">
                {filteredContracts.map((c, idx) => (
                  <tr key={idx} onClick={() => openContract(c)} class="hover:bg-slate-800/50 cursor-pointer transition-colors">
                    <td class="px-6 py-4">
                      <p class="font-bold text-white text-xs">{c.objecto}</p>
                      <p class="text-[11px] text-gray-400 font-mono">{t(c.tipoProcedimento)} - {c.dataCelebracao}</p>
                    </td>
                    <td class="px-6 py-4 text-xs">{c.adjudicante} (NIF {c.nifAdjudicante})</td>
                    <td class="px-6 py-4 text-xs font-semibold text-indigo-300">{c.adjudicatario} (NIF {c.nifAdjudicatario})</td>
                    <td class="px-6 py-4 font-mono font-bold text-emerald-400">€{money(c.valorEuro)}</td>
                    <td class="px-6 py-4">
                      <span class={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                        c.riskLevel === 'ELEVADO' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        c.riskLevel === 'MÉDIO' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {t('Risco {s}/100', { s: c.riskScore })} ({t(c.riskLevel)})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Drawer Slide-Over Lateral com Inspecionador JSON Tree */}
      {selectedContract && (
        <div class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end animate-fade-in" onClick={() => setSelectedContract(null)}>
          <div onClick={(e) => e.stopPropagation()} class="w-full max-w-xl glass-card border-l border-slate-700 h-full p-6 space-y-6 overflow-y-auto bg-[#161F33] text-white">
            <div class="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span class="text-xs uppercase font-bold tracking-wider text-trycompai-400">{t('Inspeção Detalhada do Contrato')}</span>
                <h3 class="text-lg font-bold text-white mt-1">{selectedContract.objecto}</h3>
              </div>
              <button onClick={() => setSelectedContract(null)} class="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-slate-800">
                <X class="w-5 h-5" />
              </button>
            </div>

            <div class="space-y-4 text-xs">
              {/* Ficha do contrato (dados da fonte) */}
              <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2">
                <div class="flex items-center justify-between gap-3">
                  <span class="font-bold text-white uppercase tracking-wider text-xs">{t('Ficha do contrato')}</span>
                  {selectedContract.url && (
                    <a href={selectedContract.url} target="_blank" rel="noreferrer" class="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-[11px]">
                      {t('Ver no Portal BASE')} <ExternalLink class="w-3 h-3" />
                    </a>
                  )}
                </div>
                {detailState.loading && <p class="text-[11px] text-indigo-200 flex items-center gap-1.5"><RefreshCw class="w-3 h-3 animate-spin" /> {t('A obter o detalhe no Portal BASE...')}</p>}
                {detailState.warning && <p class="text-[11px] text-amber-300">{detailState.warning}</p>}
                <dl class="grid grid-cols-3 gap-x-3 gap-y-1.5 text-[11px]">
                  <dt class="text-gray-400">{t('Entidade')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.adjudicante}{/^\d{9}$/.test(selectedContract.nifAdjudicante || '') ? ` (NIF ${selectedContract.nifAdjudicante})` : ''}</dd>
                  <dt class="text-gray-400">{t('Empresa')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.adjudicatario}{/^\d{9}$/.test(selectedContract.nifAdjudicatario || '') ? ` (NIF ${selectedContract.nifAdjudicatario})` : ''}</dd>
                  <dt class="text-gray-400">{t('Valor')}</dt><dd class="col-span-2 text-gray-100 font-semibold">{euro(selectedContract.valorEuro)}{selectedContract.precoBaseEuro ? ` · ${t('preço base')} ${euro(selectedContract.precoBaseEuro)}` : ''}</dd>
                  <dt class="text-gray-400">{t('Procedimento')}</dt><dd class="col-span-2 text-gray-100">{t(selectedContract.tipoProcedimento || '—')}{selectedContract.tipoContrato ? ` · ${selectedContract.tipoContrato.split(', ').map(x => t(x)).join(', ')}` : ''}</dd>
                  <dt class="text-gray-400">{t('Celebração')}</dt><dd class="col-span-2 text-gray-100">{ptDate(selectedContract.dataCelebracao)}{selectedContract.dataPublicacao ? ` · ${t('publicado')} ${ptDate(selectedContract.dataPublicacao)}` : ''}</dd>
                  {selectedContract.cpv && (<><dt class="text-gray-400">CPV</dt><dd class="col-span-2 text-gray-100">{selectedContract.cpv}</dd></>)}
                  {selectedContract.fundamentacao && (<><dt class="text-gray-400">{t('Fundamentação')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.fundamentacao}</dd></>)}
                  {selectedContract.regime && (<><dt class="text-gray-400">{t('Regime')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.regime}</dd></>)}
                  {Array.isArray(selectedContract.concorrentes) && selectedContract.concorrentes.length > 0 && (<><dt class="text-gray-400">{t('Concorrentes')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.concorrentes.length} ({selectedContract.concorrentes.slice(0, 3).join('; ')})</dd></>)}
                  {typeof selectedContract.concorrentes === 'number' && (<><dt class="text-gray-400">{t('Concorrentes')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.concorrentes}</dd></>)}
                  {selectedContract.tipoEntidade && (<><dt class="text-gray-400">{t('Tipo de entidade')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.tipoEntidade}</dd></>)}
                  {selectedContract.pme !== undefined && (<><dt class="text-gray-400">{t('PME')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.pme ? t('Sim') : t('Não')}</dd></>)}
                  {selectedContract.pecas && /^https?:/.test(selectedContract.pecas) && (<><dt class="text-gray-400">{t('Peças')}</dt><dd class="col-span-2"><a href={selectedContract.pecas} target="_blank" rel="noreferrer" class="text-indigo-300 underline">{t('Peças do procedimento')}</a></dd></>)}
                  {selectedContract.distrito && (<><dt class="text-gray-400">{t('Local')}</dt><dd class="col-span-2 text-gray-100">{selectedContract.distrito}</dd></>)}
                </dl>
              </div>

              {/* Pontuação de Risco & Alertas */}
              <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-white uppercase tracking-wider text-xs flex items-center gap-1.5">
                    <ShieldAlert class="w-4 h-4 text-rose-400" /> {t('Índice de Risco Estatístico')}
                  </span>
                  <span class="text-sm font-black text-rose-400">{selectedContract.riskScore} / 100</span>
                </div>

                {selectedContract.flags && selectedContract.flags.length > 0 ? (
                  <div class="space-y-2 pt-2 border-t border-slate-800">
                    {selectedContract.flags.map((flag, fIdx) => (
                      <div key={fIdx} class="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-1">
                        <p class="font-bold text-xs">{flagTitle(flag)}</p>
                        <p class="text-[11px] text-gray-300">{flagDesc(flag)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p class="text-emerald-400 text-[11px]">{t('Nenhum alerta estatístico ativado para este contrato.')}</p>
                )}
              </div>

              {/* Análise assistida por IA */}
              <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <span class="font-bold text-white uppercase tracking-wider text-xs flex items-center gap-1.5">
                    <Bot class="w-4 h-4 text-emerald-400" /> {t('Análise assistida por IA')}
                  </span>
                  <button
                    onClick={runAiAnalysis}
                    disabled={aiState.loading}
                    class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-slate-950 font-semibold text-xs"
                  >
                    {aiState.loading ? <RefreshCw class="w-3.5 h-3.5 animate-spin" /> : <Bot class="w-3.5 h-3.5" />}
                    {aiState.loading ? t('A analisar...') : (aiState.text ? t('Analisar de novo') : t('Analisar com IA'))}
                  </button>
                </div>
                <p class="text-[11px] text-gray-400">{t('Gera hipóteses de verificação e perguntas para pedir documentos à entidade. Não é uma conclusão: confirme sempre nos documentos originais.')}</p>
                {aiState.error && aiState.contractId === selectedContract.id && (
                  <p class="text-[11px] text-rose-300">{t('Erro: ')}{aiState.error}</p>
                )}
                {aiState.text && aiState.contractId === selectedContract.id && (
                  <div class="text-[12px] leading-relaxed text-gray-200 bg-slate-950 border border-slate-800 rounded-lg p-3 max-h-96 overflow-y-auto"><SimpleMarkdown text={aiState.text} /></div>
                )}
              </div>

              {/* Inspecionador Visual JSON Tree */}
              <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span class="font-bold text-indigo-400 font-mono text-xs flex items-center gap-1.5">
                    <Code class="w-4 h-4" /> {t('Inspecionador de Payload JSON (alexkuz/react-json-tree)')}
                  </span>
                </div>
                <div class="font-mono text-xs overflow-x-auto pt-2">
                  <JSONTree data={selectedContract} theme={themeJSON} invertTheme={false} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
