import type { BriefInput, ReadBriefResponse } from './types';

export class ReadBriefError extends Error {}

/** Envoie le compte rendu à /api/read-brief (fichier ou texte) et renvoie texte + filtres déduits. */
export async function requestBriefReading(
  input: BriefInput,
  signal: AbortSignal,
): Promise<ReadBriefResponse> {
  let res: Response;
  if (input.kind === 'file') {
    if (!input.file) throw new ReadBriefError('Fichier indisponible');
    const form = new FormData();
    form.append('file', input.file);
    res = await fetch('/api/read-brief', {
      method: 'POST',
      body: form,
      signal,
    });
  } else {
    res = await fetch('/api/read-brief', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: input.text }),
      signal,
    });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ReadBriefError(data?.error ?? `Erreur ${res.status}`);
  return data as ReadBriefResponse;
}
