import React, { useState, useEffect } from 'react';
import { 
  FileText, ShieldCheck, Download, ExternalLink, Award, Euro, 
  Users, Landmark, Target, CheckCircle, HelpCircle, FileCode, Copy
} from 'lucide-react';
import { useI18n } from '../i18n';

export default function DossierTab() {
  const [dossier, setDossier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { t, lang, locale } = useI18n();

  useEffect(() => {
    fetch(`/api/dossier?lang=${lang}`)
      .then(res => res.json())
      .then(data => {
        setDossier(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Erro ao carregar Dossier:", err);
        setLoading(false);
      });
  }, [lang]);

  const handleCopyMarkdown = () => {
    if (!dossier) return;
    const text = `# DOSSIER DE CANDIDATURA A FINANCIAMENTO - LUPA CÍVICA PORTUGAL\n\n` +
      `## 1. Visão Geral\n${dossier.projectVision}\n\n` +
      `## 2. Orçamento Solicitado: €${dossier.fundingRequested?.toLocaleString('pt-PT')}\n\n` +
      `### Alocação de Orçamento:\n` +
      dossier.budgetAllocation?.map(b => `- ${b.category}: €${b.amount.toLocaleString('pt-PT')} (${b.desc})`).join('\n') +
      `\n\n## 3. Marcos de Execução (Milestones)\n` +
      dossier.milestones?.map(m => `- ${m.quarter}: ${m.goal} (Deliverable: ${m.deliverable})`).join('\n') +
      `\n\n## 4. Conformidade Legal & RGPD\n` +
      dossier.complianceFramework?.legalGrounds + '\n' +
      `Proteção Anti-Difamação: ${dossier.complianceFramework?.antiLibelShield}\n` +
      `Anonimização: ${dossier.complianceFramework?.anonymization}\n`;
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-emerald-400">
        <div className="animate-spin inline-block w-8 h-8 border-4 border-current border-t-transparent rounded-full mb-2"></div>
        <p>{t('A gerar Dossier de Financiamento & Pitch Deck...')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-6 relative overflow-hidden backdrop-blur-md">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Grant Application & Funding Kit 2026
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                {t('Pronto para Submissão')}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 mt-2">
              {t('Dossier de Candidatura a Fundos de Transparência & Impacto Cívico')}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {t('Documentação institucional estruturada para apoio financeiro (Fundação Calouste Gulbenkian, Luminate, EU Horizon Europe, Civitates).')}
            </p>
          </div>

          <button
            onClick={handleCopyMarkdown}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2.5 rounded-lg text-sm transition-all shadow-lg shadow-emerald-900/30 shrink-0"
          >
            {copied ? <CheckCircle className="w-4 h-4 text-emerald-200" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t('Copiado para Clipboard!') : t('Copiar Dossier Completo (Markdown)')}</span>
          </button>
        </div>
      </div>

      {/* Target Grants Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {dossier?.grantTargets?.map((grant, idx) => (
          <div key={idx} className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
              <span className="font-semibold text-slate-200">{grant.entity}</span>
              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-md text-[10px]">{grant.status}</span>
            </div>
            <h4 className="text-sm font-bold text-slate-100 mb-1">{grant.grantName}</h4>
            <div className="text-emerald-400 text-lg font-extrabold mb-1">€{grant.maxBudget.toLocaleString(locale)}</div>
            <p className="text-slate-400 text-xs">{grant.deadline}</p>
          </div>
        ))}
      </div>

      {/* Main Pitch & Budget Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Project Description & Milestones */}
        <div className="lg:col-span-2 space-y-6">
          {/* Executive Summary */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-6">
            <h3 className="text-lg font-bold text-slate-100 mb-3 flex items-center space-x-2">
              <Target className="w-5 h-5 text-emerald-400" />
              <span>{t('1. Resumo Executivo & Proposta de Valor')}</span>
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed mb-4">
              {dossier?.projectVision}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-900/60 p-4 rounded-lg border border-slate-800">
              <div className="text-center border-r border-slate-800 last:border-0">
                <div className="text-xs text-slate-400">{t('Público-Alvo')}</div>
                <div className="text-xs font-bold text-slate-200 mt-1">{t('Jornalistas & ONGs')}</div>
              </div>
              <div className="text-center border-r border-slate-800 last:border-0">
                <div className="text-xs text-slate-400">{t('Jurisdição Piloto')}</div>
                <div className="text-xs font-bold text-emerald-400 mt-1">Portugal (Portal BASE)</div>
              </div>
              <div className="text-center">
                <div className="text-xs text-slate-400">{t('Arquitetura')}</div>
                <div className="text-xs font-bold text-indigo-400 mt-1">100% Open Source / Local</div>
              </div>
            </div>
          </div>

          {/* Milestones Timeline */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-6">
            <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center space-x-2">
              <Award className="w-5 h-5 text-indigo-400" />
              <span>{t('2. Roadmap de Execução & Entregáveis (12 Meses)')}</span>
            </h3>
            <div className="space-y-4">
              {dossier?.milestones?.map((m, idx) => (
                <div key={idx} className="flex items-start space-x-4 p-3.5 bg-slate-900/40 rounded-lg border border-slate-800">
                  <div className="px-3 py-1 bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold rounded-md shrink-0">
                    {m.quarter}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-slate-200">{m.goal}</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      <span className="text-emerald-400 font-semibold">{t('Entregável Chave:')}</span> {m.deliverable}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Legal Compliance & Anti-Libel Shield */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-6">
            <h3 className="text-lg font-bold text-slate-100 mb-3 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span>{t('3. Enquadramento Legal, RGPD & Escudo Anti-Difamação')}</span>
            </h3>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                <span className="text-emerald-400 font-semibold text-xs uppercase tracking-wider block mb-1">{t('Fundamentação Jurídica (RGPD Art. 6º 1-f)')}</span>
                <p className="text-xs text-slate-300">{dossier?.complianceFramework?.legalGrounds}</p>
              </div>
              <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                <span className="text-indigo-400 font-semibold text-xs uppercase tracking-wider block mb-1">{t('Algoritmo de Risco vs Acusações')}</span>
                <p className="text-xs text-slate-300">{dossier?.complianceFramework?.antiLibelShield}</p>
              </div>
              <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                <span className="text-amber-400 font-semibold text-xs uppercase tracking-wider block mb-1">{t('Proteção de Dados Pessoais')}</span>
                <p className="text-xs text-slate-300">{dossier?.complianceFramework?.anonymization}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Budget breakdown */}
        <div className="space-y-6">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-6 sticky top-6">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-4 mb-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                <Euro className="w-5 h-5 text-emerald-400" />
                <span>{t('Orçamento Detalhado')}</span>
              </h3>
              <span className="text-xs text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/30">
                Total: €{dossier?.fundingRequested?.toLocaleString(locale)}
              </span>
            </div>

            <div className="space-y-3">
              {dossier?.budgetAllocation?.map((item, idx) => (
                <div key={idx} className="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-slate-200">{item.category}</span>
                    <span className="text-xs font-bold text-emerald-400">€{item.amount.toLocaleString(locale)}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-700/80">
              <button 
                onClick={handleCopyMarkdown}
                className="w-full flex justify-center items-center space-x-2 bg-slate-700 hover:bg-slate-600 text-slate-100 font-medium py-2.5 rounded-lg text-xs transition-all border border-slate-600"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>{t('Exportar Dossier PDF / Text')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
