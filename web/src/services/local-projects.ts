import { z } from 'zod';
import { newBriefSchema, type NewBriefForm } from '../schemas/new-brief.ts';
import {
  successResponseSchema,
  type SuccessfulRecommendation,
} from './data-api.ts';

export const PROJECTS_STORAGE_KEY = 'givaudan.projects.v1';
export const projectStatuses = {
  to_prepare: 'À préparer',
  to_present: 'À présenter',
  presented: 'Présenté',
  archived: 'Archivé',
} as const;
export const projectMetadataSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Donnez un nom au projet.')
      .max(120, 'Le nom est limité à 120 caractères.'),
    notes: z.string().max(5000, 'La note est limitée à 5 000 caractères.'),
    status: z.enum(['to_prepare', 'to_present', 'presented', 'archived']),
  })
  .strict();
export type ProjectMetadata = z.infer<typeof projectMetadataSchema>;
export type ProjectStatus = ProjectMetadata['status'];
type ProjectStorage = Pick<Storage, 'getItem' | 'setItem'>;
const projectSchema = z
  .object({
    name: projectMetadataSchema.shape.name.optional(),
    notes: projectMetadataSchema.shape.notes.default(''),
    status: projectMetadataSchema.shape.status.default('to_prepare'),
    id: z.uuid(),
    savedAt: z.iso.datetime(),
    form: newBriefSchema,
    result: successResponseSchema,
  })
  .superRefine((project, context) => {
    if (
      project.form.productType !==
      project.result.recommendation.product.product_type
    )
      context.addIssue({
        code: 'custom',
        path: ['result'],
        message: 'Le produit ne correspond pas au brief.',
      });
  })
  .transform((project) => ({
    ...project,
    name:
      project.name ?? project.result.recommendation.product.name.slice(0, 120),
  }));
const documentSchema = z
  .object({ version: z.literal(1), projects: z.array(projectSchema) })
  .superRefine((document, context) => {
    if (
      new Set(document.projects.map((project) => project.id)).size !==
      document.projects.length
    )
      context.addIssue({
        code: 'custom',
        message: 'Identifiants de projets dupliqués.',
      });
  });
export type LocalProject = z.infer<typeof projectSchema>;

export class ProjectStorageError extends Error {
  readonly code: 'unavailable' | 'quota' | 'invalid';
  constructor(code: 'unavailable' | 'quota' | 'invalid', message: string) {
    super(message);
    this.name = 'ProjectStorageError';
    this.code = code;
  }
}
function browserStorage(): ProjectStorage {
  try {
    const storage = globalThis.localStorage;
    if (!storage) throw new Error('Stockage absent');
    return storage;
  } catch {
    throw new ProjectStorageError(
      'unavailable',
      'Le stockage de ce navigateur est indisponible. Aucune sauvegarde n’a été effectuée.',
    );
  }
}
export function listProjects(storage?: ProjectStorage): LocalProject[] {
  const target = storage ?? browserStorage();
  let raw;
  try {
    raw = target.getItem(PROJECTS_STORAGE_KEY);
  } catch {
    throw new ProjectStorageError(
      'unavailable',
      'Les sauvegardes de ce navigateur sont inaccessibles. Réessayez après avoir vérifié ses réglages.',
    );
  }
  if (raw === null) return [];
  try {
    const document = documentSchema.parse(JSON.parse(raw));
    return document.projects.sort(
      (a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt),
    );
  } catch {
    throw new ProjectStorageError(
      'invalid',
      'Les sauvegardes locales sont illisibles ou leur version n’est pas prise en charge. Les données existantes ont été conservées.',
    );
  }
}
function persist(projects: LocalProject[], storage: ProjectStorage) {
  // Valider l’ensemble avant d’écraser la clé ; setItem échoue sans effacer l’ancienne valeur.
  const document = documentSchema.parse({ version: 1, projects });
  try {
    storage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(document));
  } catch (error) {
    const name =
      error && typeof error === 'object' && 'name' in error ? error.name : '';
    if (
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED_ERROR'
    )
      throw new ProjectStorageError(
        'quota',
        'Le stockage du navigateur est plein. Libérez de l’espace ou supprimez un ancien projet, puis réessayez.',
      );
    throw new ProjectStorageError(
      'unavailable',
      'L’écriture dans le navigateur a échoué. Les sauvegardes précédentes sont conservées.',
    );
  }
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, canonical(item)]),
    );
  return value;
}
function identity(form: NewBriefForm, result: SuccessfulRecommendation) {
  // La date de réception change à chaque appel direct ; elle ne crée pas seule un nouveau projet.
  return JSON.stringify(
    canonical({
      form,
      recommendation: result.recommendation,
      source: result.provenance.source,
      versions: result.provenance.versions ?? null,
    }),
  );
}
export function saveProject(
  form: NewBriefForm,
  result: SuccessfulRecommendation,
  storage?: ProjectStorage,
): { project: LocalProject; duplicate: boolean } {
  const parsedForm = newBriefSchema.parse(form);
  const parsedResult = successResponseSchema.parse(result);
  const target = storage ?? browserStorage();
  const projects = listProjects(target);
  const existing = projects.find(
    (project) =>
      identity(project.form, project.result) ===
      identity(parsedForm, parsedResult),
  );
  if (existing) return { project: existing, duplicate: true };
  const project = projectSchema.parse({
    id: globalThis.crypto.randomUUID(),
    savedAt: new Date().toISOString(),
    form: parsedForm,
    result: parsedResult,
  });
  persist([project, ...projects], target);
  return { project, duplicate: false };
}
export function removeProject(
  id: string,
  storage?: ProjectStorage,
): { projects: LocalProject[]; removed: boolean } {
  const target = storage ?? browserStorage();
  const current = listProjects(target);
  const projects = current.filter((project) => project.id !== id);
  if (projects.length === current.length)
    return { projects: current, removed: false };
  persist(projects, target);
  return { projects, removed: true };
}
export function updateProject(
  id: string,
  metadata: ProjectMetadata,
  storage?: ProjectStorage,
): LocalProject {
  const parsed = projectMetadataSchema.safeParse(metadata);
  if (!parsed.success)
    throw new ProjectStorageError('invalid', parsed.error.issues[0].message);
  const target = storage ?? browserStorage();
  const projects = listProjects(target);
  const existing = projects.find((project) => project.id === id);
  if (!existing)
    throw new ProjectStorageError(
      'invalid',
      'Ce projet n’existe plus. Fermez la fenêtre et actualisez la liste.',
    );
  const updated = { ...existing, ...parsed.data };
  persist(
    projects.map((project) => (project.id === id ? updated : project)),
    target,
  );
  return updated;
}

export function filterProjects(
  projects: LocalProject[],
  filters: {
    query: string;
    productType: 'all' | NewBriefForm['productType'];
    status: 'all' | ProjectStatus;
  },
): LocalProject[] {
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr')
      .trim();
  const query = normalize(filters.query);
  return projects.filter(
    (project) =>
      (filters.productType === 'all' ||
        project.form.productType === filters.productType) &&
      (filters.status === 'all' || project.status === filters.status) &&
      [
        project.name,
        project.form.clientName,
        project.result.recommendation.product.name,
      ].some((value) => normalize(value).includes(query)),
  );
}

export function storageErrorMessage(error: unknown): string {
  return error instanceof ProjectStorageError
    ? error.message
    : 'L’opération n’a pas abouti. Réessayez sans quitter la page.';
}
