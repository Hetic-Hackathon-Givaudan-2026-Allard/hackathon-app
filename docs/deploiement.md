# Déploiement Render

Le service existant est [givaudan-app.onrender.com](https://givaudan-app.onrender.com/). Le cache ajouté dans cette branche sera public après fusion et déploiement. Aucun déploiement ni changement de compte Render n’est effectué depuis cette branche.

## Architecture actuelle

Express sert le build React, `/health`, `/examples` et `/ask` sur un même domaine. En production, `RECOMMENDATION_MODE=cache` ne fait aucun appel au service Data et utilise les réponses réelles livrées dans l’image. Le développement peut rester en mode `direct` pour appeler le mock ou FastAPI local.

Les onglets actuels utilisent l’état React, sans route navigateur dédiée. Les chemins inconnus retournent 404. L’image ne contient ni serveur Vite ni secrets locaux.

Décisions : [ADR-0006](adr/0006-deploiement.md) pour l’hébergement et [ADR-0007](adr/0007-cache-recommandations.md) pour le cache.

## Vérifier localement

Depuis le terminal local, à la racine :

```shell
docker compose -f compose.production.yaml up --build -d
```

Ouvrir [http://localhost:8080](http://localhost:8080). Choisir un exemple, soumettre, vérifier le résultat précalculé et sa date. Modifier un slider : une saisie non connue doit proposer les exemples plutôt qu’une erreur ou un `no_match`.

Depuis le Dev Container :

```shell
node scripts/check-production.mjs http://host.docker.internal:8080
```

Le lancement n’utilise aucun service Data ni mock. Arrêter uniquement ce test avec :

```shell
docker compose -f compose.production.yaml down
```

La génération et les relectures sont documentées dans [cache-recommandations.md](cache-recommandations.md). Les recommandations des dix cas actuels ont été validées par les Data/IA et les Product, selon la confirmation d’Adrien du 2026-12-06. Toute régénération du cache nécessite une nouvelle relecture.

## Configuration

| Variable                    | Moment    | Rôle                                                |
| --------------------------- | --------- | --------------------------------------------------- |
| `NODE_ENV=production`       | Exécution | Active la distribution du build React               |
| `PORT`                      | Exécution | Port fourni par Render ; écoute sur `0.0.0.0`       |
| `RECOMMENDATION_MODE=cache` | Exécution | Aucun appel Data, JSON lu au démarrage              |
| `RECOMMENDATION_CACHE_PATH` | Exécution | Facultatif ; sinon `api/cache/recommendations.json` |
| `DATA_API_URL`              | Exécution | Utilisé uniquement en mode `direct`                 |
| `DATA_API_TIMEOUT_MS`       | Exécution | Délai Data en mode direct ; 30000 par défaut        |

Le frontend utilise une adresse relative en production. `VITE_APP_API_URL` concerne seulement le développement. L’ancien `VITE_DATA_API_MODE` n’est plus utilisé : la provenance vient de l’API. Ne placer aucun secret dans `VITE_*`, un argument Docker ou le dépôt.

## Déployer manuellement dans Render

Pour le service déjà créé :

1. Faire relire les cas/réponses et les changements, puis ouvrir la PR vers `develop` et intégrer le code validé dans `main` suivant le processus de l’équipe.
2. Dans **Environment**, vérifier `RECOMMENDATION_MODE=cache`. Le Blueprint déclare ce réglage ; un service créé manuellement doit le recevoir explicitement. Un ancien `DATA_API_URL` n’est pas utilisé en mode cache et peut être supprimé.
3. Vérifier la branche `main`, Docker, le plan **Free**, la région Frankfurt et le contrôle de santé `/health`. Conserver la commande Docker par défaut et le `PORT` fourni par Render.
4. Laisser le déploiement se déclencher après succès des contrôles de `main`. Si nécessaire, déclencher un redéploiement manuel du commit validé.
5. Vérifier en HTTPS `/health`, `/examples`, un exemple de chaque univers et une saisie inconnue. Vérifier l’indicateur de cache puis refaire le parcours avec toutes les machines éteintes.
6. Renseigner le commit réellement déployé dans le README. Ne pas déplacer automatiquement les tags d’évaluation.

Pour recréer un service, **New → Blueprint** permet de choisir le dépôt et `main` afin d’appliquer `render.yaml`. Autoriser l’accès au seul dépôt nécessaire et vérifier qu’aucun service payant ni base n’est ajouté. Avec **New → Web Service**, sélectionner Docker et le `Dockerfile` racine, contexte `.`, puis reprendre les paramètres ci-dessus. Le dernier étage Docker est `production`.

## CI et retour arrière

La CI exécute tests, lint, formatage et build, puis construit l’image et vérifie le parcours cache avec `scripts/check-production.mjs`. Elle ne contacte pas Data et ne nécessite aucun secret Render. `render.yaml` active `checksPass` sur `main`.

Pour revenir en arrière, désactiver temporairement les déploiements automatiques, restaurer depuis les événements Render une version fonctionnelle disponible (l’offre gratuite limite les versions de rollback), ou redéployer un commit connu. Vérifier le formulaire et le commit restauré ; corriger `main` avant de réactiver les déploiements automatiques. Si le rollback revient à une version sans cache, sa disponibilité dépendra de sa configuration Data antérieure.

Le service gratuit se met en veille et reste soumis aux quotas. Ouvrir le site avant la démo pour le réveiller. L’objectif est de le conserver jusqu’au 31 décembre 2026 ; vérifier régulièrement le lien. Le JSON versionné survit aux reconstructions, car il est dans l’image, et n’est pas écrit sur un disque temporaire au runtime.
