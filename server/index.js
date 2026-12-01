import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApp } from './app.js';
import { createContractStore } from './services/contractStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'contracts.json');

const store = createContractStore({ dataFile: DATA_FILE });
const app = createApp({ store });

app.listen(PORT, () => {
  const meta = store.getMeta();
  console.log(`\nLupa Cívica a correr em http://localhost:${PORT}`);
  console.log(`Dados: ${meta.source === 'demo' ? 'demonstração (importe um ficheiro do Portal BASE)' : `${meta.count} contratos importados`}\n`);
});
