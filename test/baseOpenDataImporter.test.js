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

test('formato real do IMPIC (dados.gov.pt, 2026): entidades chave=valor, datas Excel, CPV', async () => {
  const { buildColumnMap, rowToContract } = await import('../server/adapters/baseOpenDataImporter.js');
  // Cabeçalhos e linha copiados do ficheiro contratos2025.xlsx (2026-12-06); entidades fictícias.
  const headers = 'idcontrato|nAnuncio|TipoAnuncio|idINCM|tipoContrato|idprocedimento|tipoprocedimento|objectoContrato|descContrato|adjudicante|adjudicatarios|dataPublicacao|dataCelebracaoContrato|precoContratual|CPV|prazoExecucao|LocalExecucao|fundamentacao|ProcedimentoCentralizado|numAcordoQuadro|DescrAcordoQuadro|precoBaseProcedimento|dataDecisaoAdjudicacao|dataFechoContrato|PrecoTotalEfetivo|regime|justifNReducEscrContrato|tipoFimContrato|CritMateriais|concorrentes|linkPecasProc|Observacoes|ContratEcologico|Ano|fundamentAjusteDireto'.split('|');
  const columns = buildColumnMap(headers);
  assert.deepEqual(columns.missingRequired, []);
  const row = new Array(headers.length).fill(null);
  const set = (h, v) => { row[headers.indexOf(h)] = v; };
  set('idcontrato', 11070315);
  set('tipoContrato', 'Aquisição de serviços');
  set('tipoprocedimento', 'Ajuste Direto Regime Geral');
  set('objectoContrato', 'Manutenção de viaturas');
  set('adjudicante', 'nifEntContrato=500000001|descEntContrato=Município de Exemplo|codPaisEntContrato=PRT|NUTsCod=PT300|NUTsDesc=Região Autónoma da Madeira|tipoEntidade=Autoridade local');
  set('adjudicatarios', 'nifEntContrato=509000001|descEntContrato=Oficina Exemplo, Lda.|codPaisEntContrato=PRT|adjudicatarioPME=Sim');
  set('dataPublicacao', 45671);
  set('dataCelebracaoContrato', 45650);
  set('precoContratual', 10776);
  set('CPV', 'cpvID=50000000-5|cpvdescricao=Serviços de reparação e manutenção|cpvValor=10776');
  set('regime', 'Código dos Contratos Públicos (DL 111-B/2017)');
  set('concorrentes', 'nifEntContrato=509000001|descEntContrato=Oficina Exemplo, Lda.');
  const c = rowToContract(row, columns, 1, 'impic-2025');
  assert.equal(c.id, '11070315');
  assert.equal(c.adjudicante, 'Município de Exemplo');
  assert.equal(c.nifAdjudicante, '500000001');
  assert.equal(c.adjudicatario, 'Oficina Exemplo, Lda.');
  assert.equal(c.nifAdjudicatario, '509000001');
  assert.equal(c.dataCelebracao, '2024-12-24');
  assert.equal(c.dataPublicacao, '2025-01-14');
  assert.equal(c.valorEuro, 10776);
  assert.equal(c.cpv, '50000000-5 - Serviços de reparação e manutenção');
  assert.equal(c.distrito, 'Região Autónoma da Madeira');
  assert.equal(c.pme, true);
  assert.equal(c.concorrentes, 1);
  assert.match(c.regime, /111-B\/2017/);
});

test('várias entidades no formato do IMPIC e adjudicatário estrangeiro sem NIF', async () => {
  const { parseEntity } = await import('../server/adapters/baseOpenDataImporter.js');
  const e = parseEntity('nifEntContrato=509000001|descEntContrato=Empresa A, Lda.|codPaisEntContrato=PRT;nifEntContrato=-|descEntContrato=Empresa B S.L.U.|codPaisEntContrato=ESP');
  assert.equal(e.all.length, 2);
  assert.equal(e.nif, '509000001');
  assert.equal(e.all[1].nif, null);
  assert.equal(e.all[1].name, 'Empresa B S.L.U.');
});
