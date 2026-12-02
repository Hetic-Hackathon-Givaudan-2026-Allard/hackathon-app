import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  requestRecommendation,
  loadExamples,
  fromExample,
  type RecommendationExamples,
  type RecommendationResponse,
} from '@/services/data-api';
import { saveProject, storageErrorMessage } from '@/services/local-projects';
import { LocalStorageNotice } from '@/components/local-storage-notice';
import { RecommendationResult } from '@/components/recommendation-result';
import {
  categories,
  markets,
  clientTypes,
  styleAxes,
  newBriefSchema,
  type ProductType,
  type StyleAxis,
  type NewBriefForm,
} from '@/schemas/new-brief';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  CircleX,
  FlaskConical,
  Leaf,
  Save,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

function initialForm(): NewBriefForm {
  return {
    productType: 'parfum' as ProductType,
    brief: '',
    preferences: {
      gourmand: 5,
      premium: 5,
      naturel: 5,
      audace: 5,
      bien_etre: 5,
    } as Record<StyleAxis, number>,
    clientName: '',
    market: '',
    category: '',
    clientType: '',
  };
}

const apiUrl = import.meta.env.DEV
  ? import.meta.env.VITE_APP_API_URL || 'http://localhost:3000'
  : '';

const pillClass =
  'h-10 cursor-pointer rounded-full px-5 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground';

function FieldError({
  field,
  errors,
}: {
  field: string;
  errors: Record<string, string>;
}) {
  return errors[field] ? (
    <div
      className="mt-3 flex items-start gap-2 text-sm text-destructive"
      role="alert"
    >
      <CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p id={`${field}-error`} className="text-sm text-destructive">
        {errors[field]}
      </p>
    </div>
  ) : null;
}

export default function NewBriefPage({
  initialBrief,
  resumedProjectName,
}: { initialBrief?: NewBriefForm; resumedProjectName?: string } = {}) {
  const [examples, setExamples] = useState<RecommendationExamples | null>(null);
  const [examplesError, setExamplesError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    loadExamples({ baseUrl: apiUrl, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setExamples(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setExamplesError(true);
      });
    return () => controller.abort();
  }, []);
  const [form, setForm] = useState(() =>
    initialBrief ? newBriefSchema.parse(initialBrief) : initialForm(),
  );
  const [resultForm, setResultForm] = useState<NewBriefForm | null>(null);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [cacheMissOpen, setCacheMissOpen] = useState(false);
  const cacheMissTarget = useRef<'brief' | 'examples'>('brief');
  const [examplesHighlighted, setExamplesHighlighted] = useState(false);
  const examplesTitle = useRef<HTMLHeadingElement>(null);
  const examplesFrame = useRef<number | null>(null);
  const highlightTimer = useRef<number | null>(null);
  const [recommendation, setRecommendation] =
    useState<RecommendationResponse | null>(null);
  const request = useRef<AbortController | null>(null);
  const examplesSection = useRef<HTMLElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const resultTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (resultOpen) {
      resultTitle.current?.focus();
      window.scrollTo({ top: 0 });
    }
  }, [resultOpen]);
  function returnToBrief() {
    setResultOpen(false);
    requestAnimationFrame(() =>
      document.getElementById('client-brief')?.focus(),
    );
  }
  useEffect(
    () => () => {
      request.current?.abort();
      toast.dismiss('recommendation-error');
      if (examplesFrame.current !== null)
        cancelAnimationFrame(examplesFrame.current);
      if (highlightTimer.current !== null)
        window.clearTimeout(highlightTimer.current);
    },
    [],
  );

  function validate(value: NewBriefForm) {
    const result = newBriefSchema.safeParse(value);
    const nextErrors: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.');
        nextErrors[key] ??= issue.message;
      }
    }
    setErrors(nextErrors);
    return result;
  }

  function updateForm(update: (previous: NewBriefForm) => NewBriefForm) {
    request.current?.abort();
    request.current = null;
    setPending(false);
    setRecommendation(null);
    setResultForm(null);
    setSaved(false);
    toast.dismiss('recommendation-error');
    setResultOpen(false);
    setCacheMissOpen(false);
    const next = update(form);
    setForm(next);
    if (attempted) validate(next);
  }

  function showExamples() {
    if (examplesFrame.current !== null)
      cancelAnimationFrame(examplesFrame.current);
    if (highlightTimer.current !== null)
      window.clearTimeout(highlightTimer.current);
    setExamplesHighlighted(true);
    // Wait until Radix has removed the modal and released its scroll lock.
    examplesFrame.current = requestAnimationFrame(() => {
      examplesFrame.current = requestAnimationFrame(() => {
        examplesFrame.current = null;
        const section = examplesSection.current;
        if (!section) return;
        examplesTitle.current?.focus({ preventScroll: true });
        section.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'instant'
            : 'smooth',
          block: 'start',
        });
        highlightTimer.current = window.setTimeout(() => {
          setExamplesHighlighted(false);
          highlightTimer.current = null;
        }, 6000);
      });
    });
  }

  function cancelSearch() {
    request.current?.abort();
    request.current = null;
    setPending(false);
    requestAnimationFrame(() =>
      document.getElementById('client-brief')?.focus(),
    );
  }

  function handleSave() {
    if (recommendation?.status !== 'success' || !resultForm) return;
    try {
      const saved = saveProject(resultForm, recommendation);
      setSaved(true);
      if (saved.duplicate)
        toast.info(
          'Cette recommandation est déjà enregistrée sur cet appareil.',
        );
      else toast.success('Recommandation enregistrée sur cet appareil.');
    } catch (error) {
      toast.error('Enregistrement impossible', {
        description: storageErrorMessage(error),
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setRecommendation(null);
    setResultForm(null);
    setSaved(false);
    toast.dismiss('recommendation-error');
    setResultOpen(false);
    setCacheMissOpen(false);
    setAttempted(true);
    const result = validate(form);
    if (!result.success) {
      const fieldIds: Record<string, string> = {
        brief: 'client-brief',
        clientName: 'client-name',
        market: 'target-market',
        category: 'product-category',
        clientType: 'client-type',
      };
      const firstField = String(result.error.issues[0]?.path[0]);
      document.getElementById(fieldIds[firstField])?.focus();
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    const startedAt = performance.now();
    try {
      const response = await requestRecommendation(result.data, {
        baseUrl: apiUrl,
        signal: controller.signal,
      });
      // Let the visual transition read clearly, even for an instant cache hit.
      // Slow requests and reduced-motion preferences incur no extra delay.
      const remaining = window.matchMedia('(prefers-reduced-motion: reduce)')
        .matches
        ? 0
        : 900 - (performance.now() - startedAt);
      if (remaining > 0 && !controller.signal.aborted) {
        await new Promise<void>((resolve) => {
          function finish() {
            window.clearTimeout(timer);
            controller.signal.removeEventListener('abort', finish);
            resolve();
          }
          const timer = window.setTimeout(finish, remaining);
          controller.signal.addEventListener('abort', finish, { once: true });
        });
      }
      if (!controller.signal.aborted) {
        setRecommendation(response);
        setResultForm(response.status === 'success' ? result.data : null);
        if (response.status === 'cache_miss') {
          cacheMissTarget.current = 'brief';
          setCacheMissOpen(true);
          setExamples({ mode: 'cache', examples: response.examples });
          setExamplesError(false);
        }
        setResultOpen(response.status === 'success');
      }
    } catch (error) {
      if (!controller.signal.aborted)
        toast.error('La recommandation a échoué', {
          id: 'recommendation-error',
          description:
            error instanceof Error
              ? error.message
              : 'Une erreur inattendue est survenue.',
          duration: 8000,
        });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  const styleSummary = styleAxes.every(
    (axis) => form.preferences[axis.key] === 5,
  )
    ? 'Profil équilibré · tous les critères à 5/10'
    : styleAxes
        .map((axis) => `${axis.label} ${form.preferences[axis.key]}`)
        .join(' · ');
  const contextCount = [
    form.clientName,
    form.market,
    form.category,
    form.clientType,
  ].filter(Boolean).length;

  if (resultOpen && recommendation?.status === 'success')
    return (
      <div className="recommendation-enter mx-auto max-w-5xl space-y-8 pb-12">
        <Button
          variant="ghost"
          onClick={returnToBrief}
          className="-ml-3 text-muted-foreground"
        >
          <ArrowLeft aria-hidden="true" /> Modifier le brief
        </Button>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
            Une piste pour votre prochain rendez-vous
          </p>
          <h1
            id="page-title"
            ref={resultTitle}
            tabIndex={-1}
            className="text-3xl font-semibold tracking-tight outline-none sm:text-5xl"
          >
            Votre recommandation.
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Un produit à découvrir, des arguments pour accompagner votre
            échange.
          </p>
        </div>
        <RecommendationResult result={recommendation} />
        <div className="flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <LocalStorageNotice />
          <Button
            disabled={saved}
            onClick={handleSave}
            className="shrink-0 rounded-full bg-violet-700 text-white hover:bg-violet-800"
          >
            <Save aria-hidden="true" />
            {saved
              ? 'Enregistré sur cet appareil'
              : 'Enregistrer dans mes projets'}
          </Button>
        </div>
      </div>
    );

  return (
    <div
      data-brief-universe={form.productType}
      className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-3xl flex-col justify-center gap-6 py-8 sm:py-12"
    >
      <div className="mb-3 space-y-4 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-700">
          <Sparkles aria-hidden="true" className="size-6" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-700">
          De l’idée à la découverte
        </p>
        <h1
          id="page-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl"
        >
          Que recherche votre client ?
        </h1>
        <p className="mx-auto max-w-lg text-sm leading-6 text-muted-foreground">
          Quelques mots pour décrire son envie. Un profil pour donner la
          direction.
        </p>
      </div>
      {resumedProjectName && (
        <p
          role="status"
          className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950 [overflow-wrap:anywhere]"
        >
          Brief réutilisé depuis « {resumedProjectName} ». Vos modifications ne
          changent pas le projet enregistré. Une nouvelle recherche n’est pas
          lancée automatiquement.
        </p>
      )}
      <form
        className="flex flex-col gap-4 [--primary:#4e3cbb] [--primary-foreground:#fff] [--ring:#4e3cbb]"
        noValidate
        onSubmit={handleSubmit}
        onReset={() => {
          request.current?.abort();
          request.current = null;
          setPending(false);
          setRecommendation(null);
          setResultForm(null);
          setSaved(false);
          toast.dismiss('recommendation-error');
          setResultOpen(false);
          setCacheMissOpen(false);
          setForm(initialForm());
          setErrors({});
          setAttempted(false);
        }}
      >
        <ToggleGroup
          type="single"
          variant="outline"
          value={form.productType}
          aria-label="Type de produit"
          className="flex items-center justify-center gap-2 w-full"
          onValueChange={(value) => {
            if (value === 'parfum' || value === 'arome') {
              updateForm((previous) => ({
                ...previous,
                productType: value,
                category:
                  value === previous.productType ? previous.category : '',
              }));
            }
          }}
        >
          <ToggleGroupItem type="button" value="parfum" className={pillClass}>
            Parfum
          </ToggleGroupItem>
          <ToggleGroupItem type="button" value="arome" className={pillClass}>
            Arômes
          </ToggleGroupItem>
        </ToggleGroup>

        <div
          aria-busy={pending}
          className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_12px_60px_-24px_rgba(78,60,187,0.3)] sm:p-7"
        >
          <Label htmlFor="client-brief" className="sr-only">
            La demande du client
          </Label>
          <Textarea
            id="client-brief"
            name="brief"
            readOnly={pending}
            aria-required="true"
            aria-invalid={!!errors.brief}
            aria-describedby={errors.brief ? 'brief-error' : undefined}
            placeholder="Décrivez les envies, les attentes et les contraintes de votre client…"
            value={form.brief}
            onChange={(event) =>
              updateForm((previous) => ({
                ...previous,
                brief: event.target.value,
              }))
            }
            className="min-h-36 resize-y  border-0 bg-transparent p-0 text-base leading-7 shadow-none focus-visible:ring-0 md:text-base"
          />
          <FieldError field="brief" errors={errors} />
          {pending && (
            <div
              role="status"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/70 px-4 text-center backdrop-blur-[2px]"
            >
              <div
                className={`search-orbit ${form.productType === 'arome' ? 'search-orbit-aroma' : ''}`}
                aria-hidden="true"
              >
                <span className="search-orbit-ring" />
                <span className="search-orbit-core">
                  {form.productType === 'parfum' ? (
                    <FlaskConical className="size-6" />
                  ) : (
                    <Leaf className="size-6" />
                  )}
                </span>
              </div>
              <p className="text-sm font-medium text-violet-950">
                Recherche de votre recommandation
                <span className="search-dots" aria-hidden="true">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Votre brief reste disponible.
              </p>
            </div>
          )}
        </div>
        <details
          className="group rounded-2xl border bg-white px-5 py-4"
          open={
            Object.keys(errors).some((key) => key.startsWith('preferences.')) ||
            undefined
          }
        >
          <summary className="flex cursor-pointer list-none items-center gap-3">
            <SlidersHorizontal
              className="size-4 shrink-0 text-violet-700"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                Profil recherché
              </span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                {styleSummary}
              </span>
            </span>
            <ChevronDown
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <fieldset className="mt-6 min-w-0">
            <legend className="sr-only">Profil de style</legend>
            <div className="flex flex-col gap-7">
              {styleAxes.map((axis) => (
                <div
                  key={axis.key}
                  className="grid grid-cols-[1fr_auto] items-center gap-4 sm:grid-cols-[100px_minmax(0,1fr)_48px]"
                >
                  <span
                    id={`${axis.key}-label`}
                    className="text-sm font-medium"
                  >
                    {axis.label}
                  </span>
                  <Slider
                    name={axis.key}
                    aria-label={axis.label}
                    aria-invalid={!!errors[`preferences.${axis.key}`]}
                    aria-describedby={
                      errors[`preferences.${axis.key}`]
                        ? `preferences.${axis.key}-error`
                        : undefined
                    }
                    min={0}
                    max={10}
                    step={1}
                    value={[form.preferences[axis.key]]}
                    onValueChange={([value]) =>
                      updateForm((previous) => ({
                        ...previous,
                        preferences: {
                          ...previous.preferences,
                          [axis.key]: value,
                        },
                      }))
                    }
                    className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto"
                  />
                  <output
                    className="col-start-2 row-start-1 text-right text-sm text-muted-foreground tabular-nums sm:col-start-3 sm:row-start-auto"
                    aria-labelledby={`${axis.key}-label`}
                  >
                    {form.preferences[axis.key]} / 10
                  </output>
                  <FieldError
                    field={`preferences.${axis.key}`}
                    errors={errors}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        </details>
        <details
          className="group rounded-2xl border bg-white px-5 py-4"
          open={
            ['clientName', 'market', 'category', 'clientType'].some(
              (key) => !!errors[key],
            ) || undefined
          }
        >
          <summary className="flex cursor-pointer list-none items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">
                Contexte du client{' '}
                <span className="font-normal text-muted-foreground">
                  · facultatif
                </span>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {contextCount
                  ? `${contextCount} information(s) renseignée(s)`
                  : 'Marché, catégorie et informations client'}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-5 grid gap-x-5 gap-y-6 border-t pt-5 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
              <Label htmlFor="client-name">Nom du client</Label>
              <Input
                id="client-name"
                name="client_name"
                aria-invalid={!!errors.clientName}
                aria-describedby={
                  errors.clientName ? 'clientName-error' : undefined
                }
                placeholder="Nom de l’entreprise ou de la marque"
                value={form.clientName}
                onChange={(event) =>
                  updateForm((previous) => ({
                    ...previous,
                    clientName: event.target.value,
                  }))
                }
                className="h-12 rounded-xl bg-muted/20 px-4"
              />
              <FieldError field="clientName" errors={errors} />
              <p className="text-xs leading-5 text-muted-foreground">
                Ce nom sert à identifier vos sauvegardes. Il reste dans
                l’application et n’est pas envoyé au service Data.
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="target-market">Marché visé</Label>
              <Select
                name="region"
                value={form.market}
                onValueChange={(market) =>
                  updateForm((previous) => ({
                    ...previous,
                    market: market === 'not_specified' ? '' : market,
                  }))
                }
              >
                <SelectTrigger
                  id="target-market"
                  aria-invalid={!!errors.market}
                  aria-describedby={errors.market ? 'market-error' : undefined}
                  className="min-h-12 w-full min-w-0 rounded-xl bg-muted/20 px-4 py-3 text-left whitespace-normal data-[size=default]:h-auto [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:line-clamp-none"
                >
                  <SelectValue placeholder="Sélectionner un marché" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_specified">Non précisé</SelectItem>
                  {markets.map((market) => (
                    <SelectItem key={market} value={market}>
                      {market}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError field="market" errors={errors} />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="product-category">Catégorie de produit</Label>
              <Select
                name="category"
                value={form.category}
                onValueChange={(category) =>
                  updateForm((previous) => ({
                    ...previous,
                    category: category === 'not_specified' ? '' : category,
                  }))
                }
              >
                <SelectTrigger
                  id="product-category"
                  aria-invalid={!!errors.category}
                  aria-describedby={
                    errors.category ? 'category-error' : undefined
                  }
                  className="min-h-12 w-full min-w-0 rounded-xl bg-muted/20 px-4 py-3 text-left whitespace-normal data-[size=default]:h-auto [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:line-clamp-none"
                >
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_specified">Non précisée</SelectItem>
                  {categories[form.productType].map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError field="category" errors={errors} />
            </div>
            <fieldset className="min-w-0 border-t pt-5 sm:col-span-2">
              <legend className="float-left mb-3 w-full text-sm font-medium">
                Type de client
              </legend>
              <ToggleGroup
                type="single"
                variant="outline"
                value={form.clientType}
                id="client-type"
                tabIndex={-1}
                aria-label="Type de client"
                aria-invalid={!!errors.clientType}
                aria-describedby={
                  errors.clientType ? 'clientType-error' : undefined
                }
                className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3"
                onValueChange={(clientType) => {
                  updateForm((previous) => ({ ...previous, clientType }));
                }}
              >
                {clientTypes.map((type) => (
                  <ToggleGroupItem
                    type="button"
                    key={type}
                    value={type}
                    className="h-auto min-h-12 w-full cursor-pointer rounded-xl px-3 py-3 text-center text-sm leading-5 whitespace-normal data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary"
                  >
                    {type}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Un seul choix. Cliquez à nouveau sur le type sélectionné pour le
                retirer.
              </p>
              <FieldError field="clientType" errors={errors} />
            </fieldset>
          </div>
        </details>
        {Object.keys(errors).length > 0 && (
          <p
            role="alert"
            className="text-sm text-destructive flex items-center"
          >
            <CircleX aria-hidden="true" className="size-4 inline-block mr-2" />
            Complétez les informations indiquées avant de continuer.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            ref={submitButton}
            type={pending ? 'button' : 'submit'}
            onClick={pending ? cancelSearch : undefined}
            className="cursor-pointer h-12 rounded-full px-6 sm:ml-auto"
          >
            {pending ? 'Annuler la recherche' : 'Découvrir la recommandation'}
            {!pending && <ArrowUp className="size-4" aria-hidden="true" />}
          </Button>
          <Button
            type="reset"
            variant="outline"
            className="h-12 rounded-full px-6 cursor-pointer"
          >
            Effacer
          </Button>
        </div>
      </form>
      {examples?.mode === 'cache' && (
        <p
          role="note"
          className="text-center text-xs leading-5 text-muted-foreground"
        >
          Démonstration · réponses précalculées. Utilisez un exemple pour
          découvrir une recommandation disponible.
        </p>
      )}
      {examplesError && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Les exemples n’ont pas pu être chargés. Rechargez la page pour
          réessayer.
        </p>
      )}
      {examples && examples.examples.length > 0 && (
        <section
          ref={examplesSection}
          tabIndex={-1}
          aria-labelledby="demo-examples-title"
          className={`scroll-mt-24 space-y-3 rounded-2xl border p-5 text-center transition-colors duration-500 motion-reduce:transition-none ${examplesHighlighted ? 'border-violet-300 bg-violet-50 ring-2 ring-violet-200/70' : 'border-transparent'}`}
        >
          <h2
            id="demo-examples-title"
            ref={examplesTitle}
            tabIndex={-1}
            className={`rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 ${examplesHighlighted ? 'text-sm font-semibold text-violet-950' : 'text-xs text-muted-foreground'}`}
          >
            {examplesHighlighted
              ? `Choisissez un exemple ${form.productType === 'parfum' ? 'de parfum' : 'd’arôme'} pour essayer la démonstration`
              : 'Un peu d’inspiration ? Ces exemples remplissent les critères sans lancer la recherche.'}
          </h2>
          {examplesHighlighted && (
            <p className="text-sm leading-6 text-violet-900">
              Choisir un exemple remplace les critères du formulaire, sans
              lancer la recherche.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            {examples.examples
              .filter(
                (example) =>
                  fromExample(example).productType === form.productType,
              )
              .map((example) => (
                <Button
                  key={example.id}
                  type="button"
                  variant="ghost"
                  className="h-auto max-w-full whitespace-normal rounded-full border border-dashed px-3 py-2 text-xs font-normal text-muted-foreground hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                  onClick={() => {
                    setExamplesHighlighted(false);
                    updateForm(() => fromExample(example));
                    requestAnimationFrame(() =>
                      document.getElementById('client-brief')?.focus(),
                    );
                  }}
                >
                  {example.label}
                </Button>
              ))}
          </div>
        </section>
      )}
      <section
        aria-label="Résultat de la recommandation"
        aria-live="polite"
        aria-busy={pending}
        className="space-y-4"
      >
        {recommendation?.status === 'no_match' && (
          <RecommendationResult result={recommendation} />
        )}
      </section>
      <AlertDialog open={cacheMissOpen} onOpenChange={setCacheMissOpen}>
        <AlertDialogContent
          className="rounded-2xl sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (cacheMissTarget.current === 'examples') showExamples();
            else document.getElementById('client-brief')?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Recommandation non préchargée</AlertDialogTitle>
            <AlertDialogDescription>
              Cette demande n’est pas disponible dans la démonstration. Cela ne
              signifie pas qu’aucun produit ne correspond à votre besoin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="min-w-0 flex-col-reverse gap-2 sm:flex-col-reverse">
            <AlertDialogCancel
              className="h-auto min-h-11 w-full min-w-0 whitespace-normal px-3 py-2 text-center"
              onClick={() => {
                cacheMissTarget.current = 'brief';
              }}
            >
              Modifier ma demande
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-auto min-h-11 w-full min-w-0 whitespace-normal px-3 py-2 text-center"
              onClick={() => {
                cacheMissTarget.current = 'examples';
              }}
            >
              Choisir un exemple disponible
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
