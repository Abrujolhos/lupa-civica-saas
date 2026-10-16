/**
 * Motor de Algoritmos Red Flags - Lupa Cívica
 * Calcula o Índice de Risco Estatístico (0 a 100) baseado em critérios objetivos.
 */

export function analyzeContractRedFlags(contracts) {
  // Mapear frequência de contratos por empresa e adjudicante
  const companyContractsMap = new Map();
  
  contracts.forEach(c => {
    const key = `${c.nifAdjudicante}_${c.nifAdjudicatario}`;
    if (!companyContractsMap.has(key)) companyContractsMap.set(key, []);
    companyContractsMap.get(key).push(c);
  });

  return contracts.map(c => {
    let riskScore = 10; // Risco base inicial
    const flags = [];

    // Critério 1: Empresa Recente (< 60 dias de vida ao assinar o contrato)
    if (c.dataConstituicaoEmpresa && c.dataCelebracao) {
      const constDate = new Date(c.dataConstituicaoEmpresa);
      const celebDate = new Date(c.dataCelebracao);
      const diffDays = Math.floor((celebDate - constDate) / (1000 * 60 * 60 * 24));

      if (diffDays >= 0 && diffDays <= 60) {
        riskScore += 45;
        flags.push({
          code: 'EMP_RECENTE',
          severity: 'HIGH',
          title: 'Empresa Recém-Criada',
          desc: `A empresa foi constituída apenas ${diffDays} dias antes de vencer o contrato de €${c.valorEuro.toLocaleString('pt-PT')}.`
        });
      }
    }

    // Critério 2: Fracionamento de Despesa (Valores entre 19.500€ e 19.999€ em Ajuste Direto)
    if (c.tipoProcedimento.toLowerCase().includes('ajuste') && c.valorEuro >= 19000 && c.valorEuro <= 19999) {
      riskScore += 35;
      flags.push({
        code: 'FRACIONAMENTO_LIMITE',
        severity: 'MEDIUM',
        title: 'Valor Próximo do Limite Legal de Ajuste Direto',
        desc: `Contrato no valor de €${c.valorEuro.toLocaleString('pt-PT')}, a escassos euros do limite legal de 20.000€.`
      });
    }

    // Critério 3: Recorrência de Ajustes Diretos com a Mesma Entidade
    const pairKey = `${c.nifAdjudicante}_${c.nifAdjudicatario}`;
    const pairHistory = companyContractsMap.get(pairKey) || [];
    if (pairHistory.length > 1 && c.tipoProcedimento.toLowerCase().includes('ajuste')) {
      riskScore += 20;
      flags.push({
        code: 'RECORRENCIA_AJUSTES',
        severity: 'MEDIUM',
        title: 'Recorrência de Ajustes Diretos',
        desc: `Foram identificados ${pairHistory.length} contratos por Ajuste Direto celebrados entre esta entidade e esta empresa.`
      });
    }

    // Limitar pontuação máxima a 100
    const finalScore = Math.min(100, riskScore);
    
    let riskLevel = 'BAIXO';
    if (finalScore >= 70) riskLevel = 'ELEVADO';
    else if (finalScore >= 40) riskLevel = 'MÉDIO';

    return {
      ...c,
      riskScore: finalScore,
      riskLevel,
      flags
    };
  });
}
