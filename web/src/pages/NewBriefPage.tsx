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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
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
import { CircleX, LoaderCircle, Save, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
      className="flex items-center gap-2 mt-1 text-sm text-destructive"
      role="alert"
    >
      <CircleX className="h-4 w-4 text-destructive" />
      <p id={`${field}-error`} className="text-sm text-destructive">
        {errors[field]}
      </p>
    </div>
  ) : null;
}

export default function NewBriefPage({
  initialBrief,
}: { initialBrief?: NewBriefForm } = {}) {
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
  const [recommendation, setRecommendation] =
    useState<RecommendationResponse | null>(null);
  const request = useRef<AbortController | null>(null);
  const examplesSection = useRef<HTMLElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      toast.dismiss('recommendation-error');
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
    const section = examplesSection.current;
    if (!section) return;
    section.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
    section.focus({ preventScroll: true });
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
    try {
      const response = await requestRecommendation(result.data, {
        baseUrl: apiUrl,
        signal: controller.signal,
      });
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

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="flex flex-col gap-6">
        <h1 id="page-title" className="text-2xl font-semibold tracking-tight">
          Que Cherche votre client ?
        </h1>
        <p className="text-muted-foreground">
          Décrivez sa demande avec ses mots, puis ajustez le style. L'outil
          propose le produit le plus adapté et explique pourquoi.
        </p>
      </div>
      {examples?.mode === 'cache' && (
        <aside
          role="note"
          className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950"
        >
          Mode démonstration : recommandations réelles précalculées. Choisissez
          un exemple ; une modification de ses paramètres peut ne pas avoir de
          réponse préchargée.
        </aside>
      )}
      {examplesError && (
        <p role="status" className="text-sm text-muted-foreground">
          Les exemples n’ont pas pu être chargés. Rechargez la page pour
          réessayer.
        </p>
      )}
      {examples && examples.examples.length > 0 && (
        <section
          ref={examplesSection}
          tabIndex={-1}
          aria-labelledby="demo-examples-title"
          className="scroll-mt-6 rounded-2xl border p-5 space-y-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <h2 id="demo-examples-title" className="font-semibold">
            Essayer un exemple
          </h2>
          <p className="text-sm text-muted-foreground">
            Un exemple remplit le brief, le style et le contexte. Son choix ne
            lance pas la recherche.
          </p>
          <div className="flex flex-wrap gap-2">
            {examples.examples.map((example) => (
              <Button
                key={example.id}
                type="button"
                variant="outline"
                className="rounded-full cursor-pointer"
                onClick={() => updateForm(() => fromExample(example))}
              >
                {example.label}
              </Button>
            ))}
          </div>
        </section>
      )}
      <form
        className="flex flex-col gap-6 [--primary:#4e3cbb] [--primary-foreground:#fff] [--ring:#4e3cbb]"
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
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="text-sm text-destructive">
            Complétez les informations indiquées avant de continuer.
          </p>
        )}
        <ToggleGroup
          type="single"
          variant="outline"
          value={form.productType}
          aria-label="Type de produit"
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

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Card className="min-w-0 rounded-2xl py-6 md:py-8">
            <CardHeader className="px-6 md:px-8">
              <CardTitle>
                <Label htmlFor="client-brief" className="text-lg font-semibold">
                  La demande du client
                </Label>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-8 px-6 md:px-8">
              <Textarea
                id="client-brief"
                name="brief"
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
                className="min-h-40 resize-y rounded-xl text-base md:text-base"
              />
              <FieldError field="brief" errors={errors} />
              <Separator />
              <fieldset className="min-w-0">
                <legend className="mb-6 text-lg font-semibold">
                  Profil de style
                </legend>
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
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-2xl py-6 md:py-8">
            <CardHeader className="px-6 md:px-8">
              <CardTitle className="text-lg font-semibold">
                Contexte du client — facultatif
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6 px-6 md:px-8">
              <p className="text-sm text-muted-foreground">
                Précisez le contexte pour affiner la recommandation. Le nom du
                client reste dans l’application.
              </p>
              <div className="flex flex-col gap-2">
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
                  className="h-11 rounded-xl"
                />
                <FieldError field="clientName" errors={errors} />
              </div>
              <div className="flex flex-col gap-2">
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
                    aria-describedby={
                      errors.market ? 'market-error' : undefined
                    }
                    className="h-11 w-full rounded-xl"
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
              <div className="flex flex-col gap-2">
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
                    className="h-11 w-full rounded-xl"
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
              <fieldset className="min-w-0">
                <legend className="mb-3 text-sm font-medium">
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
                  className="flex-wrap justify-start"
                  onValueChange={(clientType) => {
                    updateForm((previous) => ({ ...previous, clientType }));
                  }}
                >
                  {clientTypes.map((type) => (
                    <ToggleGroupItem
                      type="button"
                      key={type}
                      value={type}
                      className={pillClass}
                    >
                      {type}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <FieldError field="clientType" errors={errors} />
              </fieldset>
              <aside className="rounded-xl bg-primary/10 p-4 text-sm leading-relaxed">
                <p className="mb-1 font-semibold text-primary">Astuce</p>
                <p>
                  Plus le brief est précis, plus la recommandation est
                  pertinente. Vous pourrez toujours l’ajuster ensuite.
                </p>
              </aside>
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            ref={submitButton}
            disabled={pending}
            type="submit"
            className="cursor-pointer h-12 rounded-xl px-6"
          >
            {pending && (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            )}
            {pending ? 'Recherche en cours…' : 'Trouver le meilleur Produit'}
          </Button>
          <Button
            type="reset"
            variant="outline"
            className="h-12 rounded-xl px-6 cursor-pointer"
          >
            Effacer
          </Button>
        </div>
      </form>
      <section
        aria-label="Résultat de la recommandation"
        aria-live="polite"
        aria-busy={pending}
        className="space-y-4"
      >
        {pending && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border p-4 text-sm"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-5 animate-spin motion-reduce:animate-none"
            />
            Recherche du meilleur produit en cours…
          </div>
        )}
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
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                cacheMissTarget.current = 'brief';
              }}
            >
              Modifier ma demande
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                cacheMissTarget.current = 'examples';
              }}
            >
              Voir les exemples
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent
          className="flex max-h-[90dvh] w-[92vw] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            submitButton.current?.focus();
          }}
        >
          <DialogHeader className="relative shrink-0 border-b px-5 py-5 pr-14 text-left sm:px-7 sm:pr-16">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#4e3cbb]">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Votre sélection
            </div>
            <DialogTitle className="text-xl font-semibold tracking-tight">
              Votre recommandation
            </DialogTitle>
            <DialogDescription className="text-sm leading-6">
              {recommendation?.status === 'success' &&
              recommendation.provenance.source === 'cache'
                ? 'Recommandation précalculée à partir du service Data.'
                : recommendation?.status === 'success' &&
                    recommendation.provenance.source === 'mock'
                  ? 'Aperçu de démonstration · Produit fictif et score simulé.'
                  : 'Recommandation reçue en direct du service Data.'}
            </DialogDescription>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fermer la recommandation"
              className="absolute right-4 top-5 rounded-full text-muted-foreground"
              onClick={() => setResultOpen(false)}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
            {recommendation?.status === 'success' && (
              <RecommendationResult result={recommendation} />
            )}
          </div>
          <DialogFooter className="m-0 shrink-0 rounded-none border-t bg-muted/25 px-5 py-4 sm:px-7">
            <div className="flex w-full flex-col gap-3">
              <LocalStorageNotice />
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saved}
                  className="cursor-pointer"
                  onClick={handleSave}
                >
                  <Save className="size-4" aria-hidden="true" />
                  {saved
                    ? 'Enregistré sur cet appareil'
                    : 'Enregistrer sur cet appareil'}
                </Button>
                <Button
                  type="button"
                  className="cursor-pointer bg-[#4e3cbb] text-white hover:bg-[#40309e]"
                  onClick={() => setResultOpen(false)}
                >
                  Revenir au brief
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
