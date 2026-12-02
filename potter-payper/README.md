# Potter Payper — application

Interface de Potter Payper, l'outil interne des commerciaux : on dépose le compte rendu d'un rendez-vous client, et l'outil propose le produit du catalogue qui a le plus de chances d'être retenu.

La partie data et IA (modèle de probabilité de gain, lecture des comptes rendus, recherche web, routes `app/api/`) est dans le dépôt `givaudan-ai-recommendation`, dossier `potter-payper/`. Les deux dossiers se superposent pour former un seul projet : copier le contenu de l'un dans l'autre.

Ce dossier est indépendant du reste du dépôt : il n'est pas déclaré dans les `workspaces` et ne modifie ni `web/`, ni `api/`, ni le contrat `openapi.yaml`.

## Stack

Next.js 16 (App Router), React 19, Tailwind 4, shadcn/ui (preset base-luma, olive), Hugeicons, Motion, SWR, Recharts, Sonner. Polices : Futura Now Headline pour les titres, Futura Now Text pour le texte.

## Parcours

| Écran                                                                | Contenu                                                                                                                                                                            |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Recherche** (`app/page.tsx`, `components/atelier/atelier-app.tsx`) | Dépôt d'un PDF, d'un DOCX ou de texte. L'IA préremplit les filtres (catégorie, pays, budget, tenue, profil), marqués ✨ et modifiables. Une animation s'affiche pendant l'analyse. |
| **Résultat** (`result-view.tsx`)                                     | Probabilité de gagner, suivi de l'affaire, informations à demander au client et alternatives, plus six onglets (détail ci-dessous).                                                |
| **Tableau de bord** (`app/tableau/`)                                 | Affaires et leur statut, trous du catalogue, veille tendances, demandes par catégorie et par pays, base de données (import d'un nouveau classeur, motifs de perte).                |

Les six onglets du résultat :

- **Pourquoi** : les raisons du choix ;
- **Argumentaire** : le pitch, avec des appuis marché sourcés ;
- **Email client** : l'email dans la langue du client, avec la version française contrôlée ;
- **Échantillon** : la demande à transmettre au laboratoire ;
- **Compte rendu** : surligné ou restructuré ;
- **Marché** : les extraits web avec leurs liens.

« Copier le résumé » copie un résumé interne, avec marge et probabilité. Ce qui part chez le client, c'est l'onglet Email client.

## Lancer

```shell
npm install
npm run dev    # http://localhost:3001
```

Prérequis (voir le README du dépôt data et IA) : Ollama avec `qwen2.5:7b`, et SearXNG via `docker compose up -d`.
