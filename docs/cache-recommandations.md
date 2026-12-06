# Cache de recommandations précalculées

Le service Data peut être arrêté lorsque l’application sert son cache. Les 10 réponses livrées ont été obtenues par le script depuis le vrai `POST /ask` local, et non rédigées à la main. Le moteur actuel classe un catalogue sans modèle génératif : `model` et `prompt` valent `null`. Il ne faut pas présenter ces réponses comme issues d’un LLM.

**Les cas sont fictifs et leurs recommandations précalculées ont été validées par les Data/IA et les Product**, selon la confirmation d’Adrien du 2026-12-06. Le fichier porte donc `review.data` et `review.product` à `approved`. Cette date est celle de la confirmation, pas nécessairement celle des relectures. La validation humaine n’est pas déduite des tests et n’est pas un verrou automatique au démarrage. Toute régénération remet les statuts à `pending` et nécessite une nouvelle relecture.

## Fichiers

| Chemin                           | Usage                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| `api/cache/cases.json`           | 10 demandes fictives, cinq parfums et cinq arômes ; le nom du client n’est jamais transmis |
| `api/cache/versions.json`        | Versions du moteur/catalogue, modèle et prompt utilisés par la prochaine génération        |
| `api/cache/recommendations.json` | Réponses réelles, requêtes, clés SHA-256, dates, versions et état de relecture             |
| `api/generate-cache.mjs`         | Génération validée et remplacement atomique du JSON                                        |
| `api/recommendation-cache.mjs`   | Normalisation, clés, validation et index en mémoire                                        |
| `scripts/generate-cache.mjs`     | Commande de génération locale                                                              |

## Générer depuis le vrai service Data

1. Choisir ou ajuster les exemples avec Product dans `api/cache/cases.json` (10 à 30 cas). Ne pas utiliser de données client personnelles.
2. Mettre à jour `api/cache/versions.json` avant de régénérer : `engine` identifie le commit exécuté ; `catalog` identifie le catalogue (empreinte SHA-256). Ces valeurs sont fournies explicitement : le script ne peut pas vérifier à distance quel code est exécuté par FastAPI. Pour un modèle futur, renseigner sa version et celle du prompt au lieu de `null`.
3. Lancer FastAPI sur le Mac avec le catalogue utilisé, puis exécuter depuis `/workspace` dans le Dev Container :

```shell
npm run cache:generate -- --url http://host.docker.internal:8001
```

La commande appelle `/ask`, vérifie les statuts et le format, contrôle l’univers du produit et refuse une réponse identifiée comme mock. Elle ne modifie aucun fichier du dépôt Data. Le service Data ne signale pas lui-même ses versions : leur exactitude doit être vérifiée par Data lors de la relecture.

Un échec HTTP, une panne, une réponse invalide, une clé dupliquée ou un univers incohérent interrompt la génération. Le JSON précédent reste intact. Le remplacement ne se produit qu’une fois toutes les entrées validées. Les statuts de relecture sont remis à `pending` à chaque génération.

Options disponibles : `--cases`, `--versions`, `--output`, `--url`. Par défaut, les chemins sont ceux du tableau et l’URL peut venir de `DATA_API_URL` ou de `http://host.docker.internal:8001`. Depuis un terminal local avec Node et les dépendances disponibles, fournir `--url http://localhost:8001`.

4. Faire relire les cas et les résultats par Data et Product en PR. Après validation effective, renseigner `review.data` et `review.product` à `approved`, sans retoucher manuellement les recommandations.
5. Commit le JSON, les cas et les versions dans la même PR. Intégrer ensuite dans `main` selon le processus de l’équipe pour reconstruire l’image Render.

## Clé et versions

La clé SHA-256 porte sur la requête validée et l’ensemble des versions. Le brief est normalisé en Unicode NFC, en minuscules, avec espaces successifs réduits et espaces aux extrémités supprimés. Les propriétés JSON sont triées. La ponctuation et les accents sont conservés.

Toutes les notes, le type de produit et chaque champ facultatif présent participent à la clé. Un champ omis ne correspond pas à un champ renseigné. Une autre note ou région donne une autre clé, même si le moteur actuel n’exploite pas cette région. Une nouvelle version du moteur/catalogue/modèle/prompt exige une régénération cohérente ; le serveur n’effectue aucune recherche approximative.

Les versions sont communes aux entrées d’un même fichier, chargé au démarrage. Elles sont renvoyées dans `provenance` pour chaque réponse cache. Une image ne dépend pas du fichier `versions.json` au runtime : elle utilise les versions du JSON de réponses effectivement livré.

## Mode cache et mode direct

| Configuration serveur        | Comportement                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `RECOMMENDATION_MODE=cache`  | Cherche uniquement dans le JSON ; aucun appel Data, même si `DATA_API_URL` est défini                   |
| `RECOMMENDATION_MODE=direct` | Appelle le service Data configuré ; n’écrit pas dans le JSON et ne remplit pas le cache automatiquement |

La production utilise `cache` par défaut, le développement `direct`. La variable `RECOMMENDATION_CACHE_PATH` peut préciser un fichier différent ; sinon le serveur charge `api/cache/recommendations.json`. Le cache absent ou corrompu bloque le démarrage en mode cache au lieu de publier un serveur sans ses données. En mode direct, un fichier absent est toléré ; un fichier présent mais invalide est refusé.

Le frontend charge les cas par `GET /examples`. Un bouton remplit l’univers, le brief, les notes et tout le contexte, puis efface le nom du client. L’utilisateur lance ensuite la recherche. Les exemples sont également disponibles en mode direct pour tester le même besoin auprès de Data.

`POST /ask` conserve la requête convenue avec Data et étend la réponse applicative :

- `success` et `no_match` contiennent `provenance.source`, `generated_at` et, pour le cache, `versions`.
- `source` vaut `cache`, `direct` ou `mock`. Le frontend affiche cette valeur fournie par le serveur ; le mock identifie ses données fictives.
- `cache_miss` retourne HTTP 200, `recommendation: null`, un message et les exemples connus. Ce résultat n’est ni une erreur technique ni une absence de produit pertinent ; le frontend invite à sélectionner un exemple.

Le contrat structuré est [openapi.yaml](../openapi.yaml), version 0.6.0. Les extensions applicatives n’obligent pas FastAPI à retourner `cache_miss` ou `provenance`.

## Vérifier et déployer

Test autonome, sans aucune cible Data ni conteneur mock :

```shell
docker compose -f compose.production.yaml up --build -d
```

Ouvrir [http://localhost:8080](http://localhost:8080), choisir un exemple et soumettre. Le résultat doit porter l’indication de cache et la date. Modifier un slider : une saisie inconnue doit proposer les exemples, sans toast d’erreur ni affirmation qu’aucun produit ne convient.

Depuis le Dev Container :

```shell
node scripts/check-production.mjs http://host.docker.internal:8080
```

Les tests automatisés du mode cache utilisent un client réseau qui échoue s’il est appelé. La CI construit et teste l’image sans service Data. La vérification finale du jury reste manuelle : URL publique en navigation privée, toutes les machines éteintes.

Pour tester le cache sur l’API de développement déjà lancée :

```shell
RECOMMENDATION_MODE=cache docker compose up --build -d app-api
```

Pour revenir au service direct :

```shell
RECOMMENDATION_MODE=direct docker compose up -d app-api
```

Dans Render, vérifier `RECOMMENDATION_MODE=cache` après le déploiement. Avec le Blueprint, `render.yaml` déclare cette valeur ; avec un service créé manuellement, la renseigner dans Environment. Un ancien `DATA_API_URL` peut être supprimé : il n’est pas utilisé en mode cache. Les fichiers versionnés sont embarqués dans l’image et ne sont jamais modifiés au runtime.
