import { AtelierApp } from '@/components/atelier/atelier-app';
import { getBase } from '@/lib/base/store';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const base = await getBase();
  return (
    <AtelierApp
      options={{ categorie: base.categories, marche: base.countries }}
    />
  );
}
