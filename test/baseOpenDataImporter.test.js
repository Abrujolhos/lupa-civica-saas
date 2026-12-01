import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import ExcelJS from 'exceljs';
import {
  parseEuro, parseDate, parseEntity, parseCsv, normalizeHeader, buildColumnMap, importContractsFile
} from '../server/adapters/baseOpenDataImporter.js';

const fixture = name => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url));

test('parseEuro aceita formatos portugueses e numéricos', () => {
  assert.equal(parseEuro('19.950,00 €'), 19950);
  assert.equal(parseEuro('1234,5'), 1234.5);
  assert.equal(parseEuro('1,234.56'), 1234.56);
  assert.equal(parseEuro(800), 800);
  assert.equal(parseEuro(''), 0);
});

test('parseDate normaliza para AAAA-MM-DD', () => {
  assert.equal(parseDate('2024-03-05'), '2024-03-05');
  assert.equal(parseDate('05-03-2024'), '2024-03-05');
  assert.equal(parseDate('05/03/2024'), '2024-03-05');
  assert.equal(parseDate(new Date('2024-03-05T00:00:00Z')), '2024-03-05');
  assert.equal(parseDate('sem data'), null);
});

test('parseEntity separa NIF e nome, incluindo várias entidades', () => {
  assert.deepEqual(parseEntity('501306099 - Município de Lisboa').nif, '501306099');
  assert.equal(parseEntity('501306099 - Município de Lisboa').name, 'Município de Lisboa');
  assert.equal(parseEntity('Empresa A (509111222)').nif, '509111222');
  const many = parseEntity('509111222 - Empresa A | 509333444 - Empresa B');
  assert.equal(many.name, 'Empresa A');
  assert.equal(many.all.length, 2);
  assert.equal(parseEntity('Sem NIF Lda').nif, null);
});

test('normalizeHeader ignora acentos, espaços e maiúsculas', () => {
  assert.equal(normalizeHeader('Data de Celebração do Contrato'), 'datadecelebracaodocontrato');
  assert.equal(normalizeHeader('precoContratual'), 'precocontratual');
});

test('buildColumnMap identifica colunas obrigatórias em falta', () => {
  const { missingRequired } = buildColumnMap(['adjudicante', 'adjudicatarios']);
  assert.deepEqual(missingRequired, ['valorEuro', 'tipoProcedimento', 'dataCelebracao']);
});

test('parseCsv lida com aspas, ";" e quebras de linha dentro de campos', () => {
  const rows = parseCsv('a;b\n"x;1";"linha\nnova"\n');
  assert.deepEqual(rows, [['a', 'b'], ['x;1', 'linha\nnova']]);
});

test('importa CSV no formato dados.gov.pt', async () => {
  const { contracts, skipped, columns } = await importContractsFile(fixture('dadosgov-sample.csv'), 'contratos.csv');
  assert.deepEqual(columns.missingRequired, []);
  assert.equal(contracts.length, 3);
  assert.equal(skipped, 1);
  const first = contracts[0];
  assert.equal(first.nifAdjudicante, '501306099');
  assert.equal(first.adjudicatario, 'Empresa Exemplo Lda');
  assert.equal(first.valorEuro, 19950);
  assert.equal(first.dataCelebracao, '2025-02-10');
  assert.equal(first.tipoProcedimento, 'Ajuste Direto Regime Geral');
});

test('importa CSV exportado da pesquisa do base.gov.pt', async () => {
  const { contracts, columns } = await importContractsFile(fixture('basegov-export-sample.csv'), 'export.csv');
  assert.deepEqual(columns.missingRequired, []);
  assert.equal(contracts.length, 2);
  assert.equal(contracts[1].valorEuro, 145000.5);
  assert.equal(contracts[1].dataCelebracao, '2025-01-15');
});

test('importa XLSX', async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Contratos');
  ws.addRow(['idcontrato', 'tipoprocedimento', 'adjudicante', 'adjudicatarios', 'precoContratual', 'dataCelebracaoContrato']);
  ws.addRow(['1', 'Ajuste Direto Regime Geral', '501306099 - Município de Lisboa', '509111222 - Empresa A', 19990, new Date('2025-05-02T00:00:00Z')]);
  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  const { contracts } = await importContractsFile(buffer, 'contratos.xlsx');
  assert.equal(contracts.length, 1);
  assert.equal(contracts[0].valorEuro, 19990);
  assert.equal(contracts[0].dataCelebracao, '2025-05-02');
});

test('ficheiro sem colunas reconhecidas devolve as obrigatórias em falta', async () => {
  const { contracts, columns } = await importContractsFile(Buffer.from('foo,bar\n1,2\n'), 'x.csv');
  assert.equal(contracts.length, 0);
  assert.equal(columns.missingRequired.length, 5);
});
