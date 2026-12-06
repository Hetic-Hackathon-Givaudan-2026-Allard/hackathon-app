# Décisions d'architecture

Un ADR (Architecture Decision Record) conserve le contexte d'une décision technique, les options envisagées, le choix retenu et ses conséquences. Il explique pourquoi le projet est construit ainsi, y compris les compromis acceptés.

Une décision structurante correspond à un fichier court, versionné avec le code. Une absence de fonctionnalité ne constitue pas automatiquement une exclusion décidée.

## Registre

| ADR                                         | Sujet                                                       | Statut   |
| ------------------------------------------- | ----------------------------------------------------------- | -------- |
| [0001](0001-environnement-developpement.md) | Environnement partagé avec VS Code et Dev Containers        | acceptée |
| [0002](0002-stack-et-responsabilites.md)    | Proposition initiale React appelant directement FastAPI     | rejetée  |
| [0003](0003-contrat-api-openapi.md)         | Contrat HTTP documenté avec OpenAPI                         | acceptée |
| [0004](0004-service-data-simule.md)         | Service Data simulé avec Express et Compose                 | acceptée |
| [0005](0005-api-applicative.md)             | Relais applicatif Express vers Data                         | acceptée |
| [0006](0006-deploiement.md)                 | Production React/Express sur Render                         | acceptée |
| [0007](0007-cache-recommandations.md)       | Cache de recommandations réelles et démonstration autonome  | acceptée |
| [0008](0008-sauvegardes-locales.md)         | Sauvegarde et organisation des projets dans le navigateur   | acceptée |
| [0009](0009-stack-frontend.md)              | Frontend React, TypeScript, Vite, Tailwind CSS et shadcn/ui | acceptée |

## Validation du 2026-12-02

Adrien Allard formalise l’acceptation des décisions 0001 et 0003 à 0009. Les ADR antérieurs conservent leur date de rédaction et portent une mention d’acceptation datée. L’ADR-0002 reste consultable comme proposition initiale rejetée : son option d’appel direct à FastAPI n’a jamais été acceptée. Aucun statut historique d’acceptation n’est inventé.

Le choix frontend conservé est justifié séparément dans l’[ADR-0009](0009-stack-frontend.md). L’[ADR-0005](0005-api-applicative.md) définit React → Express → Data en mode direct. L’[ADR-0006](0006-deploiement.md) définit le service Render qui distribue React et l’API ; l’[ADR-0007](0007-cache-recommandations.md) permet une production autonome depuis le cache. L’[ADR-0008](0008-sauvegardes-locales.md) ajoute les projets locaux sans base serveur ni comptes.

L’acceptation de l’[ADR-0003](0003-contrat-api-openapi.md) porte sur le contrat versionné dans [openapi.yaml](../../openapi.yaml), actuellement 0.6.0, et sa maintenance. L’accord Data sur les entrées `/ask` du 2026-11-30 reste distinct des extensions applicatives `/examples`, `provenance` et `cache_miss` ; voir [le document de transmission](../contrat-data.md).

L’acceptation du mécanisme de cache reste distincte de la validation des dix exemples. **Mise à jour du 2026-12-06 :** Adrien confirme que les recommandations ont été validées par les Data/IA et les Product ; les deux statuts de relecture du JSON sont désormais à `approved`. Toute nouvelle génération nécessite de renouveler ces validations.

## Comment les utiliser

1. Relire les contraintes et remplacer les hypothèses par les raisons réelles du projet.
2. Discuter la décision en pull request avec les personnes concernées. Pour l'IA et le périmètre métier, associer notamment les membres Data et Product.
3. Passer le statut à **acceptée** après validation et renseigner la date et les décideurs. Utiliser **rejetée** si la proposition n'est pas retenue.
4. Si une décision acceptée change, créer un nouvel ADR, puis marquer l'ancien **remplacée par [NNNN](NNNN-titre.md)**. Conserver l'historique et lier les deux documents.

Il n'est pas nécessaire d'écrire un ADR pour chaque bibliothèque. Privilégier les choix qui engagent le projet ou dont les alternatives ont des conséquences significatives.

## Modèle pour une nouvelle décision

```markdown
# NNNN. Titre : la décision, au présent

- Statut : proposée | acceptée | rejetée | remplacée par [NNNN](NNNN-titre.md)
- Date : AAAA-MM-JJ
- Décideurs : prénoms

## Contexte

Le problème, les contraintes (délai, budget, compétences). Des faits, pas des opinions.

## Options

1. Option A : avantages, inconvénients.
2. Option B : avantages, inconvénients.

## Décision

Nous choisissons l’option … parce que …

## Conséquences

- Positives : …
- Négatives, à accepter : …
- À revoir si : …
```
