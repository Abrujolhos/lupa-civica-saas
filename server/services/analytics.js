/**
 * Indicadores agregados (dashboard e MCP) a partir dos contratos analisados.
 * Usado pela API e pelo script do snapshot semanal (que guarda o resultado
 * pré-calculado para a demonstração pública arrancar em poucos segundos).
 */
export function computeDataAnalytics(analyzed) {
  const total = analyzed.length;
  let totalVolumeEuro = 0;
  let flaggedVolumeEuro = 0;
  let high = 0;
  let medium = 0;
  let low = 0;
  const procedureBreakdown = {};
  const flagBreakdown = {};
  for (const c of analyzed) {
    const v = Number(c.valorEuro) || 0;
    totalVolumeEuro += v;
    if (c.riskLevel === 'ELEVADO') { high++; flaggedVolumeEuro += v; }
    else if (c.riskLevel === 'MÉDIO') { medium++; flaggedVolumeEuro += v; }
    else low++;
    const p = c.tipoProcedimento || 'Desconhecido';
    procedureBreakdown[p] = (procedureBreakdown[p] || 0) + 1;
    for (const f of c.flags || []) flagBreakdown[f.code] = (flagBreakdown[f.code] || 0) + 1;
  }
  return {
    totalContracts: total,
    totalVolumeEuro,
    flaggedVolumeEuro,
    highRiskCount: high,
    mediumRiskCount: medium,
    lowRiskCount: low,
    highRiskRatio: total ? ((high / total) * 100).toFixed(1) : '0.0',
    procedureBreakdown,
    flagBreakdown
  };
}
