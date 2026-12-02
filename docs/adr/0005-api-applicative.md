# 0005. Nous centralisons les appels Data dans une API applicative Express

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Adrien Allard, Bengaly Bakary, TOUNKARA Donna

> Acceptation formalisée le 2026-12-02 par Adrien Allard. La date ci-dessus conserve la date de rédaction initiale.

## Contexte

Le frontend et le mock implémentent le contrat `/ask`. Le service FastAPI est développé dans un dépôt distinct ; son raccordement local à l’application a été testé par Adrien. Le ticket demande un intermédiaire configurable vers le mock puis Data, la validation serveur et des erreurs de délai ou de réponse incompatible. L’ADR-0002 proposait un appel direct depuis React ; cette proposition est rejetée le 2026-12-02, sans acceptation antérieure à remplacer.

Le mock existant retourne des produits fictifs à score fixe et ne doit pas devenir l’API applicative. Aucun stockage ni compte utilisateur n’est demandé dans ce ticket. Une future clé d’accès serveur ne peut pas être placée dans les variables publiques Vite ; le service Data actuel ne nécessite pas d’authentification.

## Options

1. Appeler directement FastAPI depuis React : un service de moins, mais configuration Data et erreurs gérées dans le navigateur, CORS Data nécessaire et impossibilité d’y conserver un secret serveur.
2. Ajouter Express comme relais distinct : une adresse stable pour React et validation serveur ; au prix d’un service supplémentaire, de latence réseau et de schémas à maintenir.
3. Transformer le mock en relais : réutilisation du service, mais mélange entre simulation et logique applicative, et tests moins indépendants.

## Décision

Nous choisissons l’option 2 parce qu’elle sépare les responsabilités du relais et de la simulation. Cette décision est désormais acceptée ; le choix frontend est justifié séparément dans l’[ADR-0009](0009-stack-frontend.md).

`api/` expose `GET /health` et `POST /ask` avec Express sur Node.js. JavaScript ESM est utilisé, comme pour le mock, avec validation Zod à l’exécution. React conserve TypeScript. Le frontend utilise `VITE_APP_API_URL` et ne connaît pas la cible Data. `DATA_API_URL` et `DATA_API_TIMEOUT_MS` restent côté serveur ; aucune clé n’est nécessaire ni implémentée aujourd’hui.

Les requêtes invalides sont rejetées avant l’appel. Les réponses sont validées, y compris l’univers demandé. Les erreurs Data conformes 422/503 sont relayées ; les autres formats sont normalisés. Le corps est limité à 64 Kio ; le délai par défaut de 30 secondes couvre la réception du corps Data. L’annulation du client interrompt l’appel distant. Les réponses 413, 500, 502 et 504 sont décrites dans [openapi.yaml](../../openapi.yaml), version 0.5.0 ; elles étendent le contrat applicatif sans imposer de nouvelles erreurs à FastAPI.

`compose.yaml` lance `web`, `app-api` et `data-mock`. Le contrôle de santé de l’API vérifie sa disponibilité propre ; une panne Data n’empêche pas son démarrage et donne une erreur lisible à la soumission. Les scénarios du mock restent utilisables à travers le relais. La cible Data réelle doit continuer à respecter le contrat lors de ses évolutions. Le mode cache de l’[ADR-0007](0007-cache-recommandations.md) permet la démonstration publique sans cible Data disponible.

## Conséquences

- Positives : frontend indépendant de l’adresse Data ; validation serveur ; erreurs normalisées ; emplacement serveur pour d’éventuels secrets futurs ; simulation distincte et tests du parcours HTTP.
- Négatives, à accepter : un service supplémentaire ; schémas maintenus manuellement dans plusieurs briques ; aucune authentification, persistance ou protection contre les abus ajoutée ; conformité du service Data à maintenir.
- À revoir si : les responsabilités évoluent, une authentification est demandée, les appels dépassent le délai synchrone ou la génération automatique des schémas devient nécessaire.
