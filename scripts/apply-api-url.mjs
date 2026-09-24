import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/environments/environment.prod.ts', import.meta.url);
const SAME_ORIGIN = 'same-origin';
const raw = (process.env.API_URL ?? '').trim();
const apiUrl = raw.replace(/\/+$/, '');

if (!apiUrl) {
  console.error(
    '[apply-api-url] Falta la variable API_URL.\n' +
      '  Define la URL del API, por ejemplo: API_URL=https://iecmcr.onrender.com/api\n' +
      `  Si el API se sirve bajo el mismo dominio que el portal, usa API_URL=${SAME_ORIGIN}`,
  );
  process.exit(1);
}

const value = apiUrl === SAME_ORIGIN ? '/api' : apiUrl;

if (value !== '/api' && !/^https?:\/\/.+/.test(value)) {
  console.error(`[apply-api-url] API_URL invalido: ${raw}`);
  process.exit(1);
}

const source = await readFile(FILE, 'utf8');

if (!/apiUrl: '[^']*'/.test(source)) {
  console.error('[apply-api-url] No se encontro la propiedad apiUrl en environment.prod.ts');
  process.exit(1);
}

const updated = source.replace(/apiUrl: '[^']*'/, `apiUrl: '${value}'`);

await writeFile(FILE, updated);
console.log(`[apply-api-url] apiUrl = ${value}`);
