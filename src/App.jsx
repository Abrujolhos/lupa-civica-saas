import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Share2, FileSpreadsheet, Award, Command, ShieldCheck, 
  Bot, Settings, Search, RefreshCw, Cpu, Check, X, AlertTriangle
} from 'lucide-react';

import DashboardTab from './components/DashboardTab';
import GraphViewTab from './components/GraphViewTab';
import ContractsTab from './components/ContractsTab';
import DossierTab from './components/DossierTab';
import CommandMenu from './components/CommandMenu';

export default function App() {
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

  // Carregar Configuração do LLM
  useEffect(() => {
    fetch('http://localhost:3001/api/ai/config')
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

  const handleSaveAiConfig = (e) => {
    e.preventDefault();
    fetch('http://localhost:3001/api/ai/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aiConfig)
    })
      .then(res => res.json())
      .then(data => {
        setSaveStatus('Configuração gravada com sucesso!');
        setTimeout(() => {
          setSaveStatus('');
          setIsAiSettingsOpen(false);
        }, 1500);
      })
      .catch(err => setSaveStatus('Erro ao gravar configuração.'));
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
            <p className="text-[11px] text-slate-400 font-mono">Public Procurement Risk & Network Graph Platform</p>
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
            <span>Dashboard & ROI</span>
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
            <span>Grafo de Redes</span>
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
            <span>Contratos & Inspector</span>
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
            <span>Candidatura €75k</span>
          </button>
        </nav>

        {/* Right Action Menu */}
        <div className="flex items-center space-x-3">
          {/* Quick AI Provider Status */}
          <button
            onClick={() => setIsAiSettingsOpen(true)}
            className="hidden sm:flex items-center space-x-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-3 py-1.5 rounded-lg text-xs transition-all text-slate-300"
            title="Configurar Modelo de Inteligência Artificial"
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
        {activeTab === 'dashboard' && <DashboardTab />}
        {activeTab === 'graph' && <GraphViewTab />}
        {activeTab === 'contracts' && <ContractsTab searchQuery={searchQuery} setSearchQuery={setSearchQuery} />}
        {activeTab === 'dossier' && <DossierTab />}
      </main>

      {/* Footer Status Bar */}
      <footer className="border-t border-slate-800/80 bg-slate-900/60 px-6 py-3 text-xs text-slate-400 flex flex-col md:flex-row justify-between items-center gap-2">
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1.5 text-emerald-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
            <span>Servidor Local Ativo (Porta 3001)</span>
          </span>
          <span className="text-slate-600">|</span>
          <span>Fonte: Portal BASE & Diário da República</span>
        </div>
        <div className="flex items-center space-x-4 text-slate-500">
          <span>Taxa Padrão Auditoria: <strong>€20/hora</strong></span>
          <span>100% Execução Local / Zero Leakage</span>
        </div>
      </footer>

      {/* Command Menu Modal */}
      {isCommandMenuOpen && (
        <CommandMenu
          isOpen={isCommandMenuOpen}
          onClose={() => setIsCommandMenuOpen(false)}
          onNavigate={(tab) => {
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
                <h3 className="text-lg font-bold text-slate-100">Configuração de API de Inteligência Artificial</h3>
                <p className="text-xs text-slate-400">Insira a sua chave de API remota (Groq / OpenAI / Gemini / OpenRouter) ou selecione Ollama local.</p>
              </div>
            </div>

            <form onSubmit={handleSaveAiConfig} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Provedor de IA (Padrão API)</label>
                <select
                  value={aiConfig.provider}
                  onChange={(e) => setAiConfig({ ...aiConfig, provider: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="groq">Groq Cloud API (Gratuito / Alta Velocidade - Padrão)</option>
                  <option value="openai">OpenAI / Compatible API (GPT-4o)</option>
                  <option value="openrouter">OpenRouter API (Modelos Multi-Cloud)</option>
                  <option value="ollama">Ollama Local (Opcional - Requer servidor Ollama ativo)</option>
                  <option value="fallback">Motor Heurístico Local (Offline / Sem API)</option>
                </select>
              </div>

              {(aiConfig.provider === 'groq' || aiConfig.provider === 'openai' || aiConfig.provider === 'openrouter') && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Chave de API (API Key)</label>
                    <input
                      type="password"
                      value={aiConfig.apiKey || ''}
                      onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                      placeholder="Ex: gsk_... ou sk-..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Modelo de IA</label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                      placeholder="llama-3.1-70b-versatile ou gpt-4o"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              {aiConfig.provider === 'ollama' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Endpoint do Ollama Local</label>
                    <input
                      type="text"
                      value={aiConfig.endpoint}
                      onChange={(e) => setAiConfig({ ...aiConfig, endpoint: e.target.value })}
                      placeholder="http://localhost:11434/api/generate"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Nome do Modelo Local</label>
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
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-emerald-950/40"
                >
                  Guardar Definições
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
