import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/environments/environment.prod.ts', import.meta.url);
const apiUrl = (process.env.API_URL ?? '').trim().replace(/\/+$/, '');

if (!apiUrl) {
  console.log('[apply-api-url] API_URL no definido, se conserva el valor del archivo.');
  process.exit(0);
}

if (!/^https?:\/\/.+/.test(apiUrl)) {
  console.error(`[apply-api-url] API_URL invalido: ${apiUrl}`);
  process.exit(1);
}

const source = await readFile(FILE, 'utf8');
const updated = source.replace(/apiUrl: '[^']*'/, `apiUrl: '${apiUrl}'`);

if (updated === source) {
  console.error('[apply-api-url] No se encontro la propiedad apiUrl en environment.prod.ts');
  process.exit(1);
}

await writeFile(FILE, updated);
console.log(`[apply-api-url] apiUrl = ${apiUrl}`);
