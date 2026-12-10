import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  BarChart3, Share2, FileSpreadsheet, Award, Command, ShieldCheck, 
  Bot, Settings, Search, RefreshCw, Cpu, Check, X, AlertTriangle, Upload, Database
} from 'lucide-react';

import DashboardTab from './components/DashboardTab';
import GraphViewTab from './components/GraphViewTab';
import ContractsTab from './components/ContractsTab';
import DossierTab from './components/DossierTab';
import CommandMenu from './components/CommandMenu';
import { useI18n, LangSwitch } from './i18n';

export default function App() {
  const { t, lang, locale } = useI18n();
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'graph', 'contracts', 'dossier'
  const [isCommandMenuOpen, setIsCommandMenuOpen] = useState(false);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // State da Configuração de IA (API First por Defeito)
  const [aiConfig, setAiConfig] = useState({
    provider: 'groq',
    model: 'llama-3.1-70b-versatile',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    apiKey: '',
    hasApiKey: false
  });
  const [saveStatus, setSaveStatus] = useState('');

  // Dados analisados (contratos, métricas, grafo)
  const [contracts, setContracts] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [dataMeta, setDataMeta] = useState({ source: 'loading', count: 0 });
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [importStatus, setImportStatus] = useState('');
  const fileInputRef = useRef(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [c, a, g] = await Promise.all([
        fetch('/api/contracts').then(r => r.json()),
        fetch('/api/analytics').then(r => r.json()),
        fetch('/api/graph').then(r => r.json())
      ]);
      setContracts(c.contracts || []);
      setAnalytics(a || {});
      setGraphData(g || { nodes: [], links: [] });
      setDataMeta(a.data || { source: 'demo', count: 0 });
      setLoadError('');
    } catch (err) {
      setLoadError(t('Não foi possível ligar ao servidor (npm run dev:server).'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportStatus(t('A importar {name}...', { name: file.name }));
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch('/api/import', { method: 'POST', body: form });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setImportStatus(t('{n} contratos importados{skipped}.', { n: body.imported, skipped: body.skipped ? t(' ({n} linhas ignoradas)', { n: body.skipped }) : '' }));
      await loadData();
    } catch (err) {
      setImportStatus(t('Erro na importação: {msg}', { msg: err.message }));
    }
  };

  // Recolha em tempo real do Portal BASE
  const [syncState, setSyncState] = useState(null);
  const syncTimer = useRef(null);

  const describeSync = (st) => {
    if (!st) return '';
    if (st.phase === 'a descarregar') return t('A descarregar os dados oficiais (IMPIC / dados.gov.pt): {mb} MB...', { mb: ((st.bytes || 0) / 1e6).toFixed(1) });
    if (st.phase === 'a ler') return t('A ler os contratos...');
    if (st.phase === 'a analisar') return t('A calcular os indicadores de risco em {n} contratos...', { n: (st.contracts || 0).toLocaleString(locale) });
    if (st.phase === 'concluído' && st.result?.precomputed) return t('Dados oficiais atualizados: {n} contratos, versão processada a {date}.', { n: st.result.contracts.toLocaleString(locale), date: new Date(st.result.generatedAt).toLocaleString(locale) });
    if (st.phase === 'concluído' && st.result?.seconds !== undefined) return t('Dados oficiais atualizados: {n} contratos analisados em {s} s.', { n: st.result.contracts.toLocaleString(locale), s: st.result.seconds });
    if (st.phase === 'lista') return t('A recolher do Portal BASE: {n} contratos (página {p})...', { n: st.fetched || 0, p: st.pagesDone || 0 });
    if (st.phase === 'detalhe') return t('A obter detalhe dos contratos com indícios: {d}/{t}...', { d: st.detailsDone || 0, t: st.detailsPlanned || 0 });
    if (st.phase === 'a iniciar') return t('A ligar ao Portal BASE...');
    if (st.phase === 'erro') return t('Erro: {msg}', { msg: st.error });
    if (st.phase === 'concluído') return t('Recolha concluída: {n} contratos, {d} com detalhe.', { n: st.result?.contracts ?? 0, d: st.result?.detailed ?? 0 });
    return '';
  };

  const pollSync = useCallback(async () => {
    try {
      const body = await fetch('/api/sync/status').then(r => r.json());
      const st = body.official?.running || body.official?.phase !== 'idle' && !body.status?.running ? body.official : body.status;
      setSyncState(st);
      if (st?.running) {
        if (st.phase === 'detalhe') loadData();
        syncTimer.current = setTimeout(pollSync, 2500);
      } else {
        syncTimer.current = null;
        await loadData();
      }
    } catch {
      syncTimer.current = setTimeout(pollSync, 5000);
    }
  }, [loadData]);

  useEffect(() => {
    // Retomar o acompanhamento se uma recolha já estiver a correr (ex.: página recarregada).
    fetch('/api/sync/status').then(r => r.json()).then(b => { if (b.status?.running || b.official?.running) pollSync(); }).catch(() => {});
    return () => syncTimer.current && clearTimeout(syncTimer.current);
  }, [pollSync]);

  const handleSyncBase = async (days = 7) => {
    setImportStatus('');
    setSyncState({ running: true, phase: 'a iniciar' });
    try {
      const res = await fetch('/api/sync/base', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days })
      });
      const body = await res.json();
      setSyncState(body.status || { phase: 'erro', error: body.error || `HTTP ${res.status}` });
      if (res.status === 202) pollSync();
      else await loadData();
    } catch (err) {
      setSyncState({ phase: 'erro', error: err.message });
    }
  };

  const handleSyncOfficial = async () => {
    setImportStatus('');
    setSyncState({ running: true, phase: 'a descarregar', bytes: 0 });
    try {
      const res = await fetch('/api/sync/oficial', { method: 'POST' });
      const body = await res.json();
      setSyncState(body.status || { phase: 'erro', error: body.error || `HTTP ${res.status}` });
      if (res.status === 202) pollSync();
      else await loadData();
    } catch (err) {
      setSyncState({ phase: 'erro', error: err.message });
    }
  };

  const handleResetDemo = async () => {
    await fetch('/api/data/reset', { method: 'POST' });
    setImportStatus(t('Dados de demonstração repostos.'));
    await loadData();
  };

  // Carregar Configuração do LLM
  useEffect(() => {
    fetch('/api/ai/config')
      .then(res => res.json())
      .then(data => setAiConfig(data))
      .catch(err => console.warn('Servidor local backend indisponível ou a iniciar...'));
  }, []);

  // Atalho global de teclado Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandMenuOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [testStatus, setTestStatus] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then(h => setIsDemoMode(Boolean(h.demoMode))).catch(() => {});
  }, []);

  const saveAiConfig = async () => {
    const res = await fetch('/api/ai/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aiConfig)
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
    setAiConfig({ ...aiConfig, ...body.config, apiKey: '' });
    return body;
  };

  const handleSaveAiConfig = async (e) => {
    e.preventDefault();
    try {
      await saveAiConfig();
      setSaveStatus(t('Configuração gravada.'));
      setTimeout(() => { setSaveStatus(''); setIsAiSettingsOpen(false); }, 1200);
    } catch (err) {
      setSaveStatus(t('Erro ao gravar: {msg}', { msg: err.message }));
    }
  };

  const handleTestAi = async () => {
    setTestStatus({ loading: true });
    try {
      await saveAiConfig();
      const res = await fetch('/api/ai/test', { method: 'POST' });
      const body = await res.json();
      setTestStatus({ ok: Boolean(body.ok), reason: body.reason || body.error || `HTTP ${res.status}` });
    } catch (err) {
      setTestStatus({ ok: false, reason: err.message });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
        {/* Brand & Logo */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-indigo-600 p-0.5 shadow-lg shadow-emerald-950/50 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-lg text-slate-100 tracking-tight">LUPA CÍVICA</span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-md">
                PORTUGAL v2.5
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">{t('Public Procurement Risk & Network Graph Platform')}</p>
          </div>
        </div>

        {/* Center Nav Tabs */}
        <nav className="hidden md:flex items-center space-x-1 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800/80">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{t('Dashboard & ROI')}</span>
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'graph'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>{t('Grafo de Redes')}</span>
          </button>

          <button
            onClick={() => setActiveTab('contracts')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'contracts'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t('Contratos & Inspector')}</span>
          </button>

          <button
            onClick={() => setActiveTab('dossier')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'dossier'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>{t('Candidatura €75k')}</span>
          </button>
        </nav>

        {/* Right Action Menu */}
        <div className="flex items-center space-x-3">
          <LangSwitch />
          <button
            onClick={handleSyncOfficial}
            disabled={Boolean(syncState?.running)}
            className="flex items-center space-x-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 disabled:cursor-wait text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            title={t('Carregar a versão mais recente dos dados abertos oficiais de contratação pública (IMPIC / Portal BASE, via dados.gov.pt), atualizada todas as semanas')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncState?.running ? 'animate-spin' : ''}`} />
            <span>{syncState?.running ? t('A atualizar...') : t('Atualizar dados oficiais')}</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={handleImportFile} />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-2 bg-emerald-600/90 hover:bg-emerald-500 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            title={t('Importar ficheiro de contratos do Portal BASE / dados.gov.pt (XLSX ou CSV)')}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t('Importar dados')}</span>
          </button>

          {/* Quick AI Provider Status */}
          <button
            onClick={() => setIsAiSettingsOpen(true)}
            className="hidden sm:flex items-center space-x-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-3 py-1.5 rounded-lg text-xs transition-all text-slate-300"
            title={t('Configurar Modelo de Inteligência Artificial')}
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span className="capitalize text-slate-200 font-medium">API: {aiConfig.provider}</span>
            <Settings className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {/* Quick Command Menu Trigger */}
          <button
            onClick={() => setIsCommandMenuOpen(true)}
            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-mono border border-slate-700 transition-all shadow-sm"
          >
            <Command className="w-3.5 h-3.5 text-emerald-400" />
            <span>Ctrl + K</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
        <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border ${dataMeta.source === 'demo' ? 'border-amber-500/40 text-amber-300 bg-amber-500/10' : dataMeta.source === 'loading' ? 'border-slate-600 text-slate-300 bg-slate-800/40' : 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10'}`}>
            <Database className="w-3.5 h-3.5" />
            {dataMeta.source === 'loading'
              ? t('A carregar os dados oficiais (cerca de 200 mil contratos)...')
              : dataMeta.source === 'demo'
              ? t('Dados de demonstração (fictícios). Clique em "Atualizar dados oficiais" para carregar contratos reais.')
              : dataMeta.source === 'live' && dataMeta.sourceInfo
                ? <>
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {t('Dados reais: {n} {what} publicados no ', { n: dataMeta.count.toLocaleString(locale), what: t((dataMeta.sourceInfo.procedure || 'contratos').toLowerCase()) })}
                    <a href={dataMeta.sourceInfo.url} target="_blank" rel="noreferrer" className="underline">Portal BASE</a>
                    {t(' de {from} a {to}', { from: new Date(dataMeta.sourceInfo.periodFrom).toLocaleDateString(locale), to: dataMeta.sourceInfo.periodTo ? new Date(dataMeta.sourceInfo.periodTo).toLocaleDateString(locale) : t('hoje') })}
                    {dataMeta.sourceInfo.kind === 'snapshot'
                      ? t(' · dados abertos oficiais (IMPIC, dados.gov.pt), processados a {date} · atualização semanal', { date: new Date(dataMeta.sourceInfo.generatedAt || dataMeta.sourceInfo.syncedAt).toLocaleString(locale) })
                      : t(' · recolhidos às {date}', { date: new Date(dataMeta.sourceInfo.syncedAt).toLocaleString(locale) }) + (dataMeta.sourceInfo.partial ? t(' (recolha parcial)') : '')}
                  </>
                : t('{n} contratos importados', { n: dataMeta.count.toLocaleString(locale) }) + (dataMeta.importedAt ? t(' em {date}', { date: new Date(dataMeta.importedAt).toLocaleString(locale) }) : '')}
          </span>
          {syncState && syncState.phase !== 'idle' && (
            <span className={syncState.phase === 'erro' ? 'text-rose-300' : 'text-indigo-200'}>{describeSync(syncState)}</span>
          )}
          {dataMeta.source !== 'demo' && dataMeta.source !== 'loading' && (
            <button onClick={handleResetDemo} className="text-slate-400 hover:text-slate-200 underline">{t('Repor demonstração')}</button>
          )}
          {importStatus && <span className="text-slate-300">{importStatus}</span>}
        </div>

        {loadError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <AlertTriangle className="w-4 h-4" />
            <span>{loadError}</span>
            <button onClick={loadData} className="ml-auto flex items-center gap-1 underline"><RefreshCw className="w-3.5 h-3.5" />{t('Tentar novamente')}</button>
          </div>
        )}

        {isLoading && !loadError ? (
          <div className="flex items-center justify-center py-24 text-slate-400 text-sm gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> {t('A carregar dados...')}
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardTab analytics={analytics} contractsCount={contracts.length} />}
            {activeTab === 'graph' && <GraphViewTab graphData={graphData} />}
            {activeTab === 'contracts' && <ContractsTab contracts={contracts} />}
            {activeTab === 'dossier' && <DossierTab />}
          </>
        )}
      </main>

      {/* Footer Status Bar */}
      <footer className="border-t border-slate-800/80 bg-slate-900/60 px-6 py-3 text-xs text-slate-400 flex flex-col md:flex-row justify-between items-center gap-2">
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1.5 text-emerald-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
            <span>{loadError ? t('Servidor indisponível') : isDemoMode ? t('Demonstração pública') : t('Servidor local ativo')}</span>
          </span>
          <span className="text-slate-600">|</span>
          <span>{t('Fonte: dados abertos do Portal BASE (IMPIC, dados.gov.pt)')}</span>
          <span className="text-slate-600">|</span>
          <a href={lang === 'en' ? '/about.html' : '/sobre.html'} className="hover:text-slate-200 underline">{t('Sobre')}</a>
          <span className="text-slate-600">|</span>
          <a href="https://github.com/Abrujolhos/lupa-civica-saas/issues/new/choose" target="_blank" rel="noreferrer" className="hover:text-slate-200 underline">{t('Reportar problema ou sugestão')}</a>
        </div>
        <div className="flex items-center space-x-4 text-slate-500">
          <span>{t('Os alertas são indicadores estatísticos para verificação, não acusações.')}</span>
          <span>{t('by Hey.AI · código aberto (MIT)')}</span>
        </div>
      </footer>

      {/* Command Menu Modal */}
      {isCommandMenuOpen && (
        <CommandMenu
          isOpen={isCommandMenuOpen}
          onClose={() => setIsCommandMenuOpen(false)}
          contracts={contracts}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setIsCommandMenuOpen(false);
          }}
        />
      )}

      {/* LLM AI Configuration Modal */}
      {isAiSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative">
            <button
              onClick={() => setIsAiSettingsOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">{t('Configuração de API de Inteligência Artificial')}</h3>
                <p className="text-xs text-slate-400">{t('Insira a sua chave de API remota (Groq / OpenAI / Gemini / OpenRouter) ou selecione Ollama local.')}</p>
              </div>
            </div>

            <form onSubmit={handleSaveAiConfig} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">{t('Provedor de IA (Padrão API)')}</label>
                <select
                  value={aiConfig.provider}
                  onChange={(e) => setAiConfig({ ...aiConfig, provider: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="groq">{t('Groq Cloud API (Gratuito / Alta Velocidade - Padrão)')}</option>
                  <option value="openai">OpenAI / Compatible API (GPT-4o)</option>
                  <option value="openrouter">{t('OpenRouter API (Modelos Multi-Cloud)')}</option>
                  <option value="ollama">{t('Ollama Local (Opcional - Requer servidor Ollama ativo)')}</option>
                  <option value="fallback">{t('Motor Heurístico Local (Offline / Sem API)')}</option>
                </select>
              </div>

              {(aiConfig.provider === 'groq' || aiConfig.provider === 'openai' || aiConfig.provider === 'openrouter') && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">{t('Chave de API (API Key)')}</label>
                    <input
                      type="password"
                      value={aiConfig.apiKey || ''}
                      onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                      placeholder={t('Ex: gsk_... ou sk-...')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">{t('Modelo de IA')}</label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                      placeholder={t('llama-3.1-70b-versatile ou gpt-4o')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              {aiConfig.provider === 'ollama' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">{t('Endpoint do Ollama Local')}</label>
                    <input
                      type="text"
                      value={aiConfig.endpoint}
                      onChange={(e) => setAiConfig({ ...aiConfig, endpoint: e.target.value })}
                      placeholder="http://localhost:11434/api/generate"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">{t('Nome do Modelo Local')}</label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                      placeholder="llama3:latest"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              {isDemoMode && (
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-lg">
                  {t('Demonstração pública: a configuração de IA está desativada e a análise usa o motor heurístico local. Instale a app para usar a sua chave.')}
                </div>
              )}

              {aiConfig.hasApiKey && !aiConfig.apiKey && (
                <p className="text-[11px] text-slate-400">{t('Há uma chave guardada. Deixe o campo vazio para a manter.')}</p>
              )}

              {testStatus && (
                <div className={`p-2.5 text-xs rounded-lg border ${testStatus.loading ? 'border-slate-700 text-slate-300' : testStatus.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
                  {testStatus.loading ? t('A testar ligação...') : `${testStatus.ok ? 'OK' : t('Falhou')}: ${testStatus.reason}`}
                </div>
              )}

              {saveStatus && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-lg flex items-center space-x-2">
                  <Check className="w-4 h-4" />
                  <span>{saveStatus}</span>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAiSettingsOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                >
                  {t('Cancelar')}
                </button>
                <button
                  type="button"
                  onClick={handleTestAi}
                  disabled={isDemoMode || testStatus?.loading}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700"
                >
                  {t('Testar ligação')}
                </button>
                <button
                  type="submit"
                  disabled={isDemoMode}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-emerald-950/40"
                >
                  {t('Guardar Definições')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
