# 0009. Nous développons le frontend avec React, TypeScript, Vite et shadcn/ui

- Statut : acceptée
- Date : 2026-12-02
- Décideurs : Adrien Allard

## Contexte

Le commercial saisit un brief parfum ou arôme, ajuste cinq notes et peut renseigner un contexte facultatif. L’interface gère la validation, le chargement, l’annulation, les erreurs, les résultats et les projets locaux. Le gel des nouvelles fonctionnalités est prévu le 2026-12-02 ; le développement dispose d’un temps limité pour réaliser et maintenir ces écrans.

Le dépôt contient déjà React, TypeScript et Vite dans `web/package.json`, ainsi que les composants shadcn/ui dans `web/src/components/ui/`. Tailwind CSS est intégré dans `web/src/index.css` et la configuration shadcn figure dans `web/components.json`. Zod valide le formulaire et les données reçues à l’exécution. Le dépôt utilise déjà TypeScript côté frontend ; cet ADR ne suppose pas de niveau de maîtrise identique pour tous les membres.

L’[ADR-0002](0002-stack-et-responsabilites.md) regroupait le choix frontend et un appel direct à FastAPI. Cette proposition n’a jamais été acceptée et son architecture d’appel direct est rejetée. Cet ADR formalise les technologies frontend conservées, sans réintroduire ce parcours. L’[ADR-0005](0005-api-applicative.md) définit l’API applicative Express.

## Options

1. **TypeScript et Vite sans React, avec des composants écrits manuellement.** Avantages : absence de framework de composants et réutilisation de TypeScript. Inconvénients : gestion manuelle du DOM, des états du formulaire, des résultats et de la navigation ; réécriture du frontend React existant.
2. **React, TypeScript, Vite, Tailwind CSS et shadcn/ui.** Avantages : réutilisation des écrans et composants du dépôt, état de l’interface géré par React, contrôle de types lors du build et composants visuels personnalisables. Inconvénients : dépendances et chaîne de compilation à maintenir, conventions Tailwind à connaître et composants copiés à entretenir dans le dépôt.
3. **Changer de framework frontend et de bibliothèque de composants.** Avantages : possibilité de choisir d’autres conventions d’interface. Inconvénients : migration des écrans, de la navigation et des formulaires à réaliser avant le gel ; aucun besoin du ticket ne nécessite cette migration.

## Décision

Nous choisissons l’option 2 parce qu’elle permet de conserver le frontend existant et de consacrer le temps restant au parcours commercial plutôt qu’à une migration ou à la création de tous les composants de base.

React structure les pages et les états interactifs. TypeScript vérifie les types au build ; il ne remplace pas les validations Zod du formulaire et des réponses HTTP. Vite sert le frontend en développement et construit les fichiers statiques de production avec `npm run build -w web`.

Tailwind CSS définit les styles et l’adaptation aux tailles d’écran. shadcn/ui fournit les composants dont les sources restent dans `web/src/components/ui/`, avec les primitives Radix déjà utilisées par le dépôt. Ces composants servent de base personnalisable ; leur utilisation ne dispense pas de vérifier les libellés, le clavier, les contrastes et la réduction des mouvements dans les écrans assemblés.

Le module `web/src/services/data-api.ts` centralise les échanges avec l’API applicative. Le frontend ne conserve aucun secret serveur dans `VITE_*`. Express distribue le frontend construit en production selon l’[ADR-0006](0006-deploiement-render.md) ; Vite n’est pas le serveur de production. Les choix de cache et de persistance locale restent définis par les ADR [0007](0007-cache-recommandations.md) et [0008](0008-sauvegardes-locales.md).

## Conséquences

- Positives : réutilisation du travail existant ; composants partagés entre les pages ; vérification TypeScript et validation Zod complémentaires ; personnalisation de l’interface sans service supplémentaire à héberger.
- Négatives, à accepter : dépendances frontend et outils à maintenir ; composants shadcn copiés sous la responsabilité du dépôt ; qualité visuelle et accessibilité à vérifier ; le build actuel signale un bundle JavaScript supérieur à 500 kB après minification.
- À revoir si : le poids du frontend pénalise les utilisateurs, les besoins de navigation imposent un routage plus structuré, des besoins de rendu serveur apparaissent ou la maintenance des composants devient trop coûteuse.
