import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeContractRedFlags, directAwardLimitFor, DEFAULT_RULES_CONFIG } from '../server/services/redFlagAnalyzer.js';
import { getMockPortalBaseContracts } from '../server/adapters/portalBaseAdapter.js';

const base = {
  adjudicante: 'Município X', nifAdjudicante: '500000001',
  adjudicatario: 'Empresa Y', nifAdjudicatario: '509000001',
  tipoProcedimento: 'Ajuste Direto', tipoContrato: 'Aquisição de serviços',
  cpv: '72000000-5', valorEuro: 5000, dataCelebracao: '2025-06-01'
};
const codes = c => c.flags.map(f => f.code).sort();

test('contrato isolado sem padrões fica com risco base e nível BAIXO', () => {
  const [r] = analyzeContractRedFlags([{ ...base, id: 'a' }]);
  assert.equal(r.riskScore, DEFAULT_RULES_CONFIG.baseScore);
  assert.equal(r.riskLevel, 'BAIXO');
  assert.deepEqual(r.flags, []);
});

test('ajuste direto logo abaixo do limite de 20.000€ é assinalado', () => {
  const [r] = analyzeContractRedFlags([{ ...base, id: 'a', valorEuro: 19950 }]);
  assert.deepEqual(codes(r), ['FRACIONAMENTO_LIMITE']);
});

test('o limite usado depende do tipo de contrato (empreitadas: 30.000€)', () => {
  assert.equal(directAwardLimitFor({ tipoContrato: 'Empreitadas de obras públicas' }), 30000);
  assert.equal(directAwardLimitFor({ tipoContrato: 'Aquisição de bens móveis' }), 20000);
  const [r] = analyzeContractRedFlags([{ ...base, id: 'a', tipoContrato: 'Empreitadas de obras públicas', valorEuro: 19950 }]);
  assert.deepEqual(r.flags, []);
});

test('concurso público perto do limite não é assinalado', () => {
  const [r] = analyzeContractRedFlags([{ ...base, id: 'a', tipoProcedimento: 'Concurso público', valorEuro: 19950 }]);
  assert.deepEqual(r.flags, []);
});

test('empresa constituída há menos de 60 dias é assinalada; com 61 dias não', () => {
  const [r1] = analyzeContractRedFlags([{ ...base, id: 'a', dataConstituicaoEmpresa: '2025-04-15' }]);
  assert.deepEqual(codes(r1), ['EMP_RECENTE']);
  const [r2] = analyzeContractRedFlags([{ ...base, id: 'a', dataConstituicaoEmpresa: '2025-04-01' }]);
  assert.deepEqual(r2.flags, []);
});

test('recorrência conta só ajustes diretos do mesmo par', () => {
  const list = [
    { ...base, id: 'a' },
    { ...base, id: 'b', tipoProcedimento: 'Concurso público' },
    { ...base, id: 'c', nifAdjudicatario: '509000002' }
  ];
  const result = analyzeContractRedFlags(list);
  assert.ok(result.every(r => !codes(r).includes('RECORRENCIA_AJUSTES')));

  const [r] = analyzeContractRedFlags([{ ...base, id: 'a' }, { ...base, id: 'b', dataCelebracao: '2025-07-01' }]);
  assert.ok(codes(r).includes('RECORRENCIA_AJUSTES'));
});

test('acumulado do mesmo par na janela de 3 anos acima do limite é assinalado no contrato que o ultrapassa', () => {
  const list = [
    { ...base, id: 'a', valorEuro: 12000, dataCelebracao: '2023-03-01' },
    { ...base, id: 'b', valorEuro: 9000, dataCelebracao: '2025-02-01' }
  ];
  const [first, second] = analyzeContractRedFlags(list);
  assert.ok(!codes(first).includes('ACUMULADO_ACIMA_LIMITE'), 'o primeiro contrato ainda não ultrapassa');
  assert.ok(codes(second).includes('ACUMULADO_ACIMA_LIMITE'));
});

test('acumulado ignora contratos fora da janela e de outra divisão CPV', () => {
  const list = [
    { ...base, id: 'old', valorEuro: 15000, dataCelebracao: '2021-03-01' },
    { ...base, id: 'other-cpv', valorEuro: 15000, cpv: '45000000-7', dataCelebracao: '2024-03-01' },
    { ...base, id: 'now', valorEuro: 9000, dataCelebracao: '2025-02-01' }
  ];
  const now = analyzeContractRedFlags(list).find(c => c.id === 'now');
  assert.ok(!codes(now).includes('ACUMULADO_ACIMA_LIMITE'));
});

test('limiares podem ser alterados por configuração', () => {
  const [r] = analyzeContractRedFlags([{ ...base, id: 'a', valorEuro: 9800 }], { directAwardLimits: { default: 10000 } });
  assert.deepEqual(codes(r), ['FRACIONAMENTO_LIMITE']);
});

test('pontuação nunca passa de 100 e o nível segue os limiares', () => {
  const list = [
    { ...base, id: 'a', valorEuro: 19900, dataCelebracao: '2025-02-01', dataConstituicaoEmpresa: '2025-01-20' },
    { ...base, id: 'b', valorEuro: 19900, dataCelebracao: '2025-03-01', dataConstituicaoEmpresa: '2025-01-20' }
  ];
  const result = analyzeContractRedFlags(list);
  for (const r of result) {
    assert.ok(r.riskScore <= 100);
    assert.equal(r.riskLevel, 'ELEVADO');
  }
});

test('os dados de demonstração produzem pelo menos um contrato de risco elevado e um baixo', () => {
  const result = analyzeContractRedFlags(getMockPortalBaseContracts());
  assert.ok(result.some(r => r.riskLevel === 'ELEVADO'));
  assert.ok(result.some(r => r.riskLevel === 'BAIXO'));
});
