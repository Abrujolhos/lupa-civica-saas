import React from 'react';
import { ShieldAlert, Euro, Clock, TrendingUp, AlertTriangle, CheckCircle2, Search, FileSpreadsheet, Eye, Award } from 'lucide-react';
import { useI18n } from '../i18n';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const FLAG_TITLES = {
  FRACIONAMENTO_LIMITE: 'Valor Próximo do Limite Legal de Ajuste Direto',
  RECORRENCIA_AJUSTES: 'Recorrência de Ajustes Diretos',
  ACUMULADO_ACIMA_LIMITE: 'Acumulado de Ajustes Diretos Acima do Limite',
  EMP_RECENTE: 'Empresa Recém-Criada'
};

export default function DashboardTab({ analytics = {}, contractsCount = 0 }) {
  const { t, locale } = useI18n();
  const num = v => Number(v || 0).toLocaleString(locale);
  const chartData = [
    { name: t('Risco Elevado (70+)'), value: analytics.highRiskCount || 0, color: '#ef4444' },
    { name: t('Risco Médio (40-69)'), value: analytics.mediumRiskCount || 0, color: '#f59e0b' },
    { name: t('Risco Baixo (<40)'), value: analytics.lowRiskCount || 0, color: '#10b981' }
  ];

  const pieColors = ['#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#ef4444', '#64748b'];
  // Com dados reais (só ajustes diretos) o tipo de procedimento é quase sempre o mesmo:
  // mostra-se a distribuição por tipo de alerta, mais informativa.
  const procedures = Object.entries(analytics.procedureBreakdown || {});
  const useFlags = procedures.length <= 2 && Object.keys(analytics.flagBreakdown || {}).length > 0;
  const pieSource = useFlags
    ? Object.entries(analytics.flagBreakdown || {}).map(([code, v]) => [t(FLAG_TITLES[code] || code), v])
    : procedures.map(([name, v]) => [t(name), v]);
  const pieData = pieSource
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], i) => ({ name, value, color: pieColors[i % pieColors.length] }));

  return (
    <div class="space-y-6">
      {/* Top Banner Lupa Cívica */}
      <div class="glass-card rounded-2xl p-6 border-l-4 border-trycompai-600 relative overflow-hidden">
        <div class="absolute -right-10 -bottom-10 w-48 h-48 bg-trycompai-600/10 rounded-full blur-2xl pointer-events-none"></div>
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span class="bg-trycompai-600/20 text-trycompai-300 border border-trycompai-500/30 text-[10px] uppercase font-bold px-3 py-1 rounded-full">
              {t('Plataforma de Inteligência Cívica & Transparência Pública')}
            </span>
            <h2 class="text-2xl font-extrabold text-white mt-2">{t('Lupa Cívica SaaS Portugal')}</h2>
            <p class="text-sm text-gray-400 mt-1">
              {t('Motor de Auditoria em Grafo e Deteção de Alertas de Risco Estatístico (Red Flags) no Portal BASE e DRE.')}
            </p>
          </div>

          <div class="flex items-center gap-3">
            <div class="bg-slate-900/90 p-4 rounded-xl border border-slate-800 text-right">
              <p class="text-[11px] text-gray-400">{t('Volume Total Auditado')}</p>
              <p class="text-2xl font-black text-emerald-400">€{num(Math.round(analytics.totalVolumeEuro || 0))}</p>
            </div>
          </div>
        </div>
      </div>

      {/* PAINEL DE RETORNO FINANCEIRO & POUPANÇA CÍVICA (ROI) */}
      <div class="glass-card p-6 rounded-2xl border-l-4 border-amber-500 space-y-4 bg-amber-500/5">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-extrabold text-white flex items-center gap-2">
            <Euro class="w-6 h-6 text-amber-400" />
            {t('Cálculo de Eficiência & Poupança de Auditoria (ROI Cívico)')}
          </h3>
          <span class="text-xs font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full">
            {t('Taxa Média Portugal: €{rate}/hora', { rate: analytics.hourlyRateEuro || 20 })}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Horas Poupadas */}
          <div class="bg-slate-900/90 p-5 rounded-xl border border-slate-800 space-y-2">
            <div class="flex justify-between items-center text-xs text-gray-400">
              <span>{t('Horas de Auditoria Poupadas')}</span>
              <Clock class="w-4 h-4 text-indigo-400" />
            </div>
            <p class="text-3xl font-black text-white">{num(analytics.totalTimeSavedHours)}h</p>
            <p class="text-[11px] text-indigo-300">{t('Tempo economizado vs auditoria manual')}</p>
          </div>

          {/* Dinheiro Poupado em € */}
          <div class="bg-slate-900/90 p-5 rounded-xl border border-slate-800 space-y-2">
            <div class="flex justify-between items-center text-xs text-gray-400">
              <span>{t('Custo Economizado (€)')}</span>
              <Euro class="w-4 h-4 text-emerald-400" />
            </div>
            <p class="text-3xl font-black text-emerald-400">€{num(analytics.totalMoneySavedEuro)}</p>
            <p class="text-[11px] text-emerald-300/80">{t('Poupança em custos operacionais')}</p>
          </div>

          {/* Volume de Contratos Sinalizados */}
          <div class="bg-slate-900/90 p-5 rounded-xl border border-slate-800 space-y-2">
            <div class="flex justify-between items-center text-xs text-gray-400">
              <span>{t('Volume em Alerta (€)')}</span>
              <AlertTriangle class="w-4 h-4 text-rose-400" />
            </div>
            <p class="text-3xl font-black text-rose-400">€{num(Math.round(analytics.flaggedVolumeEuro || 0))}</p>
            <p class="text-[11px] text-rose-300">{t('Contratos com Red Flags ativas')}</p>
          </div>

          {/* Rácio de Risco Elevado */}
          <div class="bg-slate-900/90 p-5 rounded-xl border border-slate-800 space-y-2">
            <div class="flex justify-between items-center text-xs text-gray-400">
              <span>{t('Taxa de Risco Elevado')}</span>
              <TrendingUp class="w-4 h-4 text-trycompai-400" />
            </div>
            <p class="text-3xl font-black text-trycompai-400">{analytics.highRiskRatio || 0}%</p>
            <p class="text-[11px] text-trycompai-300">{t('Da amostragem de dados')}</p>
          </div>
        </div>
      </div>

      {/* Gráficos de Distribuição de Risco */}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-card p-6 rounded-2xl lg:col-span-2 space-y-4">
          <h3 class="text-lg font-bold text-white flex items-center gap-2">
            <ShieldAlert class="w-5 h-5 text-rose-400" />
            {t('Distribuição por Nível de Risco Estatístico (Red Flags)')}
          </h3>
          <div class="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#161F33', borderColor: '#2A3654', borderRadius: '12px', color: '#fff' }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div class="glass-card p-6 rounded-2xl space-y-4">
          <h3 class="text-lg font-bold text-white flex items-center gap-2">
            <PieChart class="w-5 h-5 text-indigo-400" />
            {useFlags ? t('Tipos de Alerta') : t('Tipos de Procedimento')}
          </h3>
          <div class="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`pie-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#161F33', borderColor: '#2A3654', borderRadius: '12px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul class="space-y-1 text-[11px]">
            {pieData.map(d => (
              <li key={d.name} class="flex items-center justify-between gap-2 text-gray-300">
                <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />{d.name}</span>
                <span class="font-mono text-gray-400">{num(d.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
          {/* KPIs de utilização da app */}
      <div class="glass-card rounded-2xl p-5">
        <h3 class="text-sm font-bold text-white mb-3">{t('Utilização da Lupa Cívica')}</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            [t('Importações feitas'), num(analytics.usage?.imports)],
            [t('Contratos importados'), num(analytics.usage?.contractsImported)],
            [t('Análises com IA'), num(analytics.usage?.aiAnalyses)],
            [t('Contratos com alertas'), num((analytics.highRiskCount || 0) + (analytics.mediumRiskCount || 0))]
          ].map(([label, value]) => (
            <div key={label} class="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <p class="text-gray-400">{label}</p>
              <p class="text-xl font-black text-white mt-1">{value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
