# Préparer puis déployer sur Render

**État : préparation locale uniquement. Aucun service Render n’a été créé.** L’URL publique et le commit déployé seront à renseigner dans le README après les manipulations manuelles. Le service Data n’a pas encore d’URL publique.

La décision proposée et les limites des offres sont dans [ADR-0006](adr/0006-deploiement-render.md).

## Fonctionnement

Le build React est copié dans l’image. En production, Express distribue cette interface et reçoit `POST /ask` sur le même domaine ; `/health` vérifie que le serveur répond. Il n’y a pas de serveur Vite en production. Les adresses `localhost` et `host.docker.internal` restent réservées au développement.

Les onglets actuels utilisent l’état React et non des routes navigateur : les chemins inconnus répondent 404. Un futur routage React nécessitera une décision sur les liens directs et leur rechargement.

## Tester localement

Depuis la racine, dans le terminal local :

```shell
docker compose -f compose.production.yaml up --build -d
```

Ouvrir [http://localhost:8080](http://localhost:8080). Ce lancement est indépendant du Compose de développement, ne publie pas le port du mock et conserve un bandeau de simulation. Il utilise le même étage Docker `production` que Render, avec le mode d’affichage `mock` configuré au build.

Tester une demande minimale, le contexte complet et les scénarios `[sans-resultat]`, `[erreur]` et `[lent]`. Dans l’onglet Réseau, les appels vont vers `/ask` sur le port 8080.

Vérification automatisée depuis le Dev Container :

```shell
node scripts/check-production.mjs http://host.docker.internal:8080 --mock
```

Ou, si Node 24 est installé sur la machine locale :

```shell
node scripts/check-production.mjs http://localhost:8080 --mock
```

Arrêter uniquement ce test, sans supprimer de volume :

```shell
docker compose -f compose.production.yaml down
```

## Variables et construction

| Variable              | Moment              | Rôle                                                                                                     |
| --------------------- | ------------------- | -------------------------------------------------------------------------------------------------------- |
| `NODE_ENV=production` | Exécution           | Active la distribution de `web/dist/`                                                                    |
| `PORT`                | Exécution           | Port fourni par Render ; le serveur écoute sur `0.0.0.0`                                                 |
| `DATA_API_URL`        | Exécution           | URL de base publique du service Data, sans `/ask` final ; facultative pour publier seulement l’interface |
| `DATA_API_TIMEOUT_MS` | Exécution           | 30000 par défaut ; rester sous les 60 secondes du client web                                             |
| `VITE_DATA_API_MODE`  | Construction Docker | `real` par défaut ; `mock` uniquement pour une simulation explicitement indiquée                         |

En production, le frontend appelle toujours la même origine : `VITE_APP_API_URL` n’est utilisé qu’en développement. Aucun secret ne doit être passé par `VITE_*` ou par un argument de build. Les `.env` locaux sont exclus de l’image. Ne pas recopier le `.env` local dans Render : son `DATA_API_URL` peut désigner une adresse uniquement accessible depuis le Mac.

Sans `DATA_API_URL` en production, `/ask` retourne 503 `SERVICE_UNAVAILABLE` avec un message de configuration manquante. L’application n’invente pas de résultat. L’absence de cible n’est pas une validation du parcours public complet.

## Manipulations manuelles Render

1. Relire les changements, ouvrir la PR vers `develop` puis intégrer le code validé sur `main` suivant le fonctionnement de l’équipe. Le fichier `render.yaml` cible `main` : cette branche doit contenir les fichiers de production avant le premier déploiement.
2. Se connecter à Render et autoriser l’accès au seul dépôt nécessaire. Créer un **Blueprint** à partir du dépôt pour utiliser `render.yaml`. Vérifier que le plan sélectionné est **Free**, que la région est Frankfurt et qu’aucune base ni instance payante n’est ajoutée.
3. Si la création est faite comme **Web Service** plutôt que Blueprint, sélectionner Docker, le `Dockerfile` racine, contexte `.`, branche `main`, plan Free, santé `/health`. Conserver la commande Docker par défaut. Le dernier étage du Dockerfile est `production`.
4. Vérifier `NODE_ENV=production`, `VITE_DATA_API_MODE=real` et `DATA_API_TIMEOUT_MS=30000`. Ne pas imposer `PORT` : utiliser celui de Render. `VITE_DATA_API_MODE` étant intégré au build, une modification demande une reconstruction.
5. Sans URL Data, déployer seulement l’interface et vérifier la réponse 503 attendue à la recherche. Quand Data possède une URL HTTPS publique, ajouter `DATA_API_URL` dans les variables serveur, puis redéployer. Aucun jeton d’API Render ni ngrok n’a besoin d’être ajouté au frontend.
6. Vérifier la page, les assets, `/health`, une recommandation et les erreurs depuis l’URL HTTPS. Noter le commit effectivement déployé et ajouter l’URL en tête du README. Les essais au mock ne prouvent pas la disponibilité de Data.

Le domaine `onrender.com` est attribué par Render ; aucun nom précis n’est présumé disponible dans cette documentation. Ne pas décrire le déploiement comme réalisé avant sa vérification.

## CI, durée et retour arrière

Le job `production` construit l’image et vérifie les fichiers React, la santé, la validation et l’erreur attendue sans Data. Il ne publie rien et ne nécessite aucun secret Render. Après la création du service, configurer les déploiements automatiques après succès des contrôles de `main` (`checksPass` dans `render.yaml`).

Le service gratuit se met en veille et peut être suspendu si les quotas sont épuisés. Ouvrir le site avant la démonstration pour laisser le serveur démarrer. L’objectif est de conserver le service jusqu’au 31 décembre 2026 ; ce n’est pas une garantie d’exécution continue. L’hébergement Data ou un cache de réponses réelles constitue un travail séparé.

Pour revenir en arrière, désactiver temporairement l’auto-déploiement, ouvrir les événements du service Render et sélectionner une version précédente fonctionnelle. L’offre gratuite limite les versions disponibles pour le rollback. Sinon redéployer un commit connu avec **Deploy a specific commit**, selon les possibilités du dashboard. Vérifier `/health` et le formulaire, documenter le commit restauré, puis corriger `main` avant de réactiver les déploiements automatiques. Ne jamais afficher de secrets dans les logs ou le README.
