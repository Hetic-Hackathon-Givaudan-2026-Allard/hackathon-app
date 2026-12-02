# 0006. Nous déployons React et Express dans un service Render unique

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Adrien Allard

> Acceptation formalisée le 2026-12-02 par Adrien Allard. La date ci-dessus conserve la date de rédaction initiale.

## Contexte

Le frontend React et l’API Express fonctionnent localement avec un service Data distinct. La démonstration demande une URL HTTPS accessible sans la machine du développeur, avec un budget de 0 € pendant au moins un mois. Aucune URL publique Data n’est encore disponible. Le dépôt a d’abord été préparé, puis Adrien a créé le service et confirmé son déploiement à l’adresse https://givaudan-app.onrender.com/.

## Options

1. Render Free avec React distribué par Express : image Docker unique et budget en heures ; mise en veille et limites d’usage à accepter.
2. Railway Free : déploiement d’un serveur possible, mais crédit de ressources à surveiller et risque d’épuisement avant l’échéance.
3. Frontend statique séparé de l’API : interface indépendante du démarrage serveur ; deux configurations et des origines différentes à gérer.

## Critères

Comparaison vérifiée le **2026-11-30**. Les offres peuvent évoluer ; les notes sur 5 sont une appréciation pour ce projet, pas une mesure de performance.

| Critère                                   | Poids | Render, service unique | Railway Free | Front séparé + API Render |
| ----------------------------------------- | ----- | ---------------------- | ------------ | ------------------------- |
| Prévisibilité du budget sur un mois       | 5     | 5                      | 2            | 5                         |
| Simplicité de déploiement                 | 4     | 5                      | 5            | 3                         |
| Réutilisation de Docker et de Node        | 3     | 5                      | 5            | 4                         |
| Interface accessible sans réveil de l’API | 2     | 2                      | 2            | 5                         |
| Total pondéré                             | 14    | 64                     | 49           | 59                        |

Render fournit 750 heures gratuites par workspace et mois civil. Le service se met en veille après 15 minutes sans trafic et son réveil prend environ une minute ; trafic et builds restent limités. Les données écrites sur le disque local ne sont pas persistantes. Voir [Render Free](https://render.com/docs/free), consulté le 2026-11-30.

Railway propose 1 $ de ressources par mois, avec un essai initial de 5 $ limité à 30 jours ; les crédits peuvent être épuisés avant cette durée. Voir [Railway Free](https://docs.railway.com/pricing/free-plan), consulté le 2026-11-30.

## Décision

Nous choisissons l’option 1 parce qu’elle simplifie la configuration de cette application. Adrien confirme cette décision technique ; elle n’attribue pas une validation métier à Product ou Data.

Express sert les fichiers de `web/dist/` et les routes `/ask` et `/health` sur le même port. React utilise une URL relative en production. Le dernier étage `production` du `Dockerfile` utilise Node 24 sur Debian slim, les seules dépendances serveur nécessaires et l’utilisateur `node`. Vite reste un outil de développement et de construction.

`render.yaml` définit un service gratuit avec Docker, région Frankfurt, branche `main`, santé `/health` et déploiement après succès des contrôles CI. La publication est réalisée par Adrien depuis Render. Les configurations suivent la [référence Blueprint](https://render.com/docs/blueprint-spec) et le [guide Docker](https://render.com/docs/docker), consultés le 2026-11-30.

## Stratégie de déploiement

La procédure est dans [docs/deploiement.md](../deploiement.md). Après revue et fusion sur `main`, Render est configuré pour déployer après réussite des contrôles CI. Le frontend construit et l’API partagent la même origine HTTPS.

La production utilise `RECOMMENDATION_MODE=cache` selon l’[ADR-0007](0007-cache-recommandations.md). Aucune URL publique Data n’est nécessaire dans ce mode. `DATA_API_URL` n’est utile que pour un futur mode direct accessible depuis l’hébergeur ; une adresse locale du développeur n’est pas joignable depuis Render.

La CI construit l’image et teste son parcours autonome avec le cache embarqué. `compose.production.yaml` lance uniquement l’application et permet de vérifier localement ce même mode sur le port 8080. Le retour à une version précédente s’effectue depuis les événements Render ; les déploiements automatiques doivent être désactivés pendant le retour arrière. Aucun tag d’évaluation n’est déplacé automatiquement.

## Cache en production

Mise à jour du 2026-12-01 : l’[ADR-0007](0007-cache-recommandations.md) décrit le cache de résultats réels précalculés. L’image embarque le JSON ; `RECOMMENDATION_MODE=cache` ne fait aucun appel Data. `compose.production.yaml` lance désormais uniquement l’application. Les passages ci-dessus sur le raccordement Data décrivent le choix initial de ce déploiement, et non le besoin du mode cache. La relecture des dix cas par Data et Product reste à effectuer.

## Conséquences

- Positives : une adresse HTTPS et un service pour l’interface et l’API ; appels sur la même origine ; image testable localement ; secrets conservés côté serveur.
- Négatives, à accepter : démarrage à froid et quotas gratuits, absence de garantie de disponibilité ; aucune persistance locale ; couverture publique limitée aux cas précalculés. En mode direct seulement, une machine Data avec ngrok reste une dépendance à cette machine.
- À revoir si : les quotas sont dépassés, le réveil est incompatible avec la démonstration, une base devient nécessaire ou le service Data doit être rendu autonome via hébergement ou cache de réponses réelles.
