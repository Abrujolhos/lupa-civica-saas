/**
 * Lupa Cívica - LLM AI Analysis Service
 * Multi-Provider Architecture: API-First (Groq Free Tier / OpenAI / OpenRouter / Gemini) as standard default,
 * with optional local Ollama support and automatic Heuristic fallback.
 */

const DEFAULT_TIMEOUT_MS = 20000;

async function postJson(url, body, { headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    throw new Error(`HTTP ${res.status} ${res.statusText}${detail ? `: ${detail}` : ''}`);
  }
  return res.json();
}

function flagTitles(contract, lang = 'pt') {
  return (contract.flags || []).map(f => (lang === 'en' && f.titleEn) || f.title || f.code);
}

function flagLines(contract, lang = 'pt') {
  return (contract.flags || []).map(f => `- 🚨 **${(lang === 'en' && f.titleEn) || f.title || f.code}**: ${(lang === 'en' && f.descEn) || f.desc || ''}`);
}

class LLMService {
  constructor() {
    // API Por Defeito (Groq Cloud Free Tier ou OpenAI Compatible API)
    this.provider = process.env.LLM_PROVIDER || 'groq'; 
    this.apiKey = process.env.LLM_API_KEY || '';
    this.model = process.env.LLM_MODEL || 'llama-3.1-70b-versatile';
    this.endpoint = process.env.LLM_ENDPOINT || 'https://api.groq.com/openai/v1/chat/completions';
  }

  // Valores gravados na UI (settingsStore) prevalecem sobre o .env.
  loadSaved(saved = {}) {
    this.updateConfig(saved);
  }

  /**
   * Testa a ligação ao fornecedor configurado com um pedido mínimo.
   * Devolve { ok, provider, model, reason } com o motivo real da falha.
   */
  async testConnection() {
    const base = { provider: this.provider, model: this.model };
    try {
      if (this.provider === 'heuristic') return { ...base, ok: true, reason: 'Motor heurístico local: não precisa de ligação.' };
      if (this.provider === 'ollama') {
        const data = await postJson(this.endpoint || 'http://localhost:11434/api/generate',
          { model: this.model || 'llama3', prompt: 'Responda apenas: ok', stream: false }, { timeoutMs: 30000 });
        return { ...base, ok: Boolean(data.response), reason: data.response ? 'Ligação ao Ollama bem-sucedida.' : 'O Ollama respondeu sem texto.' };
      }
      if (!this.apiKey) return { ...base, ok: false, reason: 'Falta a chave de API.' };
      const data = await postJson(this.endpoint, {
        model: this.model,
        max_tokens: 5,
        messages: [{ role: 'user', content: 'Responda apenas: ok' }]
      }, { headers: { Authorization: `Bearer ${this.apiKey}` }, timeoutMs: 15000 });
      const ok = Boolean(data?.choices?.[0]?.message);
      return { ...base, ok, reason: ok ? 'Ligação bem-sucedida.' : 'O fornecedor respondeu num formato inesperado.' };
    } catch (err) {
      const reason = err.name === 'TimeoutError' ? 'Sem resposta dentro do tempo limite.' : err.message;
      return { ...base, ok: false, reason };
    }
  }

  // Atualizar configurações em tempo de execução via UI
  updateConfig({ provider, apiKey, model, endpoint } = {}) {
    if (provider) this.provider = provider;
    if (apiKey !== undefined) this.apiKey = apiKey;
    if (model) this.model = model;
    if (endpoint) this.endpoint = endpoint;
  }

  getConfig() {
    return {
      provider: this.provider,
      model: this.model,
      endpoint: this.endpoint,
      hasApiKey: !!this.apiKey
    };
  }

  /**
   * Análise OSINT e Auditoria de Risco baseada no planeamento do utilizador:
   * - Cruzamento Portal BASE / Diário da República
   * - Deteção de ligações a cargos públicos, detentores de informação privilegiada, familiares e amigos (PEPs)
   * - Análise de fracionamento de despesa (< €20.000), empresas recém-constituídas (<60 dias) e concentração no mesmo NIF
   * - Formulação de 3 questões fundamentadas ao abrigo da LADA (Lei de Acesso a Documentos Administrativos)
   */
  async analyzeContract(contractData, customPrompt = '', lang = 'pt') {
    const systemPrompt = `Você é um Perito Sénior em Inteligência de Fontes Abertas (OSINT), Análise de Grafos de Influência e Auditoria de Contratação Pública em Portugal (Código dos Contratos Públicos - CCP / Lei de Acesso a Documentos Administrativos - LADA).

MISSÃO DA ANÁLISE:
Avalie minuciosamente o contrato público fornecido e cruze os dados com os padrões típicos de risco de corrupção, nepotismo, informação privilegiada ou favorecimento de redes de influência (cargos públicos, familiares ou amizades com influência decisória).

DADOS DO CONTRATO PROCESSADO (Portal BASE & Diário da República):
- ID do Contrato: ${contractData.id}
- Organismo Adjudicante: ${contractData.adjudicante} (NIF: ${contractData.nifAdjudicante})
- Empresa Adjudicatária: ${contractData.adjudicatario} (NIF: ${contractData.nifAdjudicatario})
- Montante Adjudicado: €${(contractData.valorEuro || contractData.valor || 0).toLocaleString('pt-PT')}
- Tipo de Procedimento Legal: ${contractData.tipoProcedimento}
- Objeto do Contrato: ${contractData.objecto || contractData.objectoContrato || ''}
- Data de Celebração: ${contractData.dataCelebracao}
- Indicador de Risco Estatístico: ${contractData.riskScore}/100 (${contractData.riskLevel})
- Motivos de Alerta Estatístico: ${flagTitles(contractData).join('; ') || 'Nenhum desvio crítico'}
${customPrompt ? `\nINSTRUÇÕES ADICIONAIS DO INVESTIGADOR: ${customPrompt}` : ''}

REGRAS DE RESPOSTA (Estrutura Obrigatória):
1. **🔍 Diagnóstico OSINT & Redes de Influência**: Analise se o valor está no limiar do Ajuste Direto (antes de 2026-10-01: €20.000 bens/serviços e €30.000 empreitadas; CCP revisto pelo DL 177/2026: €75.000 e €150.000), se há sinais de fracionamento ilícito de despesa ou se a empresa foi criada recentemente especificamente para este procedimento.
2. **🕸️ Hipótese de Cruzamento de Dados**: Especifique que registos de titulares de cargos públicos, declarações de interesses na Entidade da Transparência, redes de familiares/amigos ou ligações partidárias/autárquicas devem ser cruzados no Registo Central de Beneficiário Efetivo (RCBE) e Diário da República.
3. **📜 3 Questões LADA (Pedido de Acesso a Documentos Administrativos)**: Formule 3 perguntas jurídicas concretas e fundamentadas para o jornalista ou auditor enviar ao organismo público a exigir cadernos de encargos, propostas concorrentes recusadas e atas de adjudicação.

Apresente a análise em formato Markdown limpo, profissional e rigoroso. Os alertas são indicadores estatísticos, não provas: nunca afirme ilegalidade ou culpa.${lang === 'en' ? '\n\nIMPORTANT: Write the whole answer in English (keep Portuguese legal terms such as CCP, LADA and RCBE with a short English explanation).' : ''}`;

    // Sem chave configurada: motor heurístico local, sem aviso de erro.
    if (['openai', 'groq', 'openrouter'].includes(this.provider) && !this.apiKey) {
      return this.generateFallbackAnalysis(contractData, false, lang);
    }
    try {
      if (this.provider === 'openai' || this.provider === 'groq' || this.provider === 'openrouter') {
        return await this.callOpenAICompatible(systemPrompt);
      } else if (this.provider === 'ollama') {
        return await this.callOllama(systemPrompt);
      } else {
        return this.generateFallbackAnalysis(contractData, false, lang);
      }
    } catch (err) {
      console.warn(`[LLM Service] Erro ao invocar LLM API (${this.provider}), a recorrer ao motor de resposta heurística offline:`, err.message);
      return this.generateFallbackAnalysis(contractData, true, lang);
    }
  }

  async callOpenAICompatible(prompt) {
    const url = this.endpoint || 'https://api.groq.com/openai/v1/chat/completions';
    if (!this.apiKey) throw new Error('Chave de API em falta');
    const data = await postJson(url, {
      model: this.model || 'llama-3.1-70b-versatile',
      messages: [
        { role: 'system', content: 'Você é um auditor sénior em contratação pública e investigação OSINT de redes de influência.' },
        { role: 'user', content: prompt }
      ]
    }, { headers: { Authorization: `Bearer ${this.apiKey}` } });
    return data.choices[0].message.content;
  }

  async callOllama(prompt) {
    const endpoint = this.endpoint || 'http://localhost:11434/api/generate';
    const data = await postJson(endpoint, {
      model: this.model || 'llama3',
      prompt,
      stream: false
    }, { timeoutMs: 60000 });
    return data.response;
  }

  generateFallbackAnalysis(contract, wasError = false, lang = 'pt') {
    const isHigh = contract.riskScore >= 70;
    const val = contract.valorEuro || contract.valor || 0;
    if (lang === 'en') return this.generateFallbackAnalysisEn(contract, wasError);
    return `### 🔍 Análise OSINT & Auditoria Cívica (Motor Heurístico Local)
${wasError ? '*Nota: A API de IA remota não respondeu ou a chave de API não foi introduzida nas definições. A apresentar parecer do motor heurístico local.*' : ''}

**Resumo do Indicador de Risco:**
- **Classificação Estatística:** ${contract.riskLevel?.toUpperCase()} (${contract.riskScore}/100)
- **Organismo Adjudicante:** ${contract.adjudicante} (NIF: ${contract.nifAdjudicante})
- **Empresa Adjudicatária:** ${contract.adjudicatario} (NIF: ${contract.nifAdjudicatario})
- **Montante:** €${val.toLocaleString('pt-PT')}

**Alertas de Concorrência & Redes de Influência:**
${flagLines(contract).join('\n') || '- Nenhum alerta identificado.'}

**Parecer OSINT do Auditor:**
${isHigh 
  ? `O procedimento apresenta características atípicas que requerem verificação de rede de influências. Destaca-se o montante de **€${val.toLocaleString('pt-PT')}** adjudicado sob o regime de **${contract.tipoProcedimento}**. Recomenda-se o cruzamento do NIF **${contract.nifAdjudicatario}** no Registo Central de Beneficiário Efetivo (RCBE) para identificar eventuais titulares de cargos públicos, familiares ou detentores de informação privilegiada.`
  : `Os critérios estatísticos aplicados não detetaram desvios significativos neste contrato de €${val.toLocaleString('pt-PT')}. A ausência de alertas não substitui uma verificação documental.`
}

**Recomendações LADA (Lei de Acesso a Documentos):**
1. Requerer à **${contract.adjudicante}** a cópia integral das propostas concorrentes submetidas e atas de decisão.
2. Solicitar ao Registo Comercial a data exata de constituição e a lista de gerentes/sócios de **${contract.adjudicatario}**.
3. Cruzar contratos com a mesma descrição celebrados nos últimos 12 meses para detetar fracionamento de despesa.

*Os alertas são indicadores estatísticos para verificação, não provas de irregularidade.*`;
  }

  generateFallbackAnalysisEn(contract, wasError = false) {
    const isHigh = contract.riskScore >= 70;
    const val = contract.valorEuro || contract.valor || 0;
    const eur = v => `€${Number(v || 0).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;
    const level = { ELEVADO: 'HIGH', 'MÉDIO': 'MEDIUM', BAIXO: 'LOW' }[contract.riskLevel] || contract.riskLevel;
    return `### 🔍 OSINT & Civic Audit Review (Local Heuristic Engine)
${wasError ? '*Note: the remote AI API did not respond or no API key is set. Showing the local heuristic engine review.*' : ''}

**Risk indicator summary:**
- **Statistical rating:** ${level} (${contract.riskScore}/100)
- **Contracting authority:** ${contract.adjudicante} (tax ID: ${contract.nifAdjudicante})
- **Supplier:** ${contract.adjudicatario} (tax ID: ${contract.nifAdjudicatario})
- **Amount:** ${eur(val)} · **Procedure:** ${contract.tipoProcedimento} (direct award = no competitive tender)

**Alerts:**
${flagLines(contract, 'en').join('\n') || '- No alerts triggered.'}

**Auditor's assessment:**
${isHigh
  ? `This procedure shows atypical features that are worth verifying. A **${eur(val)}** contract was awarded directly (without a competitive tender) and triggered the alerts listed above. Suggested check: look up the supplier's tax ID **${contract.nifAdjudicatario}** in the Central Register of Beneficial Owners (RCBE) for links to public officials or their relatives.`
  : `The statistical criteria did not detect strong deviations in this ${eur(val)} contract. The absence of alerts does not replace a document review.`
}

**Document requests under LADA (Portuguese access-to-administrative-documents law):**
1. Ask **${contract.adjudicante}** for the full procedure file: specifications, invitation, proposals received and the award decision.
2. Request from the Commercial Registry the incorporation date and the managers/shareholders of **${contract.adjudicatario}**.
3. Cross-check contracts with the same subject signed in the last 12 months to detect possible splitting of expenditure.

*Alerts are statistical indicators to be checked, not evidence of wrongdoing.*`;
  }
}

const llmService = new LLMService();
export default llmService;
