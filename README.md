# HETIC — Hackathon Givaudan 2026

Déploiement public : [givaudan-app.onrender.com](https://givaudan-app.onrender.com/). La version publique correspond au dernier déploiement de `main` ; les modifications d’une branche ne sont visibles qu’après fusion et déploiement. Guide : [docs/deploiement.md](docs/deploiement.md). Aucune URL Data publique n’est nécessaire en mode cache.

Application de recommandation de parfums et d’arômes à partir d’un brief client et de cinq préférences, avec un contexte facultatif (marché, catégorie et type de client). Le frontend React, TypeScript et Vite utilise shadcn/ui. Le service Data réel est développé avec FastAPI dans un dépôt distinct.

Pour développer sans dépendre de la machine Data, `tools/data-mock/` expose un service Express autonome. Il ne contient ni IA ni catalogue réel : les produits sont fictifs et le score est fixé à 85 %. La provenance du résultat identifie cette simulation. Il n’y a ni authentification ni stockage serveur des briefs ; les projets sont conservés uniquement dans le navigateur.

## Lancement complet avec Docker Compose

Prérequis : Git, accès au dépôt et Docker Desktop démarré, ou Docker Engine avec Compose v2 sous Linux. VS Code, Node.js et Ollama ne sont pas nécessaires pour ce parcours.

```shell
git clone https://github.com/Hetic-Hackathon-Givaudan-2026-Allard/hackathon-app.git
cd hackathon-app
docker compose up
```

Compose construit les images si nécessaire et lance `data-mock`, `app-api` et `web`. Le frontend attend la santé de l’API applicative. Ouvrir [http://localhost:5173](http://localhost:5173). La santé de l’API applicative est accessible sur [http://localhost:3000/health](http://localhost:3000/health). La santé du mock est accessible sur [http://localhost:8000/health](http://localhost:8000/health). Les ports sont publiés uniquement sur la machine locale.

Après modification du code ou des dépendances, reconstruire avec `docker compose up --build`. Ce lancement utilise les sources copiées dans l’image ; utiliser le Dev Container ci-dessous pour le rechargement automatique pendant le développement.

Remplir les champs obligatoires du formulaire puis cliquer sur **Découvrir la recommandation**. Pendant la requête, une animation apparaît autour du brief et le bouton devient **Annuler la recherche**, sans effacer la saisie. L’affichage dure au minimum 900 ms pour rester perceptible, sauf si la réduction des mouvements est activée ; une requête déjà plus lente ne subit aucun délai supplémentaire. Un succès affiche une page de recommandation avec le nom, la description, le score, les raisons et les limites ; « Modifier le brief » restaure la saisie ; une erreur API apparaît en toast. Les erreurs de saisie Zod restent sous les champs et l’absence de correspondance reste un résultat dans la page. Seuls le type de produit, le brief et les cinq notes sont obligatoires. Le marché, la catégorie et le type de client sont facultatifs et envoyés uniquement lorsqu’ils sont renseignés, avec les valeurs techniques du contrat. Le nom du client reste local. Les sélecteurs proposent une option « Non précisé » et le type de client peut être désélectionné.

Scénarios du mock uniquement, avec `RECOMMENDATION_MODE=direct` et `DATA_API_URL=http://data-mock:8000` (remplacer uniquement le brief, en gardant les autres champs renseignés) :

| Brief             | Résultat                                                              |
| ----------------- | --------------------------------------------------------------------- |
| Texte libre       | Produit fictif correspondant au type parfum/arôme, score fixe de 85 % |
| `[sans-resultat]` | HTTP 200, `no_match` et message d’absence de correspondance           |
| `[erreur]`        | HTTP 503, erreur simulée affichée en toast                            |
| `[lent]`          | Succès après environ 3 secondes pour observer le loader               |

Le mock attend environ 600 ms par défaut pour rendre le chargement visible ; `[lent]` attend environ 3 secondes. Remplir les autres champs obligatoires pour chacun de ces scénarios.

Effacer réinitialise le formulaire, et annule la requête en cours. Le brief est en lecture seule pendant la recherche. Une modification des autres critères pendant la recherche annule aussi la requête pour ne pas afficher un résultat correspondant à d’anciens critères. Les valeurs initiales des sliders sont 5 ; les entiers de 0 à 10 sont acceptés.

Arrêter avec `Ctrl+C` puis `docker compose down`. Les anciens fichiers `db/data/` et `api/.env`, s’ils existent, ne sont ni utilisés ni effacés.

## Développer dans VS Code

Installer VS Code et Dev Containers. Ouvrir le dossier puis lancer **Dev Containers: Reopen in Container**, ou **Dev Containers: Rebuild Container** si un ancien conteneur existe.

La configuration démarre `dev`, `app-api` et `data-mock`, puis installe les dépendances avec `npm ci`. Dans le terminal du conteneur, depuis `/workspace` :

```shell
npm run dev
```

Ouvrir le port 5173 transféré par VS Code. Arrêter préalablement le service Compose `web` s’il occupe déjà ce port (`docker compose stop web`). L’API applicative reste disponible sur le port 3000 et le mock sur le port 8000. Les sources du frontend sont montées ; Vite recharge les modifications. Après une modification du mock, reconstruire son image avec `docker compose up --build -d data-mock`, ou utiliser `npm run dev:mock` après avoir arrêté son conteneur.

Si le port 5173 est déjà occupé et doit le rester, définir `WEB_PORT=5174` et `CORS_ORIGINS=http://localhost:5174` dans le fichier `.env` racine avant de lancer Compose ; ouvrir alors le port 5174.

## Contrat validé et intégration Data

Le [contrat OpenAPI 0.6.0](openapi.yaml) et le [contrat Data](docs/contrat-data.md) décrivent `POST /ask` : univers, brief et cinq notes obligatoires ; région, catégorie et type de client facultatifs. Le nom du client reste côté applicatif.

**Le frontend et le mock implémentent ce contrat.** Le contexte est facultatif ; le mock valide les valeurs et la compatibilité catégorie/univers sans effectuer de recherche réelle. Les champs facultatifs fournis sont signalés comme non exploités dans les limites de la réponse simulée.

Le service Data a été adapté à `/ask` et Adrien a testé son raccordement local à l’application. Une évolution de ce service doit rester conforme au contrat ; ce test local ne garantit pas sa disponibilité publique. L’API applicative est décrite par l’[ADR-0005](docs/adr/0005-api-applicative.md).

Le parcours est désormais **React → API applicative Express → mock ou FastAPI**. Le frontend n’appelle plus directement Data. L’API applicative dans `api/` est distincte du mock et n’ajoute ni stockage ni authentification.

Copier `.env.example` vers `.env` à la racine pour configurer Compose. `VITE_APP_API_URL` désigne l’API applicative accessible depuis le navigateur (par défaut `http://localhost:3000`). `DATA_API_URL` est uniquement côté serveur (par défaut `http://data-mock:8000`). `DATA_API_TIMEOUT_MS` vaut 30000 par défaut ; conserver un délai inférieur aux 60 secondes du client web. `CORS_ORIGINS` autorise les origines du frontend sur l’API applicative. Aucun secret ne doit être placé dans `VITE_*`.

Pour utiliser FastAPI local sur Mac, définir `DATA_API_URL=http://host.docker.internal:8001`. Pour un service distant, utiliser son URL HTTPS. Redémarrer avec `docker compose up --build -d app-api`. Data n’a pas besoin d’autoriser le navigateur via CORS pour cet appel serveur à serveur. La provenance affichée vient de la réponse API (`cache`, `direct`, `mock`), sans variable de build.

Pour le mode cache, définir `RECOMMENDATION_MODE=cache` puis reconstruire `app-api` ; `DATA_API_URL` n’est pas utilisé dans ce mode.

Dans le Dev Container, le frontend utilise `web/.env.local` (voir `web/.env.example`) et se lance avec `npm run dev`. Après une modification de l’API, reconstruire `docker compose up --build -d app-api`, ou arrêter son conteneur et utiliser `DATA_API_URL=http://data-mock:8000 npm run dev:api` dans le Dev Container. Ne pas lancer deux processus sur le même port. Après une modification du mock : `docker compose up --build -d data-mock`.

L’API valide les entrées avant tout appel distant, limite le corps à 64 Kio, vérifie la réponse et l’univers du produit, puis relaie `success`, `no_match` et les erreurs Data conformes 422/503. Elle retourne 503 si Data est inaccessible, 504 en cas de délai dépassé et 502 en cas de réponse incompatible. Les détails techniques des exceptions ne sont pas exposés. `GET /health` vérifie uniquement que l’API répond, sans tester la disponibilité de Data.

Les scénarios `[sans-resultat]`, `[erreur]` et `[lent]` passent par le relais. Pour tester le délai dépassé avec `[lent]`, définir temporairement `DATA_API_TIMEOUT_MS=1000` puis redémarrer `app-api` ; rétablir 30000 après le test. Les schémas de `api/contract.mjs`, du mock et du client web sont maintenus manuellement avec `openapi.yaml`.

## Composants shadcn/ui

shadcn/ui est configuré dans `web/` avec Tailwind CSS et l’alias `@/` vers `web/src/`, selon le [guide officiel Vite](https://ui.shadcn.com/docs/installation/vite). Les composants sont ajoutés comme fichiers source dans le projet, pas comme un service Docker.

Depuis le terminal du Dev Container, à la racine du dépôt, ajouter uniquement les composants nécessaires, par exemple :

```shell
npx shadcn@latest add button -c web
```

La configuration se trouve dans `web/components.json`, les styles dans `web/src/index.css` et l’utilitaire `cn` dans `web/src/lib/utils.ts`. `npm ci` installe les dépendances au prochain démarrage du Dev Container ; aucun service supplémentaire n’est requis.

## Structure et décisions

| Chemin                                         | Rôle                                                       |
| ---------------------------------------------- | ---------------------------------------------------------- |
| `web/src/pages/NewBriefPage.tsx`               | Formulaire, validation, envoi et états de la requête       |
| `web/src/schemas/new-brief.ts`                 | Validation Zod du formulaire                               |
| `web/src/services/data-api.ts`                 | Conversion vers le contrat Data et validation des réponses |
| `web/src/components/recommendation-result.tsx` | Produit recommandé ou absence de résultat                  |
| `api/`                                         | API applicative, validation et relais HTTP vers Data       |
| `tools/data-mock/app.mjs`                      | Routes Express et données simulées                         |
| `Dockerfile`, `compose.yaml`                   | Images et lancement complet                                |
| `.devcontainer/`                               | Poste de développement VS Code                             |
| `docs/adr/`                                    | Décisions, dont ADR-0004 pour le mock                      |

Le [registre des ADR](docs/adr/README.md) distingue la proposition initiale **0002 rejetée** des décisions acceptées. L’[ADR-0009](docs/adr/0009-stack-frontend.md) justifie React, TypeScript, Vite, Tailwind CSS et shadcn/ui. Les ADR [0005](docs/adr/0005-api-applicative.md), [0006](docs/adr/0006-deploiement.md), [0007](docs/adr/0007-cache-recommandations.md) et [0008](docs/adr/0008-sauvegardes-locales.md) décrivent respectivement le relais Express, Render, le cache et les projets locaux. Leur acceptation technique ne vaut pas validation métier des exemples par Data et Product.

## Vérifications

Depuis `/workspace`, dans le Dev Container :

```shell
npm run lint
npm run format:check
npm test
npm run build
```

La CI exécute ces contrôles après `npm ci`. Les tests couvrent le formulaire, le client HTTP, les sauvegardes locales (compatibilité, modifications, recherche et filtres), le contrat du mock, le relais applicatif et le cache. Le build vérifie TypeScript et construit Vite ; il ne valide pas la qualité de l’IA. `npm run format` corrige la mise en forme.

## Préparation de production

L’image `production` du `Dockerfile` construit React et démarre Express seul pour l’interface, `/ask`, `/health` et `/examples`. Les appels frontend utilisent la même origine ; aucune adresse `localhost` n’est intégrée comme cible API dans ce build. Le développement conserve Vite et `compose.yaml`.

Test autonome avec recommandations réelles précalculées :

```shell
docker compose -f compose.production.yaml up --build -d
```

Ouvrir [http://localhost:8080](http://localhost:8080), puis arrêter avec `docker compose -f compose.production.yaml down`. Le [guide](docs/deploiement.md) décrit les tests, les variables Render, la création manuelle du service et le rollback. [ADR-0006](docs/adr/0006-deploiement.md) compare les hébergements. La CI vérifie l’image sans la publier.

## Recommandations précalculées

La production utilise désormais `RECOMMENDATION_MODE=cache` : aucun appel au service Data. Dix cas fictifs et leurs réponses réelles sont livrés dans `api/cache/`, avec versions, dates et clés SHA-256. Les recommandations précalculées ont été validées par les Data/IA et les Product, comme confirmé par Adrien le 2026-12-06. Cette confirmation ne renseigne pas la date exacte des relectures. Ils proviennent du moteur de classement actuel, sans modèle d’IA.

Le frontend propose les exemples du type sélectionné (parfum ou arôme), qui remplissent tout le formulaire sans envoyer la demande. Le résultat affiche sa provenance. Une saisie inconnue ouvre une modale : « Choisir un exemple disponible » mène aux exemples sous le header et les met temporairement en évidence pendant 6 secondes, sans effacer la saisie. Choisir ensuite un exemple remplace les critères. Une demande absente du cache n’est pas présentée comme une absence de produit pertinent. En développement, `RECOMMENDATION_MODE=direct` conserve les appels au service configuré.

Le [guide du cache](docs/cache-recommandations.md) décrit la génération locale (`npm run cache:generate -- --url http://host.docker.internal:8001` depuis le Dev Container), les relectures et le déploiement. La production locale sur 8080 ne lance plus de mock ; elle sert le cache embarqué. Dans Render, renseigner `RECOMMENDATION_MODE=cache` si le service a été créé manuellement. Les commandes locales ne publient pas l’application ; la procédure Render est décrite dans le guide de déploiement.

## Projets enregistrés dans le navigateur

Après une recommandation réussie, **Enregistrer dans mes projets** conserve le brief, tous les paramètres et une copie du résultat (produit, score, raisons, limites, provenance et versions disponibles). L’onglet **Projets** permet de consulter cette copie, organiser le projet, réutiliser le formulaire sans lancer de recherche et supprimer une sauvegarde après confirmation.

Les projets sont triés du plus récent au plus ancien et restent après rechargement. Enregistrer plusieurs fois le même formulaire et le même résultat ne crée pas de doublon ; une date de réception différente, seule, ne crée pas un nouveau projet. Une régénération du cache ne modifie pas les résultats déjà enregistrés.

**Sauvegardé uniquement dans ce navigateur. Ces données peuvent être effacées et ne sont pas synchronisées.** La clé `givaudan.projects.v1` de localStorage contient un format JSON versionné et validé par `web/src/services/local-projects.ts`. Le navigateur, le profil et l’origine (protocole, domaine, port) déterminent le stockage : les projets de localhost:5173, localhost:8080 et Render sont distincts. Aucune sauvegarde n’est envoyée à une API, aucune authentification ni base serveur n’est ajoutée.

Sur un navigateur partagé, les autres personnes utilisant le profil peuvent consulter les projets. Ne pas y conserver de secrets ni d’informations client sensibles ; utiliser des données fictives pour la démonstration. La suppression des données du site ou la fin d’une session privée peut effacer les sauvegardes. Une erreur de quota ou d’accès produit un message ; un document illisible ou de version inconnue est conservé sans écrasement automatique. Le formulaire de recommandation reste utilisable.

La décision est dans [ADR-0008](docs/adr/0008-sauvegardes-locales.md). Tests manuels : enregistrer un exemple, recharger, ouvrir Projets, consulter, réutiliser et vérifier tous les paramètres, puis annuler et confirmer une suppression. Les tests automatisés couvrent aussi les doublons, les formats invalides et les erreurs de stockage.

### Organisation des projets locaux

Dans **Projets**, « Organiser le projet » permet de modifier le nom (1 à 120 caractères), une note personnelle (5 000 caractères maximum) et le statut : À préparer, À présenter, Présenté ou Archivé. La recherche porte sur le nom du projet, le client et le produit ; elle se combine aux filtres de type et de statut. « Réinitialiser » efface ces critères. Les projets archivés restent visibles tant qu’aucun filtre ne les exclut.

La clé `givaudan.projects.v1` reste compatible avec les anciennes sauvegardes : les champs manquants reçoivent le nom du produit, une note vide et le statut À préparer à la lecture, sans écriture automatique. Les métadonnées sont enregistrées lors d’une modification explicite, sans changer l’identifiant, la date d’enregistrement, le brief ni le résultat. Une erreur laisse la fenêtre ouverte et conserve les anciennes données. Aucun appel Data n’est déclenché par l’organisation.

« Réutiliser ce brief » préremplit Nouveau Brief sans recherche automatique ; un message rappelle que le projet d’origine est conservé. Les notes et le statut ne sont pas repris dans la demande Data. Un résultat modifié peut être enregistré séparément ; le dédoublonnage existant s’applique si la demande et le résultat sont identiques.

## Informations dans l’application

L’onglet **Informations** remplace l’ancienne page Réglages. `web/src/pages/InformationPage.tsx` présente les fonctionnalités, les réponses précalculées et les sauvegardes locales. Ses trois rubriques sont des accordéons fermés par défaut, ouvrables indépendamment : fonctionnalités disponibles, réponses précalculées, projets et sauvegardes. Elles expliquent aussi la recherche, les filtres, les statuts et la réutilisation des briefs.

## Navigation et interface

La sidebar est repliée par défaut ; elle donne accès à Nouveau Brief, Projets et Informations. Son pied affiche John Doe et une adresse fictive, signalés comme profil de démonstration : aucune authentification n’est ajoutée. Le brief est au centre du parcours, les exemples sont proposés en dessous et les sections « Profil recherché » et « Contexte du client » se déplient. Le résumé du style indique les notes envoyées, initialisées à 5/10.
