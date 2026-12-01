#!/usr/bin/env node
/**
 * Importa um ficheiro de contratos (XLSX/CSV do Portal BASE / dados.gov.pt) para data/contracts.json.
 * Uso: npm run import -- caminho/para/contratos.xlsx [--append]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { importContractsFile } from '../server/adapters/baseOpenDataImporter.js';
import { createContractStore } from '../server/services/contractStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const mode = args.includes('--append') ? 'append' : 'replace';

if (!file) {
  console.error('Uso: npm run import -- <ficheiro.xlsx|ficheiro.csv> [--append]');
  process.exit(1);
}

const dataFile = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'contracts.json');
const { contracts, skipped, columns } = await importContractsFile(fs.readFileSync(file), path.basename(file));

if (columns.missingRequired.length) {
  console.error(`Colunas obrigatórias não reconhecidas: ${columns.missingRequired.join(', ')}`);
  console.error(`Colunas do ficheiro não mapeadas: ${columns.unmapped.join(', ')}`);
  console.error('Adicione o nome da coluna a COLUMN_ALIASES em server/adapters/baseOpenDataImporter.js.');
  process.exit(2);
}

const store = createContractStore({ dataFile });
const meta = store.importContracts(contracts, { mode });
const analyzed = store.getAnalyzed();
const high = analyzed.filter(c => c.riskLevel === 'ELEVADO').length;
const medium = analyzed.filter(c => c.riskLevel === 'MÉDIO').length;

console.log(`Importados: ${contracts.length} (ignoradas ${skipped} linhas sem entidades ou data)`);
console.log(`Total guardado: ${meta.count} contratos em ${dataFile}`);
console.log(`Risco elevado: ${high} · médio: ${medium}`);
