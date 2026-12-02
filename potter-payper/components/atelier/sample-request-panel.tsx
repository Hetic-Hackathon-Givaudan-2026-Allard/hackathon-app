'use client';

import {
  Copy01Icon,
  Download01Icon,
  TestTube01Icon,
} from '@hugeicons/core-free-icons';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { STYLE_AXES, formatNumber } from '@/lib/atelier/filters';
import { findMissingInfo } from '@/lib/atelier/missing-info';
import type { FilterValues, Recommendation } from '@/lib/atelier/types';
import { fetchStructured } from './brief-structured';
import { Icon } from './icon';

interface Props {
  result: Recommendation;
  brief?: string;
  filters: FilterValues;
  company: string | null;
  productType: string | null;
}

interface Section {
  title: string;
  lines: string[];
}

const today = () =>
  new Date().toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

/** Demande d'échantillon / brief labo : faits de la base + compte rendu structuré par l'IA + points à confirmer. */
export function SampleRequestPanel({
  result,
  brief,
  filters,
  company,
  productType,
}: Props) {
  const structured = useSWR(
    brief ? (['structure', brief] as const) : null,
    fetchStructured,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  );
  const f = result.facts;
  const missing = brief ? findMissingInfo(brief, filters).missing : [];
  const s = structured.data?.brief;

  const sections: Section[] = [
    {
      title: 'Client',
      lines: [
        `Entreprise : ${company ?? 'à préciser'}`,
        `Pays de vente : ${filters.marche ?? 'à préciser'}`,
        `Produit à développer : ${productType ?? filters.categorie ?? 'à préciser'}${filters.categorie ? ` (catégorie ${filters.categorie})` : ''}`,
      ],
    },
    {
      title: 'Produit proposé',
      lines: [
        `${result.name} (${result.reference})${f ? `, ${f.prix.toLocaleString('fr-FR')} €/kg, ${f.dispo.toLowerCase()}` : ''}`,
        ...(f?.conformite && f.pays
          ? [
              `Conformité ${f.pays} : ${f.conformite.statut}${f.conformite.remarque ? ` (${f.conformite.remarque})` : ''}, à valider par le réglementaire`,
            ]
          : []),
        ...result.alternatives.map(
          (a) => `Alternative : ${a.name} (${a.reference})`,
        ),
      ],
    },
    {
      title: 'Profil cible (0 à 10)',
      lines: filters.style
        ? STYLE_AXES.map(
            (a) =>
              `${a.label} : ${formatNumber(filters.style![a.key] / 10)}${f ? ` (produit proposé : ${formatNumber(f.profil[a.key])})` : ''}`,
          )
        : ['Non précisé dans le compte rendu'],
    },
    {
      title: 'Besoins exprimés',
      lines: s?.besoins ?? [],
    },
    {
      title: 'Contraintes',
      lines: [
        ...(f?.budget && !s?.contraintes.some((l) => /budget/i.test(l))
          ? [`Budget formule : ${formatNumber(f.budget)} €/kg`]
          : []),
        ...(s?.contraintes ?? []),
      ],
    },
    { title: 'Échéances', lines: s?.echeances ?? [] },
    {
      title: 'À confirmer avec le client',
      lines: missing.map((m) => m.question),
    },
  ];

  const title = `Demande d’échantillon — ${result.name} (${result.reference})`;
  const plain = [
    title,
    `Date : ${today()}`,
    '',
    ...sections
      .filter((x) => x.lines.length)
      .flatMap((x) => [
        x.title.toUpperCase(),
        ...x.lines.map((l) => `- ${l}`),
        '',
      ]),
  ].join('\n');

  async function copy() {
    try {
      await navigator.clipboard.writeText(plain);
      toast.success('Demande copiée');
    } catch {
      toast.error(
        'Copie impossible. Vérifiez les autorisations du navigateur.',
      );
    }
  }

  function download() {
    const url = URL.createObjectURL(
      new Blob([plain], { type: 'text/plain;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `demande-echantillon-${result.reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon icon={TestTube01Icon} className="text-muted-foreground" />
          Demande d’échantillon
        </CardTitle>
        <CardDescription>
          À transmettre au laboratoire. Daté du {today()}.
        </CardDescription>
        <CardAction>
          {structured.isLoading && (
            <Badge variant="outline">
              <Spinner className="size-3" />
              Lecture du compte rendu…
            </Badge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="flex flex-col gap-4">
          {sections.map((x) => (
            <div key={x.title} className="flex flex-col gap-1.5">
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {x.title}
              </dt>
              <dd>
                {structured.isLoading && !x.lines.length ? (
                  <Skeleton className="h-4 w-2/3" />
                ) : x.lines.length ? (
                  <ul className="flex flex-col gap-1 text-sm">
                    {x.lines.map((l) => (
                      <li key={l} className="text-pretty">
                        {l}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {structured.error
                      ? 'Compte rendu non structuré (IA indisponible).'
                      : 'Rien dans le compte rendu.'}
                  </p>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copy}>
            <Icon icon={Copy01Icon} />
            Copier la demande
          </Button>
          <Button variant="outline" onClick={download}>
            <Icon icon={Download01Icon} />
            Télécharger (.txt)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
