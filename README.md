# SGS — Système de Gestion et de Suivi des Stages

Application web de gestion des stages pour un établissement universitaire (ISET Sidi Bouzid).

## Stack
- Backend : Java 17, Spring Boot 3, Spring MVC, Spring Data JPA, Validation
- Frontend : **Angular 19** (composants standalone, signals) — conforme au cahier des charges.
- Base de données : H2 en développement (facilement remplaçable par PostgreSQL/MySQL)
- Architecture : MVC en couches (Controller → Service → Repository → Entity)

## Démarrage
### Prérequis
Java 17+, Maven 3.9+, Node.js 20+ et npm (Angular CLI est installé via `npm install`).

### Backend
```powershell
cd backend
mvn spring-boot:run
```
API : http://localhost:8080/api — les rapports déposés sont enregistrés dans `backend/uploads/reports`.

### Frontend
Dans un deuxième terminal :
```powershell
cd frontend
npm install
npm start
```
Interface : http://localhost:4200 — les appels `/api/...` sont redirigés automatiquement vers Spring Boot (port 8080) grâce à `frontend/proxy.conf.json`. Il faut donc lancer le backend **avant** le frontend, et relancer `npm start` si vous modifiez ce fichier.

## Fonctionnalités
**MVP (v1.0)**
- Gestion des entreprises, publication des offres, candidatures et traitement (accepter / refuser / à compléter)

**Version 1.1**
- Offres : recherche + filtres (texte, entreprise, statut), fermeture / réouverture d'une offre
- Candidature acceptée → création du **stage**
- **Convention** : BROUILLON → EN_ATTENTE → VALIDEE / REFUSEE (motif obligatoire), génération imprimable / PDF
- **Encadrants** académique et professionnel
- Cycle du stage : PREVU → EN_COURS → RAPPORT_DEPOSE → CLOTURE (règles de transition contrôlées côté serveur)
- **Journal d'activités** hebdomadaire + commentaires des encadrants
- **Rapport** : dépôt (PDF/DOC/DOCX, 10 Mo max) et téléchargement
- **Évaluation** par les deux encadrants (4 critères /20) et **note finale** calculée (60 % académique + 40 % professionnel, 2 décimales)
- **Tableau de bord** : totaux, stages/candidatures par statut, stages par entreprise, note moyenne, export CSV (Excel)

## Principaux endpoints
| Méthode | Route | Rôle |
|---|---|---|
| GET/POST | `/api/offers`, `/api/companies`, `/api/applications` | MVP |
| PATCH | `/api/offers/{id}/status` | Fermer / rouvrir une offre |
| POST | `/api/internships/from-application/{id}` | Créer un stage |
| PATCH | `/api/internships/{id}/convention` | Statut de la convention |
| PATCH | `/api/internships/{id}/supervisors` | Encadrants |
| POST | `/api/internships/{id}/advance` | Démarrer / clôturer |
| GET/POST | `/api/internships/{id}/journal` | Journal |
| POST/GET | `/api/internships/{id}/report` | Dépôt / téléchargement du rapport |
| GET/POST | `/api/internships/{id}/evaluations` | Évaluations |
| GET | `/api/stats`, `/api/stats/export.csv` | Statistiques |

## Statuts
Demande : BROUILLON, EN_ATTENTE, A_COMPLETER, ACCEPTEE, REFUSEE.
Stage : PREVU, EN_COURS, RAPPORT_DEPOSE, CLOTURE.

## Reste à faire (cahier des charges)
- Comptes, authentification et rôles (étudiant, encadrant, chef de département, responsable, admin)
- Validation des offres par le responsable avant publication
- Notifications par e-mail
- Paramétrage par département (types de stage, pondération, grille d'évaluation)
- Interface en français et en arabe
- Migration vers PostgreSQL + déploiement Docker

> Les règles encore à confirmer dans le cahier des charges (comptes étudiants, cardinalité des encadrants, pondération de la note) sont à valider avec l'établissement.
