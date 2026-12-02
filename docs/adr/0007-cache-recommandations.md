# 0007. Nous servons des recommandations réelles précalculées depuis un cache versionné

- Statut : acceptée
- Date : 2026-12-01
- Décideurs : Adrien Allard, Bengaly Bakary, TOUNKARA Donna

> Acceptation formalisée le 2026-12-02 par Adrien Allard. La date ci-dessus conserve la date de rédaction initiale.

## Contexte

React et l’API Express sont déployables sur Render. Le service Data fonctionne localement et n’a pas d’URL publique. Sa route `/ask` actuelle calcule un classement et des arguments depuis un CSV sans modèle d’IA. Le cours préconise des réponses précalculées pour une démonstration à 0 € fonctionnant avec les machines de l’équipe éteintes.

Les cas Product ne sont pas encore validés. Adrien autorise dix cas fictifs provisoires pour mettre en place le mécanisme. Aucun stockage utilisateur ni historique n’est demandé ici.

## Options

1. Appel direct au service Data par tunnel : réponses libres mais disponibilité dépendante de la machine, du réseau et des ressources du modèle futur.
2. Cache dans le service Data : réduit le calcul mais le serveur Data doit rester disponible pour servir ses réponses.
3. Cache JSON dans l’API applicative : parcours autonome et reproductible avec réponses réelles ; couverture limitée aux entrées préparées et régénération nécessaire.
4. Cache PostgreSQL : alimentation dynamique possible, mais ajout d’une base et de son exploitation alors que le jeu est fixe.

## Décision

Nous choisissons l’option 3 parce qu’elle rend le parcours public indépendant de la machine Data sans ajouter de service.

La commande `npm run cache:generate` appelle le vrai service et valide toutes les réponses avant de remplacer atomiquement `api/cache/recommendations.json`. Elle ne fabrique pas d’arguments et refuse un service explicitement identifié comme mock. Les versions fournies dans `versions.json` doivent être vérifiées lors de la relecture : elles ne sont pas certifiées par l’API Data.

Les entrées ont une clé SHA-256 incluant le besoin normalisé, tous les paramètres et les versions du moteur/catalogue/modèle/prompt. Le JSON conserve les dates et les états de relecture. Le moteur actuel est déclaré sans modèle ni prompt, sans assimiler son classement à une génération par LLM.

Express charge le fichier une fois au démarrage. En mode `cache`, il n’effectue aucun appel Data et renvoie un résultat connu ou `cache_miss`. Ce dernier est un résultat métier distinct de `no_match`, avec des exemples sélectionnables. En développement, le mode `direct` reste disponible sans alimenter le cache automatiquement.

`GET /examples` fournit les entrées nécessaires au préremplissage intégral du formulaire. `provenance` indique `cache`, `direct` ou `mock` pour les résultats ; le frontend l’affiche sans la déduire d’une variable de build. [openapi.yaml](../../openapi.yaml), version 0.6.0, documente ces extensions du contrat applicatif sans changer les entrées FastAPI.

La procédure et les limites sont dans [docs/cache-recommandations.md](../cache-recommandations.md). L’acceptation porte sur le mécanisme technique, déjà utilisé dans la démonstration publique. Elle ne vaut pas validation métier des dix cas : leur relecture humaine par Data et Product reste à recueillir et les états de relecture du JSON ne sont pas modifiés par cet ADR.

## Conséquences

- Positives : réponses réelles reproductibles, un seul service à héberger, pas de modèle en production, provenance visible, cache traçable et vérifiable en PR.
- Négatives, à accepter : dix cas provisoires à faire valider, modifications libres rarement couvertes, clés et versions à maintenir, nouveau contrat applicatif à synchroniser. Le cache actuel ne démontre pas l’usage d’un modèle d’IA.
- À revoir si : les cas ne représentent pas les besoins Product, le moteur/modèle évolue, le catalogue change, une utilisation libre devient nécessaire ou le cache doit être enrichi pendant l’utilisation.
