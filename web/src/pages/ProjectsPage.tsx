import { useCallback, useEffect, useRef, useState } from 'react';
import { FolderOpen, Trash2, Eye, SquarePen } from 'lucide-react';
import { toast } from 'sonner';
import {
  listProjects,
  removeProject,
  storageErrorMessage,
  PROJECTS_STORAGE_KEY,
  type LocalProject,
} from '@/services/local-projects';
import type { NewBriefForm } from '@/schemas/new-brief';
import { styleAxes } from '@/schemas/new-brief';
import { RecommendationResult } from '@/components/recommendation-result';
import { LocalStorageNotice } from '@/components/local-storage-notice';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

export default function ProjectsPage({
  onResume,
}: {
  onResume: (form: NewBriefForm) => void;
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
      <header className="space-y-2">
        <h1
          ref={pageTitle}
          tabIndex={-1}
          id="page-title"
          className="text-2xl font-semibold tracking-tight"
        >
          Projets
        </h1>
        <p className="text-muted-foreground">
          Retrouvez vos briefs et leurs recommandations enregistrées sur cet
          appareil.
        </p>
        <LocalStorageNotice />
        <p className="text-xs text-muted-foreground">
          Sur un navigateur partagé, les autres personnes qui l’utilisent
          peuvent consulter ces projets. Évitez les informations client
          sensibles.
        </p>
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
            Après une recommandation, choisissez « Enregistrer sur cet appareil
            » pour la retrouver ici.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <article key={project.id} aria-labelledby={`project-${project.id}`}>
              <Card className="h-full rounded-2xl">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span>
                      {project.form.productType === 'parfum'
                        ? 'Parfum'
                        : 'Arôme'}
                    </span>
                    <span>
                      {project.result.recommendation.match_score} % de
                      correspondance
                    </span>
                  </div>
                  <CardTitle id={`project-${project.id}`}>
                    {project.result.recommendation.product.name}
                  </CardTitle>
                  {project.form.clientName && (
                    <p className="text-sm text-muted-foreground break-words">
                      {project.form.clientName}
                    </p>
                  )}
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={project.savedAt}
                  >
                    Enregistré le{' '}
                    {new Date(project.savedAt).toLocaleString('fr-FR')}
                  </time>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="line-clamp-3 break-words text-sm leading-6">
                    {project.form.brief}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="cursor-pointer"
                      onClick={(event) => {
                        actionTrigger.current = event.currentTarget;
                        setSelected(project);
                      }}
                    >
                      <Eye aria-hidden="true" className="size-4" />
                      Consulter
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="cursor-pointer"
                      onClick={() => onResume(project.form)}
                    >
                      <SquarePen aria-hidden="true" className="size-4" />
                      Reprendre ce brief
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="cursor-pointer text-destructive hover:text-destructive"
                      onClick={(event) => {
                        actionTrigger.current = event.currentTarget;
                        setToDelete(project);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </article>
          ))}
        </div>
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
            <DialogTitle>Recommandation enregistrée</DialogTitle>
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
              La sauvegarde de « {toDelete?.result.recommendation.product.name}{' '}
              » sera supprimée de ce navigateur. Cette action est définitive.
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
