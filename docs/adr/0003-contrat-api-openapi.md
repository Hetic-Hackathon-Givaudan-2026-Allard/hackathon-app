# 0003. Nous documentons le contrat HTTP dans un fichier OpenAPI versionné

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Adrien Allard, Bengaly Bakary, TOUNKARA Donna

> Acceptation formalisée le 2026-12-02 par Adrien Allard. La date ci-dessus conserve la date de rédaction initiale.

## Contexte

Avant cette évolution, le frontend et le mock implémentaient un ancien `POST /ask` avec `product_type`, `brief`, cinq préférences et `region`. Le formulaire recueille aussi une catégorie, un type de client et un nom de client. La version du service Data examinée avant l’accord expose `/recommend` avec un format différent ; `/ask` y concerne la recherche documentaire. Un changement d’URL seul ne suffit pas pour les raccorder.

Les consignes demandent un fichier OpenAPI versionné et un ADR qui le cite. L’équipe Data a validé le nouveau contrat et demandé de conserver `/ask` pour la recommandation. Le frontend et le mock ont été adaptés, avec leurs tests ; Adrien a ensuite testé le raccordement local au service Data.

## Options

1. Documenter uniquement dans le README : lecture simple, mais absence de schéma structuré et de validation OpenAPI.
2. Conserver uniquement le Swagger du service Data : documentation proche du serveur, mais dépendante de sa disponibilité et insuffisante pour versionner notre proposition.
3. Versionner OpenAPI et un document de transmission : schémas et exemples consultables sans serveur ; maintenance manuelle et risque d’écart avec le code.

## Décision

Nous choisissons l’option 3, parce qu’elle permet de relire un contrat précis avant son implémentation.

[openapi.yaml](../../openapi.yaml), version 0.6.0, décrit `POST /ask`, `GET /health` et l’extension applicative `GET /examples`. [docs/contrat-data.md](../contrat-data.md) présente les exemples et les points à valider. Le contrat est validé avec Data, et est implémenté par le frontend et le mock. Le service Data a depuis été adapté à `/ask` et son raccordement local a été testé par Adrien. Les mentions de la version antérieure dans le contexte expliquent l’origine de la décision.

Le type de produit, le brief et les cinq notes entières de 0 à 10 sont obligatoires. La région, la catégorie et le type de client sont facultatifs et omis quand ils ne sont pas renseignés ; leur absence n’ajoute aucune contrainte. Une catégorie doit correspondre à l’univers choisi. Le nom du client reste côté applicatif.

La réponse contient une recommandation unique avec score entier de 0 à 100, produit, raisons et limites, ou `no_match`. Les erreurs convenues utilisent 422 pour la validation et 503 pour une indisponibilité, avec une enveloppe `error`. Ces formats constituent la référence pour les validations et les erreurs, y compris les erreurs FastAPI natives.

Les règles de filtrage et de classement, le seuil de pertinence et l’exploitation effective des champs facultatifs restent à valider. Les raisons doivent être fondées sur les données ; les informations fournies mais non exploitées doivent être signalées. Le score n’est pas une probabilité de satisfaction.

Le frontend et le mock ont été adaptés avec leurs tests. Le mock ne calcule pas de recommandation réelle et signale les champs facultatifs non exploités. Les prochaines évolutions devront préciser si elles concernent une proposition ou le contrat implémenté. La validation OpenAPI vérifie le document, pas la conformité du serveur.

## Conséquences

- Positives : contrat partageable avec Data ; champs, valeurs et exemples explicites ; distinction entre cible et implémentation ; contrat accessible sans démarrer le service.
- Négatives, à accepter : conformité de FastAPI à maintenir lors de ses évolutions ; double maintenance du document de transmission et du schéma ; besoin d’accord métier avant de promettre l’utilisation du contexte.
- À revoir si : Data demande une autre structure, les règles métier évoluent ou une génération du contrat depuis le serveur devient la référence.

Le relais applicatif de l’[ADR-0005](0005-api-applicative.md) ajoute les erreurs 413, 500, 502 et 504 dans OpenAPI 0.5.0 sans modifier les champs du contrat Data validé.

L’[ADR-0007](0007-cache-recommandations.md) documente OpenAPI 0.6.0 : `/examples`, `provenance` et `cache_miss` sont des extensions applicatives ; les entrées du service Data restent inchangées.
