import React, { useEffect, useState } from 'react';
import { Search, LayoutDashboard, Share2, ShieldAlert, FileText, Download, X } from 'lucide-react';
import { useI18n } from '../i18n';

export default function CommandMenu({ isOpen, onClose, onSelectTab, contracts = [] }) {
  const [query, setQuery] = useState('');
  const { t } = useI18n();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredContracts = query ? contracts.filter(c =>
    (c.adjudicante || '').toLowerCase().includes(query.toLowerCase()) ||
    (c.adjudicatario || '').toLowerCase().includes(query.toLowerCase()) ||
    (c.nifAdjudicatario || '').includes(query) ||
    (c.objecto || '').toLowerCase().includes(query.toLowerCase())
  ).slice(0, 5) : [];

  return (
    <div class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-20 px-4 animate-fade-in">
      <div class="glass-card border border-slate-700 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden text-gray-100 flex flex-col">
        <div class="p-4 border-b border-slate-800 flex items-center gap-3 bg-slate-900/90">
          <Search class="w-5 h-5 text-trycompai-400" />
          <input
            type="text"
            autoFocus
            placeholder={t('Pesquisar por NIF, Autarquia, Empresa ou Alerta (Ctrl+K)...')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            class="w-full bg-transparent text-sm text-white focus:outline-none placeholder-gray-500"
          />
          <button onClick={onClose} class="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-3 max-h-96 overflow-y-auto space-y-4 text-xs">
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-3">{t('Navegação Rápida')}</span>
            <div class="mt-1 space-y-1">
              {[
                { id: 'DASHBOARD', label: t('Painel Executivo & Métricas de Transparência'), icon: LayoutDashboard },
                { id: 'GRAPH', label: t('Visualizador de Redes de Influência em Grafo'), icon: Share2 },
                { id: 'CONTRACTS', label: t('Lista de Contratos & Análise de Red Flags'), icon: ShieldAlert },
                { id: 'DOSSIER', label: t('Dossiê de Financiamento & Pitch Deck (€75.000)'), icon: FileText }
              ].map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => { onSelectTab(item.id); onClose(); }}
                    class="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-trycompai-600/20 text-gray-300 hover:text-white transition-all text-left"
                  >
                    <Icon class="w-4 h-4 text-trycompai-400" />
                    <span class="font-medium text-sm">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredContracts.length > 0 && (
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-3">{t('Contratos Sinalizados Encontrados')}</span>
              <div class="mt-1 space-y-1">
                {filteredContracts.map((c, idx) => (
                  <div key={idx} class="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center">
                    <div>
                      <p class="font-bold text-white text-xs">{c.objecto}</p>
                      <p class="text-[11px] text-gray-400">{c.adjudicante} ➔ {c.adjudicatario}</p>
                    </div>
                    <span class={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      c.riskLevel === 'ELEVADO' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {t('Risco {s}/100', { s: c.riskScore })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
