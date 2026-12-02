'use client';

import { Upload04Icon } from '@hugeicons/core-free-icons';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Icon } from './icon';

/** Remplace la base par un nouveau classeur Excel (mêmes onglets et colonnes). */
export function BaseImport() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function upload(file: File) {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/base', { method: 'POST', body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
      toast.success(
        `Base importée : ${data.produits} produits, ${data.projets.toLocaleString('fr-FR')} projets.`,
      );
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Import impossible');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? <Spinner className="size-3.5" /> : <Icon icon={Upload04Icon} />}
        {busy ? 'Import…' : 'Importer un classeur'}
      </Button>
    </>
  );
}
