import React, { useState, useEffect } from 'react';
import { Share2, Building, User, Mail, ShieldAlert, Filter, RefreshCw, ZoomIn } from 'lucide-react';
import { useI18n } from '../i18n';

export default function GraphViewTab({ graphData }) {
  const [selectedNode, setSelectedNode] = useState(null);
  const { t, locale } = useI18n();

  const nodes = graphData?.nodes || [];
  const links = graphData?.links || [];

  return (
    <div class="space-y-6">
      {/* Visual Header */}
      <div class="glass-card p-5 rounded-2xl flex items-center justify-between">
        <div>
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <Share2 class="w-5 h-5 text-trycompai-400" />
            {t('Visualizador de Redes de Influência em Grafo')}
          </h2>
          <p class="text-xs text-gray-400">{t('Navegue pelas conexões relacionais entre Organismos Públicos, Contratos Adjudicados e Empresas Vencedoras.')}</p>
        </div>

        <div class="flex items-center gap-2 text-xs font-mono text-indigo-300 bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800">
          <span>{t('{n} Nós Registados', { n: nodes.length })}</span> | <span>{t('{n} Conexões em Grafo', { n: links.length })}</span>
        </div>
      </div>

      {/* Canvas / Representação Gráfica Interativa */}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-card p-6 rounded-2xl lg:col-span-2 min-h-[500px] flex flex-col justify-between border border-slate-800 relative overflow-hidden bg-slate-950/60">
          <div class="absolute top-4 left-4 flex items-center gap-3 text-xs bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 z-10">
            <span class="flex items-center gap-1.5 text-blue-400 font-semibold">
              <span class="w-3 h-3 rounded-full bg-blue-500"></span> {t('Organismos Públicos')}
            </span>
            <span class="flex items-center gap-1.5 text-trycompai-400 font-semibold">
              <span class="w-3 h-3 rounded-full bg-trycompai-500"></span> {t('Empresas Adjudicatárias')}
            </span>
          </div>

          {/* Grelha de Grafos Interativos */}
          <div class="my-auto py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {nodes.map(node => {
              const isPublic = node.type === 'PUBLIC_BODY';
              const isSelected = selectedNode?.id === node.id;

              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  class={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected ? 'border-trycompai-500 bg-trycompai-600/20 shadow-lg shadow-trycompai-600/20 scale-105' :
                    isPublic ? 'border-blue-500/30 bg-blue-500/10 hover:border-blue-500' :
                    'border-trycompai-500/30 bg-trycompai-500/10 hover:border-trycompai-500'
                  }`}
                >
                  <div class="flex justify-between items-start mb-2">
                    <span class={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${isPublic ? 'bg-blue-500/20 text-blue-300' : 'bg-trycompai-500/20 text-trycompai-300'}`}>
                      {isPublic ? t('Organismo Público') : t('Empresa')}
                    </span>
                    <span class="text-[10px] font-mono text-gray-400">NIF {node.nif}</span>
                  </div>

                  <h4 class="font-bold text-white text-xs truncate">{node.name}</h4>
                  <p class="text-[11px] text-emerald-400 font-mono font-bold mt-2">
                    €{node.valTotal.toLocaleString(locale)} {t('({n} contratos)', { n: node.contractsCount })}
                  </p>
                </div>
              );
            })}
          </div>

          <p class="text-[11px] text-gray-500 text-center">{t('Clique em qualquer nó para inspecionar as ligações e detalhes do grafo.')}</p>
        </div>

        {/* Lateral de Inspeção do Nó Selecionado */}
        <div class="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
          <h3 class="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ZoomIn class="w-4 h-4 text-trycompai-400" />
            {t('Detalhes do Nó no Grafo')}
          </h3>

          {selectedNode ? (
            <div class="space-y-4 text-xs">
              <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1">
                <span class="text-gray-400 block text-[10px] uppercase font-bold">{t('Nome da Entidade:')}</span>
                <p class="font-bold text-white text-sm">{selectedNode.name}</p>
                <p class="font-mono text-indigo-300 text-xs">NIF: {selectedNode.nif}</p>
              </div>

              <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1">
                <span class="text-gray-400 block text-[10px] uppercase font-bold">{t('Volume Total Adjudicado:')}</span>
                <p class="font-mono text-emerald-400 font-extrabold text-base">€{selectedNode.valTotal.toLocaleString(locale)}</p>
                <p class="text-gray-400">{t('{n} contratos associados', { n: selectedNode.contractsCount })}</p>
              </div>

              {selectedNode.creationDate && (
                <div class="bg-slate-900 p-4 rounded-xl border border-slate-800">
                  <span class="text-gray-400 block text-[10px] uppercase font-bold">{t('Data de Constituição:')}</span>
                  <p class="font-semibold text-white mt-1">{selectedNode.creationDate}</p>
                </div>
              )}
            </div>
          ) : (
            <div class="p-8 text-center text-gray-500 font-sans text-xs">
              {t('Selecione um nó no grafo para inspecionar os detalhes e conexões relacionais.')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
