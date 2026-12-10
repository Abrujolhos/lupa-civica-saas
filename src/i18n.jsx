/**
 * Português / English.
 *
 * As chaves são o próprio texto em português: t('Contratos') devolve o texto
 * em português ou a tradução inglesa de EN. Variáveis com {nome}:
 * t('{n} contratos', { n: 3 }). Idioma: ?lang=en|pt no endereço, depois a
 * escolha gravada no browser, depois o idioma do browser.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const EN = {
  // Navegação e topo
  'Dashboard & ROI': 'Dashboard & KPIs',
  'Grafo de Redes': 'Network Graph',
  'Contratos & Inspector': 'Contracts & Inspector',
  'Candidatura €75k': 'Funding €75k',
  'Atualizar dados oficiais': 'Refresh official data',
  'A atualizar...': 'Updating...',
  'Importar dados': 'Import data',
  'Carregar a versão mais recente dos dados abertos oficiais de contratação pública (IMPIC / Portal BASE, via dados.gov.pt), atualizada todas as semanas': 'Load the latest official open data on public procurement (IMPIC / Portal BASE, via dados.gov.pt), refreshed weekly',
  'Importar ficheiro de contratos do Portal BASE / dados.gov.pt (XLSX ou CSV)': 'Import a contracts file from Portal BASE / dados.gov.pt (XLSX or CSV)',
  'Configurar Modelo de Inteligência Artificial': 'Configure the AI model',
  'Public Procurement Risk & Network Graph Platform': 'Public Procurement Risk & Network Graph Platform',

  // Faixa da fonte de dados e estados
  'Dados de demonstração (fictícios). Clique em "Atualizar dados oficiais" para carregar contratos reais.': 'Demo data (fictitious). Click "Refresh official data" to load real contracts.',
  'Dados reais: {n} {what} publicados no ': 'Real data: {n} {what} published on ',
  'ajustes diretos': 'direct awards',
  'contratos': 'contracts',
  ' de {from} a {to}': ' from {from} to {to}',
  'hoje': 'today',
  ' · dados abertos oficiais (IMPIC, dados.gov.pt), processados a {date} · atualização semanal': ' · official open data (IMPIC, dados.gov.pt), processed on {date} · weekly refresh',
  ' · recolhidos às {date}': ' · collected at {date}',
  ' (recolha parcial)': ' (partial collection)',
  '{n} contratos importados': '{n} contracts imported',
  ' em {date}': ' on {date}',
  'Repor demonstração': 'Reset to demo data',
  'A carregar os dados oficiais (cerca de 200 mil contratos)...': 'Loading official data (about 200,000 contracts)...',
  'Dados de demonstração repostos.': 'Demo data restored.',
  'A importar {name}...': 'Importing {name}...',
  '{n} contratos importados{skipped}.': '{n} contracts imported{skipped}.',
  ' ({n} linhas ignoradas)': ' ({n} rows skipped)',
  'Erro na importação: {msg}': 'Import error: {msg}',
  'Não foi possível ligar ao servidor (npm run dev:server).': 'Could not reach the server (npm run dev:server).',
  'A descarregar os dados oficiais (IMPIC / dados.gov.pt): {mb} MB...': 'Downloading official data (IMPIC / dados.gov.pt): {mb} MB...',
  'A ler os contratos...': 'Reading contracts...',
  'Dados oficiais atualizados: {n} contratos, versão processada a {date}.': 'Official data refreshed: {n} contracts, version processed on {date}.',
  'A calcular os indicadores de risco em {n} contratos...': 'Computing risk indicators for {n} contracts...',
  'Dados oficiais atualizados: {n} contratos analisados em {s} s.': 'Official data refreshed: {n} contracts analysed in {s} s.',
  'A recolher do Portal BASE: {n} contratos (página {p})...': 'Collecting from Portal BASE: {n} contracts (page {p})...',
  'A obter detalhe dos contratos com indícios: {d}/{t}...': 'Fetching details of flagged contracts: {d}/{t}...',
  'A ligar ao Portal BASE...': 'Connecting to Portal BASE...',
  'Erro: {msg}': 'Error: {msg}',
  'Recolha concluída: {n} contratos, {d} com detalhe.': 'Collection finished: {n} contracts, {d} with details.',
  'Servidor indisponível': 'Server unavailable',
  'Demonstração pública': 'Public demo',
  'Servidor local ativo': 'Local server running',
  'Reportar problema ou sugestão': 'Report a problem or suggestion',
  'A carregar dados...': 'Loading data...',

  // Dashboard
  'Plataforma de Inteligência Cívica & Transparência Pública': 'Civic Intelligence & Public Transparency Platform',
  'Lupa Cívica SaaS Portugal': 'Lupa Cívica · Portugal',
  'Motor de Auditoria em Grafo e Deteção de Alertas de Risco Estatístico (Red Flags) no Portal BASE e DRE.': 'Graph-based audit engine that flags statistical risk patterns (red flags) in Portuguese public procurement (Portal BASE).',
  'Volume Total Auditado': 'Total Value Audited',
  'Cálculo de Eficiência & Poupança de Auditoria (ROI Cívico)': 'Audit Efficiency Estimate (Civic ROI)',
  'Taxa Média Portugal: €{rate}/hora': 'Average rate Portugal: €{rate}/hour',
  'Horas de Auditoria Poupadas': 'Audit Hours Saved',
  'Tempo economizado vs auditoria manual': 'Estimate vs manual review',
  'Custo Economizado (€)': 'Cost Saved (€)',
  'Poupança em custos operacionais': 'Estimated operational savings',
  'Volume em Alerta (€)': 'Value Under Alert (€)',
  'Contratos com Red Flags ativas': 'Contracts with active red flags',
  'Taxa de Risco Elevado': 'High-Risk Rate',
  'Da amostragem de dados': 'Of all contracts loaded',
  'Distribuição por Nível de Risco Estatístico (Red Flags)': 'Contracts by Statistical Risk Level (Red Flags)',
  'Risco Elevado (70+)': 'High risk (70+)',
  'Risco Médio (40-69)': 'Medium risk (40-69)',
  'Risco Baixo (<40)': 'Low risk (<40)',
  'Tipos de Procedimento': 'Procedure Types',
  'Tipos de Alerta': 'Alert Types',
  'Utilização da Lupa Cívica': 'Lupa Cívica Usage',
  'Importações feitas': 'Imports',
  'Contratos importados': 'Contracts imported',
  'Análises com IA': 'AI analyses',
  'Contratos com alertas': 'Flagged contracts',
  'Valor Próximo do Limite Legal de Ajuste Direto': 'Value Just Below the Direct-Award Legal Limit',
  'Recorrência de Ajustes Diretos': 'Repeated Direct Awards',
  'Acumulado de Ajustes Diretos Acima do Limite': 'Cumulative Direct Awards Above the Limit',
  'Empresa Recém-Criada': 'Newly Created Company',

  // Valores dos dados (procedimento e tipo de contrato)
  'Ajuste Direto Regime Geral': 'Direct award (general regime)',
  'Ajuste Direto Regime Geral ao abrigo do artigo 7º da Lei n.º 30/2021, de 21.05': 'Direct award (Law 30/2021, art. 7)',
  'Ajuste direto simplificado': 'Simplified direct award',
  'Consulta Prévia': 'Prior consultation',
  'Concurso público': 'Open tender',
  'Concurso Público': 'Open tender',
  'Aquisição de serviços': 'Acquisition of services',
  'Aquisição de bens móveis': 'Acquisition of goods',
  'Empreitadas de obras públicas': 'Public works',
  'Locação de bens móveis': 'Lease of goods',
  'Outros': 'Other',

  // Contratos
  'Pesquisar por NIF, Autarquia, Empresa ou Objeto do Contrato...': 'Search by tax ID, public body, company or contract subject...',
  'Pipeline de Risco': 'Risk Pipeline',
  'Tabela': 'Table',
  'Todos os Níveis de Risco': 'All Risk Levels',
  'Alerta Elevado (70+)': 'High Alert (70+)',
  'Alerta Médio (40-69)': 'Medium Alert (40-69)',
  'Sem Alerta Ativo (<40)': 'No Active Alert (<40)',
  'Risco {s}/100': 'Risk {s}/100',
  'Adjudicante:': 'Public body:',
  'Empresa:': 'Company:',
  'Procedimento / Objeto': 'Procedure / Subject',
  'Adjudicante (Organismo)': 'Contracting Authority',
  'Adjudicatário (Empresa)': 'Supplier (Company)',
  'Valor (€)': 'Value (€)',
  'Pontuação de Risco': 'Risk Score',
  'ELEVADO': 'HIGH',
  'MÉDIO': 'MEDIUM',
  'BAIXO': 'LOW',
  'Inspeção Detalhada do Contrato': 'Contract Inspection',
  'Ficha do contrato': 'Contract record',
  'Ver no Portal BASE': 'View on Portal BASE',
  'A obter o detalhe no Portal BASE...': 'Fetching details from Portal BASE...',
  'Não foi possível obter o detalhe do Portal BASE: {msg}': 'Could not fetch details from Portal BASE: {msg}',
  'Entidade': 'Public body',
  'Empresa': 'Company',
  'Valor': 'Value',
  'preço base': 'base price',
  'Procedimento': 'Procedure',
  'Celebração': 'Signed',
  'publicado': 'published',
  'CPV': 'CPV',
  'Fundamentação': 'Legal basis',
  'Regime': 'Legal regime',
  'Concorrentes': 'Bidders',
  'Local': 'Location',
  'Tipo de entidade': 'Entity type',
  'PME': 'SME',
  'Sim': 'Yes',
  'Não': 'No',
  'Peças': 'Documents',
  'Peças do procedimento': 'Procedure documents',
  'Índice de Risco Estatístico': 'Statistical Risk Index',
  'Nenhum alerta estatístico ativado para este contrato.': 'No statistical alert triggered for this contract.',
  'Análise assistida por IA': 'AI-assisted analysis',
  'A analisar...': 'Analysing...',
  'Analisar de novo': 'Analyse again',
  'Analisar com IA': 'Analyse with AI',
  'Gera hipóteses de verificação e perguntas para pedir documentos à entidade. Não é uma conclusão: confirme sempre nos documentos originais.': 'Generates hypotheses to verify and questions to request documents from the public body. It is not a conclusion: always check the original documents.',
  'Erro: ': 'Error: ',
  'Inspecionador de Payload JSON (alexkuz/react-json-tree)': 'Raw JSON record',
  'Os alertas são indicadores estatísticos para verificação, não acusações.': 'Alerts are statistical indicators to be checked, not accusations.',

  // Grafo
  'Visualizador de Redes de Influência em Grafo': 'Influence Network Graph',
  'Navegue pelas conexões relacionais entre Organismos Públicos, Contratos Adjudicados e Empresas Vencedoras.': 'Explore the links between public bodies, awarded contracts and winning companies (highest-risk contracts).',
  '{n} Nós Registados': '{n} Nodes',
  '{n} Conexões em Grafo': '{n} Links',
  'Organismos Públicos': 'Public Bodies',
  'Empresas Adjudicatárias': 'Supplier Companies',
  'Organismo Público': 'Public Body',
  '({n} contratos)': '({n} contracts)',
  'Clique em qualquer nó para inspecionar as ligações e detalhes do grafo.': 'Click any node to inspect its links and details.',
  'Detalhes do Nó no Grafo': 'Node Details',
  'Nome da Entidade:': 'Entity name:',
  'Volume Total Adjudicado:': 'Total value awarded:',
  '{n} contratos associados': '{n} related contracts',
  'Data de Constituição:': 'Incorporation date:',
  'Selecione um nó no grafo para inspecionar os detalhes e conexões relacionais.': 'Select a node to inspect its details and links.',

  // Menu Ctrl+K
  'Pesquisar por NIF, Autarquia, Empresa ou Alerta (Ctrl+K)...': 'Search by tax ID, public body, company or alert (Ctrl+K)...',
  'Navegação Rápida': 'Quick Navigation',
  'Painel Executivo & Métricas de Transparência': 'Executive Dashboard & Transparency Metrics',
  'Lista de Contratos & Análise de Red Flags': 'Contracts & Red Flag Analysis',
  'Dossiê de Financiamento & Pitch Deck (€75.000)': 'Funding Dossier & Pitch (€75,000)',
  'Contratos Sinalizados Encontrados': 'Flagged Contracts Found',

  // Configuração de IA
  'Configuração de IA': 'AI Settings',
  'Fornecedor': 'Provider',
  'Modelo': 'Model',
  'Chave API': 'API key',
  'Gravar': 'Save',
  'Testar ligação': 'Test connection',
  'Configuração gravada.': 'Settings saved.',
  'Erro ao gravar: {msg}': 'Could not save: {msg}',

  // Rodapé e configuração de IA (App)
  'Tentar novamente': 'Try again',
  'Fonte: dados abertos do Portal BASE (IMPIC, dados.gov.pt)': 'Source: Portal BASE open data (IMPIC, dados.gov.pt)',
  'Sobre': 'About',
  'by Hey.AI · código aberto (MIT)': 'by Hey.AI · open source (MIT)',
  'Configuração de API de Inteligência Artificial': 'AI API Settings',
  'Insira a sua chave de API remota (Groq / OpenAI / Gemini / OpenRouter) ou selecione Ollama local.': 'Enter your remote API key (Groq / OpenAI / Gemini / OpenRouter) or choose a local Ollama.',
  'Provedor de IA (Padrão API)': 'AI provider',
  'Groq Cloud API (Gratuito / Alta Velocidade - Padrão)': 'Groq Cloud API (free / fast - default)',
  'OpenRouter API (Modelos Multi-Cloud)': 'OpenRouter API (multi-cloud models)',
  'Ollama Local (Opcional - Requer servidor Ollama ativo)': 'Local Ollama (optional - requires a running Ollama server)',
  'Motor Heurístico Local (Offline / Sem API)': 'Local heuristic engine (offline / no API)',
  'Chave de API (API Key)': 'API key',
  'Ex: gsk_... ou sk-...': 'e.g. gsk_... or sk-...',
  'Modelo de IA': 'AI model',
  'llama-3.1-70b-versatile ou gpt-4o': 'llama-3.1-70b-versatile or gpt-4o',
  'Endpoint do Ollama Local': 'Local Ollama endpoint',
  'Nome do Modelo Local': 'Local model name',
  'Demonstração pública: a configuração de IA está desativada e a análise usa o motor heurístico local. Instale a app para usar a sua chave.': 'Public demo: AI settings are disabled and analysis uses the local heuristic engine. Install the app to use your own key.',
  'Há uma chave guardada. Deixe o campo vazio para a manter.': 'A key is saved. Leave the field empty to keep it.',
  'A testar ligação...': 'Testing connection...',
  'Falhou': 'Failed',
  'Cancelar': 'Cancel',
  'Guardar Definições': 'Save settings',

  // Dossiê
  'Pronto para Submissão': 'Ready to Submit',
  'Dossier de Candidatura a Fundos de Transparência & Impacto Cívico': 'Funding Application Dossier: Transparency & Civic Impact',
  'Documentação institucional estruturada para apoio financeiro (Fundação Calouste Gulbenkian, Luminate, EU Horizon Europe, Civitates).': 'Structured institutional documentation for funding applications (Calouste Gulbenkian Foundation, Luminate, EU Horizon Europe, Civitates).',
  'Copiado para Clipboard!': 'Copied to clipboard!',
  'Copiar Dossier Completo (Markdown)': 'Copy full dossier (Markdown)',
  'A gerar Dossier de Financiamento & Pitch Deck...': 'Generating funding dossier & pitch...',
  '1. Resumo Executivo & Proposta de Valor': '1. Executive Summary & Value Proposition',
  'Público-Alvo': 'Target Audience',
  'Jornalistas & ONGs': 'Journalists & NGOs',
  'Jurisdição Piloto': 'Pilot Jurisdiction',
  'Portugal (Portal BASE)': 'Portugal (Portal BASE)',
  'Arquitetura': 'Architecture',
  '100% Open Source / Local': '100% Open Source / Local',
  '2. Roadmap de Execução & Entregáveis (12 Meses)': '2. Execution Roadmap & Deliverables (12 Months)',
  'Entregável Chave:': 'Key deliverable:',
  '3. Enquadramento Legal, RGPD & Escudo Anti-Difamação': '3. Legal Framework, GDPR & Anti-Defamation Safeguards',
  'Fundamentação Jurídica (RGPD Art. 6º 1-f)': 'Legal Basis (GDPR Art. 6(1)(f))',
  'Algoritmo de Risco vs Acusações': 'Risk Algorithm vs Accusations',
  'Proteção de Dados Pessoais': 'Personal Data Protection',
  'Orçamento Detalhado': 'Detailed Budget',
  'Exportar Dossier PDF / Text': 'Export Dossier (Text)'
};

const LangContext = createContext({ lang: 'pt', setLang: () => {}, t: s => s });

function initialLang() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (fromUrl === 'en' || fromUrl === 'pt') return fromUrl;
    const saved = window.localStorage.getItem('lupa-lang');
    if (saved === 'en' || saved === 'pt') return saved;
  } catch { /* browser sem armazenamento */ }
  return (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export function translate(lang, text, vars) {
  let out = lang === 'en' && Object.prototype.hasOwnProperty.call(EN, text) ? EN[text] : text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  const setLang = useCallback(next => {
    setLangState(next);
    try { window.localStorage.setItem('lupa-lang', next); } catch { /* ignorar */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-PT';
    document.title = lang === 'en'
      ? 'Lupa Cívica — Public Procurement Risk & Network Graph (Portugal)'
      : 'Lupa Cívica — Inteligência Cívica & Grafo de Contratos Públicos';
  }, [lang]);
  const value = useMemo(() => ({
    lang,
    setLang,
    locale: lang === 'en' ? 'en-GB' : 'pt-PT',
    t: (text, vars) => translate(lang, text, vars)
  }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useI18n = () => useContext(LangContext);

/** Botão PT | EN. */
export function LangSwitch({ className = '' }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={`flex items-center bg-slate-950/60 border border-slate-700 rounded-lg p-0.5 text-[11px] font-bold ${className}`} role="group" aria-label="Idioma / Language">
      {['pt', 'en'].map(l => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`px-2 py-1 rounded-md uppercase transition-all ${lang === l ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
