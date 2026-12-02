import { DEMO_FILE } from './demo';
import type { BriefInput } from './types';

/** Compte rendu d'exemple (client fictif), cohérent avec la base : pays, catégorie et budget existent. */
export const DEMO_BRIEF_TEXT =
  'Rendez-vous du 25 novembre avec Mme Salma Haddad, responsable développement produit chez Maison Al Noor, à Dubaï. ' +
  'Ils préparent le lancement d’une lotion pour le corps au printemps 2027, vendue aux Émirats arabes unis. ' +
  'La cible veut une fragrance fraîche et florale, autour de la fleur d’oranger et du jasmin, avec un fond légèrement ambré, mais rien de trop gourmand. ' +
  'Leur référence actuelle est jugée trop sucrée et tient mal : ils veulent une tenue d’au moins 8 heures. ' +
  'Budget formule : 135 €/kg maximum. Volume prévu : 12 tonnes la première année. ' +
  'Ils attendent nos échantillons (3 propositions de 50 g) avant le 15 janvier ; la décision sera prise par leur comité produit fin janvier.';

export function getBriefText(input: BriefInput | null) {
  if (!input) return undefined;
  if (input.text?.trim()) return input.text;
  if (
    input.kind === 'file' &&
    DEMO_FILE.kind === 'file' &&
    input.name === DEMO_FILE.name
  )
    return DEMO_BRIEF_TEXT;
  return undefined;
}
