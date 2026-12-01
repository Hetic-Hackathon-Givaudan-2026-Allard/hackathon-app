# Décisions d'architecture

Un ADR (Architecture Decision Record) conserve le contexte d'une décision technique, les options envisagées, le choix retenu et ses conséquences. Il explique pourquoi le projet est construit ainsi, y compris les compromis acceptés.

Une décision structurante correspond à un fichier court, versionné avec le code. Une absence de fonctionnalité ne constitue pas automatiquement une exclusion décidée.

## Registre

| ADR                                         | Sujet                                                       | Statut   |
| ------------------------------------------- | ----------------------------------------------------------- | -------- |
| [0001](0001-environnement-developpement.md) | Environnement partagé avec VS Code et Dev Containers        | proposée |
| [0002](0002-stack-et-responsabilites.md)    | MVP React et service FastAPI Data                           | proposée |
| [0003](0003-contrat-api-openapi.md)         | Contrat HTTP documenté avec OpenAPI                         | proposée |
| [0004](0004-service-data-simule.md)         | Service Data simulé avec Express et Compose                 | proposée |
| [0005](0005-api-applicative.md)             | Relais applicatif Express vers Data                         | proposée |
| [0006](0006-deploiement-render.md)          | Production React/Express et préparation Render              | proposée |
| [0007](0007-cache-recommandations.md)       | Cache de recommandations réelles et démonstration autonome  | proposée |
| [0008](0008-sauvegardes-locales.md)         | Sauvegarde des briefs et recommandations dans le navigateur | proposée |

L’[ADR-0002](0002-stack-et-responsabilites.md) décrit le socle React/FastAPI envisagé et l’[ADR-0004](0004-service-data-simule.md) le mock Express existant. Le frontend et le mock utilisent `/ask` avec contexte facultatif. L’[ADR-0003](0003-contrat-api-openapi.md) documente OpenAPI 0.6.0 pour `/ask`, avec contexte facultatif, validé avec Data le 2026-11-30 ; le frontend et le mock sont adaptés ; le raccordement Data reste à vérifier. Le statut proposé de l’ADR concerne la décision documentaire, distincte de cet accord sur le contrat. Voir [le document de transmission](../contrat-data.md).

L’[ADR-0005](0005-api-applicative.md) propose et décrit le relais Express désormais implémenté entre React et Data ; il fait évoluer le choix initial d’appel direct de l’ADR-0002, qui reste au statut proposé.

L'ADR reste au statut « proposée » tant que sa validation n'a pas été formalisée. La présence de composants dans le socle actuel ne vaut pas décision définitive de les conserver.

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
