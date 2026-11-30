/**
 * Production. La valeur de apiUrl est réécrite avant chaque `npm run build`
 * par scripts/set-api-url.mjs à partir de la variable d'environnement API_URL
 * (à définir dans Cloudflare Pages). Sur Cloudflare, le build échoue si API_URL manque.
 */
export const environment = {
  production: true,
  apiUrl: '/api',
};
