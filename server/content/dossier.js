/**
 * Conteúdo estático do separador "Dossiê" (visão, orçamento, marcos).
 * É texto de apresentação, não dados verificados: rever antes de usar em candidaturas.
 */

export const dossier = {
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
  };

/** Versão inglesa do mesmo conteúdo (GET /api/dossier?lang=en). */
export const dossierEn = {
  projectVision: "Lupa Cívica is an open-source platform for algorithmic transparency and graph analysis that cross-references Portuguese public procurement data (Portal BASE, company tax IDs, Official Gazette). It helps investigative journalists, NGOs and citizens spot corruption-risk patterns, possible splitting of expenditure and influence networks in seconds.",
  fundingRequested: 75000,
  grantTargets: [
    { entity: "Calouste Gulbenkian Foundation", grantName: "Democracy & Civic Transparency Projects", maxBudget: 35000, status: "Ready to submit", deadline: "October 2026" },
    { entity: "Luminate Group", grantName: "Financial Transparency & Investigative Tech", maxBudget: 40000, status: "Eligible", deadline: "Rolling" },
    { entity: "European Union (Civitates)", grantName: "Public Interest Technology & Independent Media", maxBudget: 50000, status: "Open", deadline: "November 2026" }
  ],
  budgetAllocation: [
    { category: "Core development & risk algorithms (Python/Node)", amount: 38000, desc: "Portal BASE integration, statistics and network graph." },
    { category: "Graph database (Neo4j / PostgreSQL)", amount: 12000, desc: "Local servers and fast, secure storage." },
    { category: "Legal shield & GDPR opinions", amount: 9000, desc: "GDPR Art. 6 compliance and legal safeguards against defamation claims." },
    { category: "Dashboard UI/UX & graph viewer", amount: 10000, desc: "High-quality design and civic accessibility." },
    { category: "Local infrastructure & security", amount: 6000, desc: "Encryption of sensitive data and security audit." }
  ],
  milestones: [
    { quarter: "Q1 2026", goal: "Continuous Portal BASE ingestion & tax ID registry", deliverable: "Extraction API and graph updates." },
    { quarter: "Q2 2026", goal: "Beta release for investigative newsrooms", deliverable: "Platform deployed in 5 media organisations." },
    { quarter: "Q3 2026", goal: "AI module & extension to other EU countries", deliverable: "Modular connectors for TED (EU Tenders Electronic Daily)." },
    { quarter: "Q4 2026", goal: "Annual civic audit & open report", deliverable: "National report on public procurement risks." }
  ],
  complianceFramework: {
    legalGrounds: "Data processing under Article 6(1)(f) GDPR (legitimate interest in civic transparency and press freedom). Only public, official sources are processed (Portal BASE / company tax IDs).",
    antiLibelShield: "Risk indicators are strictly statistical (e.g. 'Statistical risk 85/100'); entities or people are never labelled as 'guilty' or 'corrupt', which protects users from litigation.",
    anonymization: "Names of individuals linked to public bodies are anonymised when they do not hold a relevant public office or more than 5% of a company."
  }
};
