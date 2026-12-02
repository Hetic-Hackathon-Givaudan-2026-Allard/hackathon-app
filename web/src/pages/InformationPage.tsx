import { Bookmark, ChevronDown, FileText, History } from 'lucide-react';
import { LocalStorageNotice } from '@/components/local-storage-notice';

export default function InformationPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="space-y-2">
        <h1 id="page-title" className="text-2xl font-semibold tracking-tight">
          Informations
        </h1>
        <p className="text-muted-foreground">
          Découvrez les fonctionnalités de l’application et les informations
          utiles pour tester la démonstration. Ouvrez une rubrique pour en
          savoir plus.
        </p>
      </header>

      <details className="group overflow-hidden rounded-2xl border bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-600 [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold">
              Les fonctionnalités disponibles
            </h2>
          </div>
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="border-t px-5 py-5">
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
            <li>
              Choisissez entre parfum et arôme dans{' '}
              <strong className="text-foreground">Nouveau Brief</strong>, puis
              décrivez la demande de votre client.
            </li>
            <li>
              Ajustez les cinq préférences de 0 à 10 : Gourmand, Premium,
              Naturel, Audace et Bien-être. Vous pouvez aussi renseigner le
              contexte du client, qui reste facultatif. Ces réglages se trouvent
              dans les sections dépliables sous le brief ; les cinq notes sont
              initialisées à 5/10.
            </li>
            <li>
              Consultez le produit recommandé, sa description, son score de
              correspondance et les explications associées sur une page dédiée.
              « Modifier le brief » permet de revenir à votre saisie sans la
              perdre.
            </li>
            <li>
              Enregistrez le brief et son résultat sur cet appareil pour les
              retrouver dans{' '}
              <strong className="text-foreground">Projets</strong>.
            </li>
          </ol>
        </div>
      </details>

      <div className="flex flex-col gap-6">
        <details className="group overflow-hidden rounded-2xl border bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-600 [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                <History className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold">
                Les réponses précalculées
              </h2>
            </div>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="space-y-4 border-t px-5 py-5 text-sm leading-6 text-muted-foreground">
            <p>
              La démonstration publique utilise de vraies réponses du service
              Data, calculées à l’avance et enregistrées pour être consultables
              sans attendre un nouveau calcul.
            </p>
            <p>
              Choisissez un exemple pour remplir automatiquement le brief, les
              préférences et le contexte, puis lancez la recherche. Les exemples
              affichés correspondent au type sélectionné : parfum ou arôme.
              Choisir un exemple ne lance pas automatiquement la recherche. Le
              résultat indique sa provenance et sa date de génération.
            </p>
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-violet-950">
              <p className="font-medium">
                Une demande différente peut être absente du cache.
              </p>
              <p className="mt-1">
                Dans ce cas, une modale permet de modifier la demande ou de
                choisir un exemple disponible. Cette action mène aux exemples et
                les met temporairement en évidence, sans effacer votre brief.
                Choisir ensuite un exemple remplace les critères du formulaire.
                Cela ne signifie pas qu’aucun produit ne correspond à votre
                besoin.
              </p>
            </div>
          </div>
        </details>

        <details className="group overflow-hidden rounded-2xl border bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-600 [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                <Bookmark className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold">
                Vos projets et sauvegardes
              </h2>
            </div>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="space-y-4 border-t px-5 py-5 text-sm leading-6 text-muted-foreground">
            <p>
              Après une recommandation, choisissez{' '}
              <strong className="text-foreground">
                Enregistrer dans mes projets
              </strong>
              . Aucun compte n’est nécessaire.
            </p>
            <p>
              Dans <strong className="text-foreground">Projets</strong>, le nom
              du projet est distinct du produit recommandé. Le bouton «
              Organiser le projet » permet de :
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Personnaliser le nom du projet et ajouter une note personnelle.
              </li>
              <li>
                Suivre son statut : À préparer, À présenter, Présenté ou
                Archivé.
              </li>
            </ul>
            <p>
              Recherchez un projet par son nom, son client ou le produit
              recommandé. Combinez cette recherche avec les filtres de type et
              de statut. « Réinitialiser » efface la recherche et les filtres,
              sans supprimer vos projets. Les projets archivés restent
              consultables.
            </p>
            <p>
              « Voir la recommandation » ouvre la copie enregistrée sans nouveau
              calcul. « Réutiliser ce brief » préremplit tous les paramètres
              dans Nouveau Brief, sans lancer de recherche ni modifier le projet
              d’origine. Les notes personnelles et le statut restent attachés au
              projet ; ils ne sont pas envoyés au service Data.
            </p>
            <p>
              Les anciennes sauvegardes restent accessibles : elles reçoivent
              par défaut le nom du produit, une note vide et le statut À
              préparer. La suppression d’un projet demande toujours une
              confirmation.
            </p>
            <div className="rounded-xl bg-muted/50 p-4">
              <LocalStorageNotice />
            </div>
            <p>
              Les projets ne sont pas transférés vers un autre appareil ou
              navigateur. Sur un navigateur partagé, les autres personnes
              utilisant le même profil peuvent les consulter. Évitez les
              informations client sensibles.
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}
