## Lancer

- Ouvrir le projet dans le Dev Container défini par `.devcontainer/devcontainer.json` ; sa création exécute `npm ci` ; `runServices` lance `dev`, `app-api` et `data-mock`.
- Depuis `/workspace`, `npm run dev` lance React/Vite sur le port 5173 ; `compose.yaml` lance par défaut `web`, `app-api` et `data-mock` ; `dev` est derrière le profil `dev`.
- `web/src/App.tsx` affiche les espaces de navigation ; `web/src/components/app-sidebar.tsx` définit Nouveau Brief, Projets et Informations, avec un appel Data depuis `web/src/pages/NewBriefPage.tsx`.

- `docker compose -f compose.production.yaml up --build -d` teste la production sur 8080 avec cache autonome ; `docs/deploiement.md` décrit la publication manuelle Render.

## Règles

- Exécuter `npm test`, `npm run lint`, `npm run format:check` et `npm run build` ; `.github/workflows/ci.yml` applique les mêmes contrôles après `npm ci`.
- Développer les composants React dans `web/src/` ; `web/src/main.tsx` monte `App` et `web/tsconfig.json` configure TypeScript.
- `web/components.json` configure shadcn/ui ; ajouter les composants depuis le Dev Container avec `npx shadcn@latest add <composant> -c web` et utiliser l’alias `@/` vers `web/src/`.
- `web/src/pages/NewBriefPage.tsx` valide le formulaire et appelle `web/src/services/data-api.ts` ; envoyer à `/ask` le type, le brief et les notes, plus région, catégorie et type de client si renseignés ; garder le nom du client local. Les sliders et `openapi.yaml` vont de 0 à 10.
- `web/package.json` définit le build avec `tsc --noEmit` puis `vite build` ; `npm test` vérifie la validation Zod de `web/src/schemas/new-brief.ts`.
- Une branche par tâche depuis `develop`, avec une pull request vers `develop` suivant `.github/pull_request_template.md`.

## Décisions

- `docs/adr/0002-stack-et-responsabilites.md` conserve la proposition initiale rejetée ; `docs/adr/0009-stack-frontend.md` justifie le frontend retenu et `docs/adr/0005-api-applicative.md` définit React vers Express applicatif puis FastAPI ; le mock Express dédié est documenté dans `docs/adr/0004-service-data-simule.md`.
- `openapi.yaml` version 0.6.0 décrit le contrat validé avec Data pour `GET /health` et `POST /ask`, documenté dans `docs/contrat-data.md` ; le frontend appelle `api/app.mjs`, qui valide puis lit le cache, ou relaie vers `tools/data-mock/app.mjs` ou Data en mode direct ; ils implémentent `/ask` avec contexte facultatif ; suivre `docs/adr/0003-contrat-api-openapi.md` pour le maintenir.
- Suivre le modèle et le registre de `docs/adr/README.md` ; proposer un remplacement avant de modifier une décision acceptée.

- `.env.example` configure `DATA_API_URL` et `DATA_API_TIMEOUT_MS` côté serveur ; `web/.env.example` configure `VITE_APP_API_URL` ; la provenance cache/direct/mock vient de l’API ; ne placer aucun secret dans `VITE_*`.

- `docs/adr/0006-deploiement-render.md` retient Express servant `web/dist/` ; `render.yaml` prépare le service gratuit sur `main` sans publier automatiquement depuis cette session.

- `docs/adr/0007-cache-recommandations.md` décrit `api/cache/recommendations.json` ; générer avec `npm run cache:generate`, faire relire Data/Product et ne pas modifier les réponses à la main. `RECOMMENDATION_MODE=cache` n’appelle jamais Data.

- `docs/adr/0008-sauvegardes-locales.md` définit les projets locaux : `web/src/services/local-projects.ts` valide `givaudan.projects.v1` ; conserver les données invalides, confirmer les suppressions et garder la sauvegarde hors des appels Data.

## À ne pas faire

- Conserver `api/` distinct de `tools/data-mock/` selon `docs/adr/0005-api-applicative.md` ; ne pas ajouter PostgreSQL ou un historique serveur sans nouvelle décision.
- Ne pas effacer les anciennes données locales de `db/data/` ni `api/.env` lors du nettoyage du code ; `.gitignore` les exclut et `compose.yaml` ne les utilise plus.
- Ne pas contourner `.husky/pre-commit` avec `git commit --no-verify` ; installer les dépendances avec `npm install` dans le Dev Container.
