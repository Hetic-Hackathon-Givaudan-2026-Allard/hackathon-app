import type {
  BriefInput,
  FilterValues,
  MarketArgument,
  Recommendation,
} from './types';

/** Données de démonstration et mise en forme de la proposition à copier. */

export function buildProposalText(
  r: Recommendation,
  marketArgs: MarketArgument[] = [],
) {
  return [
    'RÉSUMÉ INTERNE — ne pas transmettre au client (marge, probabilité). Pour le client : onglet « Email client ».',
    '',
    `Proposition — ${r.name} (${r.reference})`,
    r.tagline,
    `Probabilité de gagner : ${r.score} %${r.model ? ` (modèle entraîné sur ${r.model.trainedOn} projets passés)` : ''}`,
    '',
    'Pourquoi :',
    ...r.reasons.map((x) => `• ${x.title} — ${x.detail}`),
    '',
    'Argumentaire :',
    r.pitch,
    '',
    `Objection probable : ${r.objection}`,
    `Réponse : ${r.answer}`,
    '',
    'Alternatives :',
    ...r.alternatives.map(
      (a) => `• ${a.name} (${a.reference}) — ${a.score} % — ${a.note}`,
    ),
    '',
    ...(marketArgs.length
      ? [
          'Appuis marché (sources) :',
          ...marketArgs.map((a) => `• ${a.text}\n  Source : ${a.url}`),
          '',
        ]
      : []),
    'Base de données fictive — Potter Payper.',
  ].join('\n');
}

export const DEMO_FILE: BriefInput = {
  kind: 'file',
  name: 'CR_RDV_Al-Noor_Dubai.pdf',
  size: 84_210,
};

export const DEMO_FILTERS: FilterValues = {
  categorie: 'Soin corps',
  marche: 'Émirats arabes unis',
  budget: '135',
  tenue: '8',
  style: { frais: 85, floral: 85, boise: 15, gourmand: 15, oriental: 30 },
};
