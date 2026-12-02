import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FolderOpen,
  Trash2,
  Eye,
  SquarePen,
  FlaskConical,
  Leaf,
  Monitor,
  CalendarDays,
  Building2,
  Search,
  NotebookPen,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  listProjects,
  filterProjects,
  projectStatuses,
  type ProjectStatus,
  removeProject,
  storageErrorMessage,
  PROJECTS_STORAGE_KEY,
  type LocalProject,
} from '@/services/local-projects';
import type { NewBriefForm } from '@/schemas/new-brief';
import { styleAxes } from '@/schemas/new-brief';
import { RecommendationResult } from '@/components/recommendation-result';
import { LocalStorageNotice } from '@/components/local-storage-notice';
import { ProjectEditor } from '@/components/project-editor';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

const statusColors: Record<ProjectStatus, string> = {
  to_prepare: 'border-amber-200 bg-amber-50 text-amber-900',
  to_present: 'border-blue-200 bg-blue-50 text-blue-800',
  presented: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  archived: 'border-slate-200 bg-slate-100 text-slate-700',
};

export default function ProjectsPage({
  onResume,
}: {
  onResume: (form: NewBriefForm, projectName: string) => void;
}) {
  const actionTrigger = useRef<HTMLButtonElement | null>(null);
  const pageTitle = useRef<HTMLHeadingElement>(null);
  function restoreFocus() {
    const target = actionTrigger.current?.isConnected
      ? actionTrigger.current
      : pageTitle.current;
    target?.focus({ preventScroll: true });
  }
  const [projects, setProjects] = useState<LocalProject[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<LocalProject | null>(null);
  const [editing, setEditing] = useState<LocalProject | null>(null);
  const [query, setQuery] = useState('');
  const [productType, setProductType] = useState<
    'all' | NewBriefForm['productType']
  >('all');
  const [status, setStatus] = useState<'all' | ProjectStatus>('all');
  const visibleProjects = filterProjects(projects, {
    query,
    productType,
    status,
  });
  const hasFilters = !!query || productType !== 'all' || status !== 'all';
  function resetFilters() {
    setQuery('');
    setProductType('all');
    setStatus('all');
  }
  const [toDelete, setToDelete] = useState<LocalProject | null>(null);
  const reload = useCallback(() => {
    try {
      const projects = listProjects();
      setProjects(projects);
      setSelected((previous) =>
        previous
          ? (projects.find((project) => project.id === previous.id) ?? null)
          : null,
      );
      setError(null);
    } catch (error) {
      setError(storageErrorMessage(error));
    }
  }, []);
  useEffect(() => {
    reload();
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROJECTS_STORAGE_KEY || event.key === null) reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [reload]);

  function confirmDelete(): boolean {
    if (!toDelete) return false;
    try {
      const result = removeProject(toDelete.id);
      setProjects(result.projects);
      if (selected?.id === toDelete.id) setSelected(null);
      setToDelete(null);
      if (result.removed) toast.success('Projet supprimé de ce navigateur.');
      else toast.info('Ce projet a déjà été supprimé.');
      return true;
    } catch (error) {
      toast.error('Suppression impossible', {
        description: storageErrorMessage(error),
      });
      return false;
    }
  }
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="space-y-5">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
            Votre espace de travail
          </p>
          <h1
            ref={pageTitle}
            tabIndex={-1}
            id="page-title"
            className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
          >
            Vos projets
          </h1>
          <p className="max-w-xl text-base leading-7 text-muted-foreground">
            Retrouvez vos sélections et reprenez un brief pour préparer votre
            prochain échange.
          </p>
        </div>
        <details className="rounded-2xl border bg-white px-4 py-3 text-sm">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
            <Monitor
              aria-hidden="true"
              className="size-4 shrink-0 text-violet-700"
            />
            <span className="font-medium">Enregistrés dans ce navigateur</span>
            <span className="text-xs text-muted-foreground underline underline-offset-4">
              À savoir sur vos sauvegardes
            </span>
          </summary>
          <div className="mt-3 max-w-2xl space-y-2 border-t pt-3 leading-6 text-muted-foreground">
            <LocalStorageNotice />
            <p>
              Sur un navigateur partagé, les autres personnes qui l’utilisent
              peuvent consulter ces projets. Évitez les informations client
              sensibles.
            </p>
          </div>
        </details>
      </header>
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950 space-y-3"
        >
          <h2 className="font-semibold">Sauvegardes indisponibles</h2>
          <p className="text-sm">{error}</p>
          <Button type="button" variant="outline" onClick={reload}>
            Réessayer
          </Button>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
          <FolderOpen
            aria-hidden="true"
            className="size-10 text-muted-foreground"
          />
          <h2 className="font-semibold">Aucun projet enregistré</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Après une recommandation, choisissez « Enregistrer dans mes projets
            » pour la retrouver ici.
          </p>
        </div>
      ) : (
        <section aria-label="Projets enregistrés" className="space-y-4">
          <div className="grid items-end gap-4 rounded-2xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
            <div className="space-y-2 sm:col-span-2 lg:col-span-1">
              <Label htmlFor="project-search">Rechercher un projet</Label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-3 size-4 text-muted-foreground"
                />
                <Input
                  id="project-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Projet, client ou produit…"
                  className="h-10 pl-9"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-product">Type de produit</Label>
              <select
                id="filter-product"
                value={productType}
                onChange={(event) =>
                  setProductType(event.target.value as typeof productType)
                }
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
              >
                <option value="all">Tous les types</option>
                <option value="parfum">Parfums</option>
                <option value="arome">Arômes</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-status">Statut</Label>
              <select
                id="filter-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as typeof status)
                }
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
              >
                <option value="all">Tous les statuts</option>
                {Object.entries(projectStatuses).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              variant="ghost"
              disabled={!hasFilters}
              onClick={resetFilters}
              className="h-10"
            >
              Réinitialiser
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <h2 className="text-sm font-medium">
              <span role="status">
                {visibleProjects.length} sur {projects.length} projet
                {projects.length > 1 ? 's' : ''}
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Les plus récents en premier
            </p>
          </div>
          {visibleProjects.length === 0 && (
            <div className="rounded-2xl border border-dashed p-8 text-center">
              <h3 className="font-semibold">
                Aucun projet ne correspond à ces critères
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Essayez un autre nom ou élargissez les filtres.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={resetFilters}
              >
                Réinitialiser les filtres
              </Button>
            </div>
          )}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleProjects.map((project) => {
              const product = project.result.recommendation.product;
              const isPerfume = project.form.productType === 'parfum';
              const ProductIcon = isPerfume ? FlaskConical : Leaf;
              return (
                <article
                  key={project.id}
                  aria-labelledby={`project-${project.id}`}
                  className="flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-white transition-shadow hover:shadow-lg hover:shadow-violet-950/5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <span
                        className={`flex size-10 items-center justify-center rounded-xl ${isPerfume ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700'}`}
                      >
                        <ProductIcon aria-hidden="true" className="size-5" />
                      </span>
                      {isPerfume ? 'Parfum' : 'Arôme'}
                    </div>
                    <span
                      className="rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-800"
                      aria-label={`${project.result.recommendation.match_score} % de correspondance`}
                    >
                      {project.result.recommendation.match_score} %{' '}
                      <span className="font-normal">de correspondance</span>
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 px-6 pb-5 pt-5">
                    <div>
                      <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Nom du projet
                      </p>
                      <h3
                        id={`project-${project.id}`}
                        className="text-xl font-semibold leading-7 tracking-tight [overflow-wrap:anywhere]"
                      >
                        {project.name}
                      </h3>
                      <span
                        className={`mt-3 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusColors[project.status]}`}
                      >
                        {projectStatuses[project.status]}
                      </span>
                      <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
                        <Building2
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span className="sr-only">Entreprise : </span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {project.form.clientName || 'Client non renseigné'}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/50 p-3">
                      <ProductIcon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-violet-600"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          Produit recommandé
                        </p>
                        <p className="mt-1 text-sm font-medium leading-5 text-violet-950 [overflow-wrap:anywhere]">
                          {product.name}
                        </p>
                      </div>
                    </div>
                    <div className="flex-1 rounded-xl bg-[#faf9f7] p-4">
                      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Le brief
                      </p>
                      <p className="line-clamp-3 text-sm leading-6 text-foreground/80 [overflow-wrap:anywhere]">
                        {project.form.brief}
                      </p>
                    </div>
                    <time
                      dateTime={project.savedAt}
                      className="flex items-center gap-2 text-xs text-muted-foreground"
                    >
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      Enregistré le{' '}
                      {new Date(project.savedAt).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </time>
                  </div>
                  <div className="space-y-2 border-t px-5 py-4">
                    <Button
                      type="button"
                      className="w-full cursor-pointer rounded-xl bg-violet-700 text-white hover:bg-violet-800"
                      onClick={(event) => {
                        actionTrigger.current = event.currentTarget;
                        setSelected(project);
                      }}
                    >
                      <Eye aria-hidden="true" className="size-4" />
                      Voir la recommandation
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-xl"
                      onClick={(event) => {
                        actionTrigger.current = event.currentTarget;
                        setEditing(project);
                      }}
                    >
                      <NotebookPen aria-hidden="true" className="size-4" />
                      Organiser le projet
                    </Button>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-w-0 cursor-pointer rounded-lg text-muted-foreground"
                        onClick={() => onResume(project.form, project.name)}
                      >
                        <SquarePen aria-hidden="true" className="size-4" />
                        Réutiliser ce brief
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Supprimer le projet ${product.name}`}
                        title="Supprimer le projet"
                        className="shrink-0 cursor-pointer rounded-lg text-muted-foreground hover:bg-red-50 hover:text-destructive"
                        onClick={(event) => {
                          actionTrigger.current = event.currentTarget;
                          setToDelete(project);
                        }}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {editing && (
        <ProjectEditor
          key={editing.id}
          project={editing}
          onClose={() => setEditing(null)}
          restoreFocus={restoreFocus}
          onSaved={(updated) => {
            setProjects((current) =>
              current.map((project) =>
                project.id === updated.id ? updated : project,
              ),
            );
            setSelected((current) =>
              current?.id === updated.id ? updated : current,
            );
            setEditing(null);
            reload();
            toast.success('Projet mis à jour dans ce navigateur.');
          }}
        />
      )}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
          className="flex max-h-[90dvh] flex-col overflow-hidden rounded-2xl sm:max-w-3xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">
              {selected?.name}
            </DialogTitle>
            <DialogDescription>
              Copie conservée dans ce navigateur. Aucune recherche n’est
              relancée.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="min-h-0 overflow-y-auto space-y-6 pr-1">
              <section
                aria-label="Brief enregistré"
                className="space-y-3 rounded-xl border p-4"
              >
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusColors[selected.status]}`}
                >
                  {projectStatuses[selected.status]}
                </span>
                {selected.notes && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <h3 className="text-sm font-medium">Note personnelle</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                      {selected.notes}
                    </p>
                  </div>
                )}
                <h3 className="font-semibold">Brief enregistré</h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">
                  {selected.form.brief}
                </p>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Client</dt>
                    <dd className="break-words">
                      {selected.form.clientName || 'Non renseigné'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Marché</dt>
                    <dd>{selected.form.market || 'Non précisé'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Catégorie</dt>
                    <dd>{selected.form.category || 'Non précisée'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Type de client</dt>
                    <dd>{selected.form.clientType || 'Non précisé'}</dd>
                  </div>
                  {styleAxes.map((axis) => (
                    <div key={axis.key}>
                      <dt className="text-muted-foreground">{axis.label}</dt>
                      <dd>{selected.form.preferences[axis.key]} / 10</dd>
                    </div>
                  ))}
                </dl>
                <time
                  className="block text-xs text-muted-foreground"
                  dateTime={selected.savedAt}
                >
                  Enregistré le{' '}
                  {new Date(selected.savedAt).toLocaleString('fr-FR')}
                </time>
              </section>
              <RecommendationResult result={selected.result} />
              <LocalStorageNotice />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent
          className="rounded-2xl sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce projet ?</AlertDialogTitle>
            <AlertDialogDescription>
              La sauvegarde de « {toDelete?.name} » sera supprimée de ce
              navigateur. Cette action est définitive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                if (!confirmDelete()) event.preventDefault();
              }}
            >
              Supprimer le projet
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
