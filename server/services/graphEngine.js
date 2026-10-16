/**
 * Motor de Grafo de Relacionamentos - Lupa Cívica
 * Constrói a estrutura de Nós e Arestas para análise de redes de influência.
 */

export function buildGraphFromContracts(contracts) {
  const nodesMap = new Map();
  const links = [];

  contracts.forEach(c => {
    // 1. Nó: Organismo Público (Adjudicante)
    const orgId = `org_${c.nifAdjudicante}`;
    if (!nodesMap.has(orgId)) {
      nodesMap.set(orgId, {
        id: orgId,
        name: c.adjudicante,
        nif: c.nifAdjudicante,
        type: 'PUBLIC_BODY',
        valTotal: 0,
        contractsCount: 0
      });
    }
    const orgNode = nodesMap.get(orgId);
    orgNode.valTotal += c.valorEuro;
    orgNode.contractsCount += 1;

    // 2. Nó: Empresa (Adjudicatário)
    const compId = `comp_${c.nifAdjudicatario}`;
    if (!nodesMap.has(compId)) {
      nodesMap.set(compId, {
        id: compId,
        name: c.adjudicatario,
        nif: c.nifAdjudicatario,
        type: 'COMPANY',
        creationDate: c.dataConstituicaoEmpresa || 'N/A',
        valTotal: 0,
        contractsCount: 0
      });
    }
    const compNode = nodesMap.get(compId);
    compNode.valTotal += c.valorEuro;
    compNode.contractsCount += 1;

    // 3. Aresta / Ligação: Adjudicou a
    links.push({
      source: orgId,
      target: compId,
      contractId: c.id,
      contractObject: c.objecto,
      value: c.valorEuro,
      procedure: c.tipoProcedimento,
      date: c.dataCelebracao
    });
  });

  return {
    nodes: Array.from(nodesMap.values()),
    links
  };
}
