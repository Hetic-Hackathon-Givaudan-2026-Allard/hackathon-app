# Rétrospective : l’IA

- Équipe : Groupe 4
- Auteur : Adrien Allard

## Ce que j’ai appris

Ce projet m’a appris à distinguer un service de recommandation d’un modèle d’IA générative. Dans la version du service Data que j’ai intégrée, la route `/ask` effectuait un classement à partir d’un catalogue et des critères transmis. Elle ne reposait pas sur un modèle génératif ni sur un prompt. Je n’ai donc pas travaillé directement sur l’entraînement ou le choix d’un modèle.

J’ai également compris que le bon fonctionnement technique d’une API ne suffit pas à valider ses recommandations. J’ai vérifié les échanges et le parcours de l’application, mais cela ne permet pas de conclure que chaque produit proposé répond correctement au besoin du commercial. Le score de correspondance ne constitue pas, à lui seul, une preuve de pertinence. En complément des tests techniques, j’ai fait valider les recommandations précalculées par l’équipe Data. Les Product ont également confirmé qu’elles leur convenaient.

Enfin, j’ai découvert les contraintes liées à la disponibilité du service. Une fonctionnalité peut fonctionner sur la machine des Data/IA sans être accessible depuis l’application publique. Il faut donc anticiper son exécution, ses ressources et son hébergement.

## Ce que j’ai construit pour les Data/IA, ou avec eux

Lorsque les Data/IA ont reçu un dépôt contenant un code de base, je l’ai forké dans notre organisation GitHub et donné les accès aux membres du projet.

J’ai rédigé le contrat OpenAPI puis l’ai clarifié avec les Data/IA afin d’aligner les informations du formulaire et celles attendues par leur service. Le premier format implémenté différait du contrat transmis. Après clarification, le 30 novembre, j’ai testé la route dans Swagger de FastAPI, puis le parcours complet depuis le frontend, via l’API applicative Express.

J’ai aussi construit un mécanisme de cache pour rendre la démonstration indépendante de leur machine. Dans les conditions du projet, nous n’avions pas de service Data public disponible avec le budget d’hébergement de 0 €. Le cache permettait de publier des réponses calculées à l’avance sans devoir héberger ce service en permanence.

Cette solution ne répondait toutefois qu’aux demandes préparées. J’ai donc distingué une demande absente du cache d’une absence de produit pertinent et affiché la provenance des réponses. Le contrat, le relais et le cache sont documentés dans les [PR #88](https://github.com/Hetic-Hackathon-Givaudan-2026-Allard/hackathon-app/pull/88), [#89](https://github.com/Hetic-Hackathon-Givaudan-2026-Allard/hackathon-app/pull/89) et [#94](https://github.com/Hetic-Hackathon-Givaudan-2026-Allard/hackathon-app/pull/94).

## Mes nouvelles compétences en IA

J’ai appris à configurer un agent de développement avec `AGENTS.md`. J’y ai précisé les commandes du projet, les chemins importants, les décisions techniques et les règles à respecter.

Par exemple, ce fichier demande d’exécuter les tests, le lint, la vérification du formatage et le build. Il rappelle également de ne pas placer de secret dans les variables `VITE_*`, puisqu’elles peuvent être exposées dans le frontend. Ces instructions donnent à l’agent un contexte propre au dépôt, mais leur présence ne garantit pas leur respect.

La mise en cache de réponses était également une première pour moi. J’ai découvert comment identifier une demande à partir de ses paramètres, conserver les versions du moteur et du catalogue, puis distinguer une réponse disponible d’une demande inconnue.

J’ai surtout progressé sur l’intégration et l’encadrement d’un service de recommandation. Je ne considère pas pour autant avoir acquis des compétences d’entraînement de modèles, puisque ce travail ne faisait pas partie de mon intervention.

## L’IA dans de futurs projets

Pour un futur projet, je commencerais par vérifier le problème auquel l’IA doit répondre et la manière de mesurer son utilité. Dans notre cas, l’objectif était de réduire le temps de recherche d’un commercial. Il aurait fallu comparer le parcours proposé à sa manière habituelle de rechercher un produit pour mesurer ce gain.

Je ne choisirais pas systématiquement un modèle génératif. Si un classement à partir de critères et de données structurées répond au besoin, il faut le comparer à une solution plus complexe avant d’accepter ses coûts et ses contraintes.

Une IA peut apporter de la valeur pour interpréter un brief ou aider à formuler une explication, mais ses résultats doivent rester vérifiables à partir des données disponibles. Je prévoirais dès le cadrage des cas d’évaluation relus avec les spécialistes du métier, des critères de réussite et un comportement explicite lorsque le service ne peut pas répondre.

Je vérifierais également quelles données peuvent être transmises au fournisseur. Un brief commercial peut contenir des informations confidentielles sur un client ou un futur produit. Le choix du service doit donc prendre en compte ces données, leurs conditions de traitement et leur conservation, en plus de la qualité des réponses.

## L’IA pour coder

J’ai utilisé Codex comme agent de développement, avec les instructions du dépôt dans `AGENTS.md`. Il m’a aidé à réaliser les fonctionnalités, les configurations et les tests. Des demandes précises et un contexte adapté permettaient d’obtenir des propositions plus proches du fonctionnement attendu.

Une difficulté concrète est apparue lorsque je souhaitais simplement ajouter React au Dev Container et retirer Express et PostgreSQL du socle initial. La première proposition dépassait le périmètre que je voulais traiter à ce moment-là. J’ai dû préciser que je souhaitais préparer l’environnement pour développer progressivement. Cet échange m’a montré l’importance de décrire le résultat attendu, les limites de la tâche et les changements à vérifier.

J’ai aussi constaté que certaines modifications concentraient beaucoup de logique dans un même fichier. Par exemple, `NewBriefPage.tsx` rassemble le formulaire, la validation, la requête et plusieurs états d’affichage. J’aurais pu mieux préciser mes attentes sur la séparation des responsabilités et demander des modifications plus ciblées. Mentionner les principes SOLID n’aurait pas suffi sans vérifier concrètement leur application.

L’utilisation de l’agent a également créé une distance entre la production du code et ma compréhension de son fonctionnement. J’ai notamment dû revenir sur `app.mjs` et `server.mjs` pour comprendre précisément leurs responsabilités. Le temps gagné sur l’écriture devait donc être accompagné d’un temps de lecture et d’explication.

Je retiens que l’agent facilite la réalisation, mais ne prend pas à ma place la responsabilité de comprendre, de vérifier et de maintenir les changements.

## Les risques à surveiller, en tech-lead

Le premier risque que j’ai rencontré est d’intégrer du code dont je ne maîtrise pas suffisamment le fonctionnement. Pour le limiter, je demanderais des changements plus petits et je vérifierais que je peux expliquer les parties importantes avant leur fusion. Les tests restent nécessaires, mais ne remplacent pas cette compréhension.

Un deuxième risque concerne la maintenance : une fonctionnalité peut fonctionner tout en ajoutant trop de responsabilités dans un fichier. Je prévoirais une relecture de la structure du code, en complément des contrôles automatiques. Une correction proposée par l’agent doit être examinée dans le diff, pas seulement jugée à partir du résultat visible.

La confidentialité est également un point de vigilance, sans qu’une fuite ait été identifiée dans ce projet. Je définirais avec l’équipe les informations autorisées dans les prompts et les outils : pas de clés, de fichiers `.env` ni de données client confidentielles sans autorisation et cadre adapté. Pour les exemples de développement, je privilégierais des données fictives ou anonymisées. Cette règle concerne l’assistant de code comme un éventuel service d’IA intégré au produit.

Je veillerais aussi à l’application des règles communes. `AGENTS.md` fournit des instructions à l’agent, mais ne garantit pas qu’elles seront toujours respectées. Les règles vérifiables doivent également être soutenues par la CI, les protections de branches et la relecture.

Enfin, les limites du produit doivent rester visibles : une réponse précalculée ne doit pas être présentée comme une nouvelle génération, et un score ne doit pas être confondu avec une certitude. La conformité technique du résultat et sa pertinence métier doivent faire l’objet de vérifications distinctes.
