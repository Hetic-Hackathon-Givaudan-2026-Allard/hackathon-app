import { Bookmark, FileText, History } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
          utiles pour tester la démonstration.
        </p>
      </header>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold">
              Les fonctionnalités disponibles
            </h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
            <li>
              Choisissez entre parfum et arôme dans{' '}
              <strong className="text-foreground">Nouveau Brief</strong>, puis
              décrivez la demande de votre client.
            </li>
            <li>
              Ajustez les cinq préférences de 0 à 10 : Gourmand, Premium,
              Naturel, Audace et Bien-être. Vous pouvez aussi renseigner le
              contexte du client, qui reste facultatif.
            </li>
            <li>
              Consultez le produit recommandé, sa description, son score de
              correspondance et les explications associées.
            </li>
            <li>
              Enregistrez le brief et son résultat sur cet appareil pour les
              retrouver dans{' '}
              <strong className="text-foreground">Projets</strong>.
            </li>
          </ol>
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <Card className="h-full rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                <History className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold">
                Les réponses précalculées
              </h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
            <p>
              La démonstration publique utilise de vraies réponses du service
              Data, calculées à l’avance et enregistrées pour être consultables
              sans attendre un nouveau calcul.
            </p>
            <p>
              Choisissez un exemple pour remplir automatiquement le brief, les
              préférences et le contexte, puis lancez la recherche. Le résultat
              indique sa provenance et sa date de génération.
            </p>
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-violet-950">
              <p className="font-medium">
                Une demande différente peut être absente du cache.
              </p>
              <p className="mt-1">
                Dans ce cas, une modale permet de modifier la demande ou de
                revenir aux exemples. Cela ne signifie pas qu’aucun produit ne
                correspond à votre besoin.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                <Bookmark className="size-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold">Les sauvegardes locales</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
            <p>
              Après une recommandation, choisissez{' '}
              <strong className="text-foreground">
                Enregistrer sur cet appareil
              </strong>
              . Aucun compte n’est nécessaire.
            </p>
            <p>
              Dans <strong className="text-foreground">Projets</strong>, vous
              pouvez consulter le résultat enregistré, reprendre tous les
              paramètres dans un nouveau brief ou supprimer la sauvegarde après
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
