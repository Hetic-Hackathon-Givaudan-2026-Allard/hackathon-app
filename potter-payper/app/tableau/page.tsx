import type { Metadata } from 'next';
import { after } from 'next/server';
import { BaseImport } from '@/components/atelier/base-import';
import { DealStatusControl } from '@/components/atelier/deal-status';
import { DemandBarChart } from '@/components/atelier/demand-bar-chart';
import { SiteHeader } from '@/components/atelier/site-header';
import { TrendWatchCard } from '@/components/atelier/trend-watch-card';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { DEAL_STATUS_LABEL, type DealStatus } from '@/lib/atelier/types';
import { getBase } from '@/lib/base/store';
import { getModel } from '@/lib/base/win-model';
import {
  GAP_THRESHOLD,
  getInsights,
  getRealOutcomes,
  type Count,
} from '@/lib/history';
import {
  WATCH_EVERY_DAYS,
  isWatchRunning,
  isWatchStale,
  runTrendWatch,
} from '@/lib/trend-watch';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tableau de bord — Potter Payper' };

const DAYS = 90;

function formatDate(sqlite: string) {
  return new Date(`${sqlite.replace(' ', 'T')}Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

const pct = (x: number) => `${Math.round(x * 100)} %`;

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-3xl font-semibold tracking-tight">{value}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardContent>
    </Card>
  );
}

function Chips({ items, empty }: { items: Count[]; empty: string }) {
  if (!items.length)
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((c) => (
        <li key={c.label}>
          <Badge variant="secondary">
            {c.label}
            <span className="text-muted-foreground tabular-nums">
              {c.count}
            </span>
          </Badge>
        </li>
      ))}
    </ul>
  );
}

const PIPELINE: DealStatus[] = ['propose', 'echantillon', 'gagne', 'perdu'];

export default async function DashboardPage() {
  const data = getInsights(DAYS);
  const base = await getBase();
  const model = getModel(base, getRealOutcomes()).info;

  // Veille hebdomadaire : relancée à la visite du tableau de bord quand le dernier passage date de plus de 7 jours.
  if (isWatchStale() && !isWatchRunning()) after(() => runTrendWatch());

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Tableau de bord
          </h1>
          <span className="text-sm text-muted-foreground">
            {DAYS} derniers jours · critères anonymisés
          </span>
        </div>

        {data.total === 0 ? (
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Aucune demande enregistrée</EmptyTitle>
                <EmptyDescription>
                  Chaque recherche lancée depuis la page Recherche apparaîtra
                  ici.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Demandes" value={String(data.total)} />
              <Stat
                label="Probabilité moyenne"
                value={data.avgScore === null ? '—' : `${data.avgScore} %`}
                hint="de gagner, pour le produit n°1"
              />
              <Stat
                label="Sans bonne réponse"
                value={String(data.gapCount)}
                hint={`meilleur produit sous ${GAP_THRESHOLD} %, ou aucun`}
              />
              <Stat
                label="Taux de gain réel"
                value={data.winRate === null ? '—' : pct(data.winRate)}
                hint={`${data.pipeline.gagne} gagnées / ${data.pipeline.gagne + data.pipeline.perdu} clôturées`}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Affaires</CardTitle>
                <CardDescription>
                  {PIPELINE.map(
                    (s) => `${DEAL_STATUS_LABEL[s]} : ${data.pipeline[s]}`,
                  ).join(' · ')}
                  . Saisir l’issue réentraîne le modèle.
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Catégorie</th>
                      <th className="py-2 pr-4 font-medium">Pays</th>
                      <th className="py-2 pr-4 font-medium">Produit proposé</th>
                      <th className="py-2 pr-4 text-right font-medium">
                        Probabilité
                      </th>
                      <th className="py-2 font-medium">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.deals.map((d) => (
                      <tr key={d.id} className="border-b last:border-0">
                        <td className="py-2 pr-4 text-muted-foreground tabular-nums">
                          {formatDate(d.date)}
                        </td>
                        <td className="py-2 pr-4">{d.categorie}</td>
                        <td className="py-2 pr-4">{d.marche}</td>
                        <td className="py-2 pr-4">{d.produit}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">
                          {d.score === null ? '—' : `${d.score} %`}
                        </td>
                        <td className="py-2">
                          {d.score === null ? (
                            <span className="text-muted-foreground">—</span>
                          ) : (
                            <DealStatusControl
                              id={d.id}
                              initialStatus={d.statut}
                              initialReason={d.motif}
                              size="sm"
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Trous du catalogue</CardTitle>
                <CardDescription>
                  Demandes pour lesquelles aucun produit n’atteint{' '}
                  {GAP_THRESHOLD} %. À transmettre à la R&D.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.gaps.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucun : le catalogue couvre toutes les demandes de la
                    période.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead className="text-left text-xs text-muted-foreground">
                        <tr className="border-b">
                          <th className="py-2 pr-4 font-medium">
                            Catégorie · pays
                          </th>
                          <th className="py-2 pr-4 text-right font-medium">
                            Demandes
                          </th>
                          <th className="py-2 pr-4 text-right font-medium">
                            Meilleur score
                          </th>
                          <th className="py-2 font-medium">
                            Ce qui était demandé
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.gaps.map((g) => (
                          <tr
                            key={`${g.categorie}|${g.marche}`}
                            className="border-b align-top last:border-0"
                          >
                            <td className="py-3 pr-4">
                              <span className="font-medium">{g.categorie}</span>
                              <span className="block text-muted-foreground">
                                {g.marche}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-right tabular-nums">
                              {g.count}
                            </td>
                            <td className="py-3 pr-4 text-right tabular-nums">
                              {g.bestScore === null
                                ? 'aucun produit'
                                : `${g.bestScore} %`}
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {g.products.map((p) => (
                                  <Badge key={p} variant="outline">
                                    {p}
                                  </Badge>
                                ))}
                                {[...g.profils, ...g.notes].map((c) => (
                                  <Badge key={c.label} variant="secondary">
                                    {c.label}
                                  </Badge>
                                ))}
                                {!g.products.length &&
                                  !g.notes.length &&
                                  !g.profils.length && (
                                    <span className="text-muted-foreground">
                                      Critères généraux uniquement
                                    </span>
                                  )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        <TrendWatchCard everyDays={WATCH_EVERY_DAYS} />

        {data.total > 0 && (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Demandes par catégorie</CardTitle>
                </CardHeader>
                <CardContent>
                  <DemandBarChart data={data.byCategorie} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Demandes par pays</CardTitle>
                </CardHeader>
                <CardContent>
                  <DemandBarChart data={data.byMarche} />
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Notes les plus demandées</CardTitle>
                </CardHeader>
                <CardContent>
                  <Chips
                    items={data.topNotes}
                    empty="Aucune note précise citée dans les comptes rendus."
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Profils les plus demandés</CardTitle>
                </CardHeader>
                <CardContent>
                  <Chips
                    items={data.topProfils}
                    empty="Aucun profil marqué dans les demandes."
                  />
                </CardContent>
              </Card>
            </div>
          </>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Base de données</CardTitle>
            <CardDescription>
              {base.source} · importée le{' '}
              {new Date(base.importedAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </CardDescription>
            <CardAction>
              <BaseImport />
            </CardAction>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-2">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Produits</dt>
                <dd className="text-lg font-semibold">
                  {base.products.length.toLocaleString('fr-FR')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Clients</dt>
                <dd className="text-lg font-semibold">
                  {base.clientCount.toLocaleString('fr-FR')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Projets passés</dt>
                <dd className="text-lg font-semibold">
                  {base.totals.n.toLocaleString('fr-FR')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  Taux de gain historique
                </dt>
                <dd className="text-lg font-semibold">
                  {pct(base.totals.won / base.totals.n)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">
                  Modèle de probabilité de gain
                </dt>
                <dd>
                  Entraîné sur {model.trainedOn.toLocaleString('fr-FR')} projets
                  {model.realOutcomes
                    ? ` + ${model.realOutcomes} issue${model.realOutcomes > 1 ? 's' : ''} saisie${model.realOutcomes > 1 ? 's' : ''}`
                    : ''}
                  . Sur des projets mis de côté, il classe un projet gagné
                  au-dessus d’un projet perdu {pct(model.auc)} du temps.
                </dd>
              </div>
            </dl>
            <div className="flex flex-col gap-2">
              <span className="text-sm text-muted-foreground">
                Motifs de perte (projets passés)
              </span>
              <DemandBarChart data={base.lossReasons} unit="Projets perdus" />
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
