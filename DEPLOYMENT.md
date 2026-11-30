# Déploiement SGS (Cloudflare Pages + Hostless + PostgreSQL)

Aucun secret n'est stocké dans le dépôt : tout passe par des variables d'environnement saisies dans les tableaux de bord.
Tout le déploiement se fait depuis la branche `feature/sgs-production-deployment` ; `main` n'est jamais modifiée.

## 1. Hostless (backend Spring Boot)

| Paramètre | Valeur |
|---|---|
| Dépôt | `malekabdelmaksoud/projet-dintegration-web-site` |
| Branche | `feature/sgs-production-deployment` |
| Runtime | java |
| Framework | spring-boot |
| Build system | docker |
| Working directory | `/` |
| Dockerfile path | `backend/Dockerfile` |
| Build context | `backend` |
| Runtime port | `8080` |
| Instances | `1` |
| Health check (si le champ existe) | `/api/companies` |

Variables d'environnement à saisir manuellement :

| Variable | Valeur |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://sgsdb.db.hostless.cloud:5432/sgsdb?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | `postgres` |
| `SPRING_DATASOURCE_PASSWORD` | *(mot de passe de la base, à saisir uniquement dans Hostless, marqué « secret » si possible)* |
| `CORS_ALLOWED_ORIGINS` | domaine Pages exact, ex. `https://<projet>.pages.dev` ; plusieurs valeurs séparées par des virgules ; `https://*.<projet>.pages.dev` autorise aussi les URL de prévisualisation |
| `JAVA_TOOL_OPTIONS` | *(facultatif)* `-Xmx384m` si la mémoire du plan gratuit est serrée |
| `APP_UPLOAD_DIR` | *(facultatif)* dossier des rapports, par défaut `/data/uploads/reports` |

`PORT` est normalement fourni par Hostless ; à défaut l'application écoute sur 8080.
Si une variable obligatoire manque, l'application refuse de démarrer (« Could not resolve placeholder ») : elle ne retombe jamais sur H2.
Si `CORS_ALLOWED_ORIGINS` est définie mais vide, l'application démarre mais refuse toutes les origines.
Le schéma est créé / complété au démarrage (`ddl-auto=update` : aucune suppression de données).

Vérification après déploiement : ouvrir `https://<backend>/api/companies` → doit afficher `[]` (ou la liste des entreprises).

## 2. Cloudflare Pages (frontend Angular)

À la création du projet Pages (Connect to Git) :

| Paramètre | Valeur |
|---|---|
| Dépôt | `malekabdelmaksoud/projet-dintegration-web-site` |
| **Production branch** | `feature/sgs-production-deployment` (à changer : la valeur par défaut est `main`) |
| Framework preset | None (ou Angular) |
| Root directory | `frontend` |
| Build command | `npm install && npm run build` |
| Build output directory | `dist/sgs-frontend/browser` |

Variables (section **Production**) :

| Variable | Valeur |
|---|---|
| `NODE_VERSION` | `20` |
| `API_URL` | URL publique du backend Hostless, ex. `https://<backend>.hostless.cloud` (`/api` est ajouté automatiquement) |

Remarques :
- Pages sépare les variables **Production** et **Preview**. Si la branche n'est pas définie comme Production branch, le site est un déploiement « Preview » : `API_URL` doit alors être saisie aussi dans **Preview**, et l'adresse est `https://feature-sgs-production-deployment.<projet>.pages.dev`.
- `npm run build` exécute d'abord `scripts/set-api-url.mjs`, qui écrit `API_URL` dans `environment.prod.ts`. Sur Cloudflare, le build **échoue** si `API_URL` manque ou n'est pas en `https://`.
- L'application n'a pas de routeur (navigation par onglets) : aucun fichier `_redirects` n'est nécessaire.

Ordre conseillé : 1) backend Hostless → 2) noter son URL → 3) projet Pages avec `API_URL` → 4) noter le domaine Pages → 5) renseigner `CORS_ALLOWED_ORIGINS` dans Hostless et redémarrer le service.

## 3. Développement local (inchangé)

```powershell
cd backend ; mvn spring-boot:run        # H2 fichier, API sur :8080
cd frontend ; npm install ; npm start   # :4200, /api redirigé par proxy.conf.json
```

## 4. Rapports déposés : problème de persistance

Les rapports (PDF/DOC/DOCX) sont écrits sur le disque du conteneur (`APP_UPLOAD_DIR`). Sans volume persistant, **ils disparaissent à chaque redéploiement ou redémarrage**, alors que la base garde le nom du fichier (le téléchargement répond alors « Fichier introuvable »). La fonctionnalité est conservée telle quelle. Options gratuites compatibles :

1. **Volume persistant Hostless**, s'il existe sur votre plan : le monter sur `/data/uploads` (aucun changement de code).
2. **Cloudflare R2** (10 Go gratuits, API compatible S3) : il faudra `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
3. **Supabase Storage** (1 Go gratuit) : URL du projet + clé de service.
4. **Stockage dans PostgreSQL** (colonne `bytea`) : aucun service en plus, mais la limite de stockage de la base s'applique (voir §6).

## 5. Préparation du dépôt (avant le premier commit)

`backend/target/` (dont `sgs-1.0.0.jar`) et `backend/data/sgsdb.mv.db` sont **déjà suivis par git dans `main`**. Ils doivent être retirés de l'index (les fichiers restent sur le disque) :

```powershell
git rm -r --cached backend/target backend/data
```

Ils restent présents dans l'historique des commits passés. Si `sgsdb.mv.db` contient de vraies données d'étudiants, considérez-les comme exposées dans l'historique du dépôt.
Utiliser `git add` avec des chemins explicites (pas `git add -A`) : `package-lock.json` à la racine et `.github/` ne font pas partie du déploiement.

## 6. Limites et risques du plan gratuit

- **Non vérifié :** je n'ai pas pu lire de documentation officielle de Hostless. Une source externe indique que le plan gratuit est surtout destiné aux sites statiques (0,5 vCPU et 1 GiB de RAM partagés, 256 MiB de stockage de base partagé). Un conteneur Java peut donc dépasser le plan gratuit ou demander un plan payant : **vérifiez le coût affiché avant de confirmer la création du service**, et n'acceptez aucun upgrade payant.
- Instance unique : redémarrages et premier appel lent possibles.
- Pool de connexions limité à 5 (`spring.datasource.hikari.maximum-pool-size`).
- Aucune authentification dans l'application : toute personne connaissant l'URL de l'API peut lire et modifier les données.
- `sslmode=require` chiffre la connexion sans vérifier le certificat ; utiliser `verify-full` si Hostless fournit son certificat CA.
