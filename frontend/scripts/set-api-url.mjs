// Génère src/environments/environment.prod.ts à partir de la variable API_URL.
// Lancé automatiquement par `npm run build` (script "prebuild").
//
//   API_URL = URL publique du backend Hostless, ex. https://<votre-backend>.hostless.cloud
//             (le suffixe /api est ajouté automatiquement s'il manque)
//
// - Sur Cloudflare Pages (variable CF_PAGES définie) : le build échoue si API_URL manque ou est invalide.
// - En local : sans API_URL, le fichier environment.prod.ts est laissé tel quel.
import { writeFileSync } from 'node:fs';

const target = new URL('../src/environments/environment.prod.ts', import.meta.url);
const raw = (process.env.API_URL ?? '').trim();
const onPages = Boolean(process.env.CF_PAGES);

function fail(message) {
  console.error(`[set-api-url] ERREUR : ${message}`);
  process.exit(1);
}

if (!raw) {
  if (onPages) fail("la variable d'environnement API_URL n'est pas définie dans Cloudflare Pages.");
  console.warn('[set-api-url] API_URL absente : environment.prod.ts conservé tel quel (apiUrl = "/api").');
  process.exit(0);
}

let url;
try {
  url = new URL(raw);
} catch {
  fail('API_URL n\'est pas une URL valide (exemple : https://mon-backend.hostless.cloud).');
}
const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
if (url.protocol !== 'https:' && !isLocal) fail('API_URL doit commencer par https://.');

let base = url.origin + url.pathname.replace(/\/+$/, '');
if (!base.endsWith('/api')) base += '/api';

writeFileSync(
  target,
  `/** Fichier généré par scripts/set-api-url.mjs : ne pas modifier à la main. */
export const environment = {
  production: true,
  apiUrl: ${JSON.stringify(base)},
};
`,
);
console.log(`[set-api-url] apiUrl de production = ${base}`);
