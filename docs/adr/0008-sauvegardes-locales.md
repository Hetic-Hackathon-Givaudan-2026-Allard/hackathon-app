# 0008. Nous conservons les projets dans le navigateur sans authentification

- Statut : acceptée
- Date : 2026-12-01
- Décideurs : Adrien Allard, Fadili Nassim, Ngapinsie Loick

> Acceptation formalisée le 2026-12-02 par Adrien Allard. La date ci-dessus conserve la date de rédaction initiale.

## Contexte

L’application publique fournit des recommandations à partir du cache. Les visiteurs doivent pouvoir tester sans compte et retrouver leurs briefs. L’onglet Projets était un emplacement sans fonctionnalité. Aucun besoin de partage entre appareils ni de gestion des accès n’est inclus dans ce ticket.

L’ADR-0002 excluait l’historique du MVP initial ; cette décision ajoute uniquement des sauvegardes locales à la demande de l’utilisateur. Le service Data et le cache de recommandations restent inchangés.

## Options

1. Conserver uniquement l’état React : aucune persistance, les résultats disparaissent au rechargement.
2. Utiliser localStorage : persistance dans la même origine et le même navigateur sans nouveau service ; quota limité, suppression possible et accès partagé avec les autres utilisateurs du navigateur.
3. Ajouter PostgreSQL et l’authentification : synchronisation et contrôle d’accès possibles ; un service de stockage, des comptes et une gestion des droits à mettre en place avant utilisation publique.

## Décision

Nous choisissons l’option 2, parce qu’elle permet de sauvegarder un brief sans imposer de connexion ni ajouter de service.

`web/src/services/local-projects.ts` gère la clé `givaudan.projects.v1` avec un document `{version: 1, projects: [...]}`. Les lectures sont validées avec Zod, y compris les dates, identifiants, champs du formulaire, résultats et cohérence de l’univers. Un format inconnu ou invalide n’est jamais effacé ni remplacé automatiquement.

Chaque projet conserve son identifiant UUID, sa date, tous les champs du formulaire et une copie du résultat réussi avec sa provenance. Il porte aussi un nom personnalisable, une note personnelle et un statut (À préparer, À présenter, Présenté ou Archivé), sans transmission à Data. Les champs absents des anciennes sauvegardes reçoivent des valeurs par défaut à la lecture, sans écriture automatique : nom du produit, note vide et statut À préparer. Une modification explicite ne change ni la date initiale ni le snapshot. La recherche par nom de projet, client ou produit se combine aux filtres de type et de statut. La consultation ne refait aucune recherche. La reprise préremplit le formulaire sans soumission automatique et ne réutilise pas silencieusement l’ancien résultat pour une nouvelle recherche.

Un même formulaire et une même recommandation, avec la même source et les mêmes versions, ne créent pas un doublon ; une nouvelle date de réception seule n’est pas considérée comme un résultat différent. Des paramètres, un nom de client ou un résultat différents peuvent être conservés séparément. Les données sont relues avant chaque écriture et suppression.

Les erreurs d’accès, de lecture et de quota sont présentées sans annoncer une sauvegarde réussie. La suppression nécessite une confirmation. La liste est triée par date décroissante et se rafraîchit lors d’un changement dans un autre onglet ; localStorage ne fournit pas de garantie transactionnelle pour des écritures simultanées.

## Conséquences

- Positives : parcours public sans compte ; sauvegarde, consultation et reprise sans dépendance Data ; aucune base à héberger ; module isolé pour une migration future.
- Négatives, à accepter : sauvegardes propres à une origine, un profil et un navigateur ; effaçables ; ni synchronisation ni sauvegarde serveur ; accès possible par les scripts du site et les autres utilisateurs du profil ; données client sensibles à éviter ; migration de format future à prévoir.
- À revoir si : les utilisateurs demandent un partage, une synchronisation, une conservation garantie ou des données personnelles réelles. Une persistance serveur devra alors être associée à un mécanisme d’identification et de contrôle des accès.
