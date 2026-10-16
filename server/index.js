import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getMockPortalBaseContracts } from './adapters/portalBaseAdapter.js';
import { buildGraphFromContracts } from './services/graphEngine.js';
import { analyzeContractRedFlags } from './services/redFlagAnalyzer.js';
import llmService from './services/llmService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Armazenamento em memória de contratos públicos analisados
let rawContracts = getMockPortalBaseContracts();

// Configurações Globais de ROI Cívico
const ROI_CONFIG = {
  hourlyRateEuro: 20, // Taxa média por hora em Portugal (€20/h)
  minutesSavedPerAudit: 120 // Minutos poupados por cada auditoria automatizada (2 horas por contrato)
};

// GET: Lista Completa de Contratos com Pontuação de Red Flags
app.get('/api/contracts', (req, res) => {
  const analyzed = analyzeContractRedFlags(rawContracts);
  res.json({
    count: analyzed.length,
    contracts: analyzed
  });
});

// GET: Estrutura de Grafo (Nós & Arestas para Renderização Visual)
app.get('/api/graph', (req, res) => {
  const graph = buildGraphFromContracts(rawContracts);
  res.json(graph);
});

// GET: Métricas Executivas de Análise & ROI Cívico
app.get('/api/analytics', (req, res) => {
  const analyzed = analyzeContractRedFlags(rawContracts);
  const totalVolumeEuro = analyzed.reduce((acc, c) => acc + c.valorEuro, 0);
  const highRiskCount = analyzed.filter(c => c.riskLevel === 'ELEVADO').length;
  const mediumRiskCount = analyzed.filter(c => c.riskLevel === 'MÉDIO').length;
  const lowRiskCount = analyzed.filter(c => c.riskLevel === 'BAIXO').length;

  // Cálculo de Horas & Dinheiro Poupado em Auditoria
  const totalTimeSavedHours = Number(((analyzed.length * ROI_CONFIG.minutesSavedPerAudit) / 60).toFixed(1));
  const totalMoneySavedEuro = Number((totalTimeSavedHours * ROI_CONFIG.hourlyRateEuro).toFixed(2));
  const flaggedVolumeEuro = analyzed.filter(c => c.riskLevel !== 'BAIXO').reduce((acc, c) => acc + c.valorEuro, 0);

  res.json({
    totalContracts: analyzed.length,
    totalVolumeEuro,
    flaggedVolumeEuro,
    highRiskCount,
    mediumRiskCount,
    lowRiskCount,
    highRiskRatio: ((highRiskCount / analyzed.length) * 100).toFixed(1),
    
    // MÉTRICAS DE ROI FINANCEIRO & AUDITORIA
    hourlyRateEuro: ROI_CONFIG.hourlyRateEuro,
    totalTimeSavedHours,
    totalMoneySavedEuro
  });
});

// GET & POST: Configuração do Modelo LLM (Ollama Free / Groq / OpenAI / Gemini)
app.get('/api/ai/config', (req, res) => {
  res.json(llmService.getConfig());
});

app.post('/api/ai/config', (req, res) => {
  const { provider, apiKey, model, endpoint } = req.body;
  llmService.updateConfig({ provider, apiKey, model, endpoint });
  res.json({ success: true, config: llmService.getConfig() });
});

// POST: Análise de Contrato com IA / LLM
app.post('/api/ai/analyze-contract', async (req, res) => {
  try {
    const { contract, customPrompt } = req.body;
    if (!contract) {
      return res.status(400).json({ error: 'Dados do contrato em falta.' });
    }
    const analysis = await llmService.analyzeContract(contract, customPrompt);
    res.json({ analysis });
  } catch (err) {
    console.error('Erro no endpoint de análise AI:', err);
    res.status(500).json({ error: 'Erro ao gerar análise com IA.' });
  }
});

// GET: Dossiê Institucional & Kit de Candidatura a Financiamento (€75.000)
app.get('/api/dossier', (req, res) => {
  res.json({
    projectVision: "O Lupa Cívica é uma plataforma open-source de transparência algorítmica e análise gráfica para cruzamento de dados de contratos públicos em Portugal (Portal BASE, NIFs, Diário da República). Capacita jornalistas de investigação, ONGs e cidadãos a detetarem padrões de risco de corrupção, fracionamento ilícito de despesa e redes de influência em segundos.",
    fundingRequested: 75000,
    grantTargets: [
      { entity: "Fundação Calouste Gulbenkian", grantName: "Projetos de Democracia & Transparência Cívica", maxBudget: 35000, status: "Pronto a Submeter", deadline: "Outubro 2026" },
      { entity: "Luminate Group", grantName: "Financial Transparency & Investigative Tech", maxBudget: 40000, status: "Elegível", deadline: "Contínuo" },
      { entity: "União Europeia (Civitates)", grantName: "Public Interest Technology & Independent Media", maxBudget: 50000, status: "Aberto", deadline: "Novembro 2026" }
    ],
    budgetAllocation: [
      { category: "Desenvolvimento Core & Algoritmos de Risco (Python/Node)", amount: 38000, desc: "Adaptação ao Portal BASE, cálculo de estatísticas e grafo de redes." },
      { category: "Base de Dados de Grafos (Neo4j / PostgreSQL)", amount: 12000, desc: "Servidores locais e armazenamento seguro em alta velocidade." },
      { category: "Escudo Jurídico & Pareceres RGPD", amount: 9000, desc: "Conformidade com o RGPD Art 6º e salvaguardas legais anti-difamação." },
      { category: "UI/UX Dashboard & Visualizador de Grafos", amount: 10000, desc: "Design de nível mundial (Trycompai UI) e acessibilidade cívica." },
      { category: "Infraestrutura Local & Segurança Anti-Hacking", amount: 6000, desc: "Criptografia de dados sensíveis e auditoria de segurança." }
    ],
    milestones: [
      { quarter: "Q1 2026", goal: "Ingestão Contínua Portal BASE & Registo de NIFs", deliverable: "API de extração em tempo real e atualização de grafos." },
      { quarter: "Q2 2026", goal: "Lançamento da Versão Beta para Redações de Investigação", deliverable: "Plataforma instalada em 5 órgãos de comunicação social." },
      { quarter: "Q3 2026", goal: "Módulo de IA & Extensão a Outros Países da UE", deliverable: "Conectores modulares para TED (Tenders Electronic Daily UE)." },
      { quarter: "Q4 2026", goal: "Auditoria Cívica Anual & Relatório Aberto", deliverable: "Publicação do relatório nacional de riscos na contratação pública." }
    ],
    complianceFramework: {
      legalGrounds: "Tratamento de dados ao abrigo do Artigo 6.º, n.º 1, alínea f) do RGPD (Interesse Legítimo na Transparência Cívica e Liberdade de Imprensa). Os dados processados são exclusivamente de fontes públicas e oficiais (Portal BASE / NIFs empresariais).",
      antiLibelShield: "Os indicadores de risco são estritamente matemáticos e estatísticos (ex: 'Risco Estatístico 85/100'), sem jamais rotular entidades ou pessoas como 'culpadas' ou 'corruptas', protegendo os utilizadores de litígios.",
      anonymization: "Nomes de pessoas individuais associados a entidades públicas são anonimizados quando não revestem cargo público relevante ou titularidade societária superior a 5%."
    }
  });
});

// Servir frontend compilado
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`🚀 Lupa Cívica SaaS Server a rodar na porta ${PORT}`);
  console.log(`🌐 Dashboard Trycompai UI: http://localhost:${PORT}`);
  console.log(`==================================================\n`);
});
