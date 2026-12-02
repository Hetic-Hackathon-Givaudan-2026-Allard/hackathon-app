import { useState, type FormEvent } from 'react';
import {
  projectMetadataSchema,
  projectStatuses,
  updateProject,
  storageErrorMessage,
  type LocalProject,
  type ProjectStatus,
} from '@/services/local-projects';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export function ProjectEditor({
  project,
  onSaved,
  onClose,
  restoreFocus,
}: {
  project: LocalProject;
  onSaved: (project: LocalProject) => void;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const [draft, setDraft] = useState({
    name: project.name,
    notes: project.notes,
    status: project.status,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = projectMetadataSchema.safeParse(draft);
    if (!parsed.success) {
      const errors = Object.fromEntries(
        parsed.error.issues.map((issue) => [
          issue.path.join('.'),
          issue.message,
        ]),
      );
      setErrors(errors);
      document
        .getElementById(`project-${String(parsed.error.issues[0].path[0])}`)
        ?.focus();
      return;
    }
    setErrors({});
    try {
      onSaved(updateProject(project.id, parsed.data));
    } catch (error) {
      setFailure(storageErrorMessage(error));
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-lg"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Organiser le projet</DialogTitle>
          <DialogDescription>
            Modifiez son nom, son statut et vos notes. Le brief et la
            recommandation restent conservés.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="project-name">Nom du projet</Label>
            <Input
              autoFocus
              id="project-name"
              value={draft.name}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'project-name-error' : undefined}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
            {errors.name && (
              <p
                id="project-name-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.name}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-status">Statut</Label>
            <select
              id="project-status"
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm"
              value={draft.status}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  status: event.target.value as ProjectStatus,
                })
              }
            >
              {Object.entries(projectStatuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-notes">
              Note personnelle{' '}
              <span className="font-normal text-muted-foreground">
                · facultative
              </span>
            </Label>
            <Textarea
              id="project-notes"
              value={draft.notes}
              rows={5}
              aria-invalid={!!errors.notes}
              aria-describedby={
                errors.notes ? 'project-notes-error' : 'project-notes-help'
              }
              onChange={(event) =>
                setDraft({ ...draft, notes: event.target.value })
              }
              placeholder="Points à préparer, retour du client, prochaine étape…"
            />
            {errors.notes && (
              <p
                id="project-notes-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.notes}
              </p>
            )}
            <p
              id="project-notes-help"
              className="text-xs text-muted-foreground"
            >
              5 000 caractères maximum. Ces notes restent dans ce navigateur et
              ne sont pas envoyées à Data.
            </p>
          </div>
          {failure && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-destructive"
            >
              {failure}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit">Enregistrer les modifications</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
