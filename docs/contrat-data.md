# Contrat de recommandation Data

Contrat validé avec l’équipe Data le **2026-11-30**, avec le choix de **`POST /ask`** pour la recommandation. Les règles métier restant à préciser avec Data et Product sont listées en fin de document. Référence structurée : [openapi.yaml](../openapi.yaml), version **0.6.0** (inclut les erreurs propres au relais applicatif). Le frontend et le mock implémentent ce contrat ; la conformité du service Data reste à vérifier. Décision documentaire : [ADR-0003](adr/0003-contrat-api-openapi.md).

## Requête : POST /ask

Corps JSON minimal ; `product_type`, `brief` et les cinq notes sont obligatoires :

```json
{
  "product_type": "parfum",
  "brief": "Un parfum chaleureux et gourmand.",
  "preferences": {
    "gourmand": 8,
    "premium": 7,
    "naturel": 5,
    "audace": 9,
    "bien_etre": 6
  }
}
```

Exemple complet avec contexte facultatif :

```json
{
  "product_type": "parfum",
  "brief": "Un parfum chaleureux et gourmand pour une gamme de soins du corps premium.",
  "preferences": {
    "gourmand": 8,
    "premium": 7,
    "naturel": 5,
    "audace": 9,
    "bien_etre": 6
  },
  "region": "europe",
  "product_category": "body_hair_care",
  "client_type": "emerging_brand"
}
```

- `product_type` : `parfum` ou `arome`.
- `brief` : texte non vide après suppression des espaces aux extrémités ; aucune longueur maximale convenue.
- `preferences` : cinq entiers de **0 à 10**, y compris `0`.
- `region`, `product_category`, `client_type` : facultatifs ; omettre les clés non renseignées, sans chaîne vide ni `null`. Leur absence ne crée aucune contrainte. Les valeurs fournies doivent être validées.
- Le nom du client reste côté applicatif pour l’affichage et une éventuelle sauvegarde ; il n’est pas envoyé au service Data.

Les valeurs techniques sont distinctes des libellés affichés :

| Champ            | Libellé                  | Valeur                 |
| ---------------- | ------------------------ | ---------------------- |
| Région           | Asie-Pacifique           | `asia_pacific`         |
| Région           | Europe                   | `europe`               |
| Région           | Amérique du Nord         | `north_america`        |
| Région           | Amérique latine          | `latin_america`        |
| Région           | Moyen-Orient et Afrique  | `middle_east_africa`   |
| Catégorie parfum | Parfumerie fine          | `fine_fragrance`       |
| Catégorie parfum | Soin corps et cheveux    | `body_hair_care`       |
| Catégorie parfum | Linge et maison          | `home_laundry`         |
| Catégorie arôme  | Boissons                 | `beverages`            |
| Catégorie arôme  | Snacking et confiserie   | `snacks_confectionery` |
| Catégorie arôme  | Laitiers et desserts     | `dairy_desserts`       |
| Catégorie arôme  | Plant-based et protéines | `plant_based_protein`  |
| Catégorie arôme  | Bien-être et compléments | `wellness_supplements` |
| Type de client   | Multinationale           | `multinational`        |
| Type de client   | Jeune marque             | `emerging_brand`       |
| Type de client   | Régionale ou locale      | `regional_local`       |

Une catégorie incompatible avec l’univers demandé retourne **422**. Une catégorie absente reste valide dans les deux univers.

La route `/ask` documentaire de la version Data examinée ne doit pas coexister avec une seconde route `POST /ask` : Data devra adapter cette route ou déplacer la fonctionnalité documentaire. Ce contrat ne définit pas sa nouvelle adresse.

## Réponses

### Succès : 200 OK

```json
{
  "status": "success",
  "recommendation": {
    "match_score": 85,
    "product": {
      "id": "PARF-042",
      "product_type": "parfum",
      "name": "Bois gourmand",
      "description": "Un parfum aux notes gourmandes et boisées."
    },
    "reasons": [
      {
        "criterion": "gourmand",
        "explanation": "Le profil gourmand du produit correspond à la préférence élevée du client."
      }
    ],
    "limitations": [
      "Le type de client renseigné n’est pas exploité par cette version du moteur."
    ]
  }
}
```

Une seule recommandation est retournée, dans l’univers demandé. Le score est un entier de **0 à 100**, pas une probabilité de satisfaction. `reasons` contient au moins une justification étayée par le catalogue et les critères réellement utilisés. `criterion` peut être `brief`, `product_type`, l’une des cinq préférences, `region`, `product_category` ou `client_type`.

`limitations` est obligatoire mais peut être vide. Une information fournie qui ne peut pas être exploitée doit y être signalée ; aucune justification ne doit laisser croire qu’elle a influencé le résultat. Les produits et arguments de cet exemple illustrent le format et ne constituent pas une recommandation réelle.

### Aucune correspondance : 200 OK

```json
{
  "status": "no_match",
  "recommendation": null,
  "message": "Aucun produit suffisamment pertinent n’a été trouvé pour ces critères."
}
```

Le seuil de pertinence et les critères d’éligibilité restent à définir avec Data et Product. Ne pas annoncer de seuil arbitraire ; le moteur actuel ne dispose pas encore de ce seuil.

### Validation : 422 Unprocessable Entity

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Certaines données sont invalides.",
    "details": [
      {
        "field": "preferences.audace",
        "message": "La valeur doit être un entier compris entre 0 et 10."
      }
    ]
  }
}
```

Ce format s’applique aux champs obligatoires absents, aux valeurs invalides et aux catégories incompatibles. Il diffère du format natif des erreurs FastAPI.

### Indisponibilité : 503 Service Unavailable

```json
{
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Le service de recommandation est temporairement indisponible.",
    "details": []
  }
}
```

## Disponibilité : GET /health

Réponse **200 OK**, avec `status: "ok"` obligatoire. Les métadonnées du service Data sont conservées comme propriétés facultatives pour rester compatibles avec le contrôle de santé minimal du mock :

```json
{
  "status": "ok",
  "chunks": 0,
  "llm_model": "qwen2.5:1.5b",
  "embed_model": "nomic-embed-text"
}
```

Ce contrôle ne garantit ni une recommandation complète ni la disponibilité des modèles. `chunks` concerne la base documentaire ; les noms des modèles indiquent leur configuration.

## Relais applicatif

Le frontend appelle désormais l’API Express `api/`, qui relaie le même JSON vers le service configuré par `DATA_API_URL`. Le contrat Data validé reste identique ; les erreurs supplémentaires suivantes concernent le relais, sans imposer leur implémentation à FastAPI :

| HTTP | Code                    | Situation                                                  |
| ---- | ----------------------- | ---------------------------------------------------------- |
| 413  | `PAYLOAD_TOO_LARGE`     | Corps de requête supérieur à 64 Kio                        |
| 500  | `INTERNAL_ERROR`        | Erreur interne du relais                                   |
| 502  | `INVALID_DATA_RESPONSE` | Réponse Data invalide, statut non prévu ou mauvais univers |
| 504  | `DATA_TIMEOUT`          | Délai Data dépassé                                         |

Les erreurs utilisent la même enveloppe `error`, avec `details: []`. Une panne réseau retourne 503 `SERVICE_UNAVAILABLE`. Les erreurs conformes de Data 422/503 sont transmises ; les autres erreurs sont normalisées sans exposer leur corps brut. Le délai par défaut est de 30 secondes, configurable côté serveur.

## Cache applicatif (version 0.6.0)

Les champs d’entrée Data restent identiques. Express ajoute `provenance` aux réponses `success`/`no_match`, avec `source` (`cache`, `direct`, `mock`) et `generated_at`, ainsi que les versions pour le cache. En mode cache, une saisie inconnue retourne HTTP 200 `cache_miss`, `recommendation: null`, `message` et `examples` ; ce n’est pas un `no_match`. `GET /examples` expose le mode et les demandes connues. FastAPI n’a pas à implémenter ces extensions Express. Voir [le guide](cache-recommandations.md) et [OpenAPI](../openapi.yaml).
