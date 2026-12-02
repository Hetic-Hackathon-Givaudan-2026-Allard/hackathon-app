'use client';

import {
  FileNotFoundIcon,
  RefreshIcon,
  SearchRemoveIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import type { ErrorKind } from '@/lib/atelier/types';
import { Icon } from './icon';

const COPY: Record<ErrorKind, { title: string; body: string }> = {
  unreadable: {
    title: 'Impossible de lire ce compte rendu',
    body: 'Le fichier semble vide, protégé par mot de passe ou dans un format non pris en charge. Essayez un PDF, DOCX ou TXT.',
  },
  'no-result': {
    title: 'Aucun produit ne correspond',
    body: 'Vos filtres sont peut-être incompatibles (par exemple un univers Arôme avec une catégorie Parfum). Retirez un filtre puis relancez la recherche.',
  },
};

export function ErrorState({
  kind,
  onRetry,
}: {
  kind: ErrorKind;
  onRetry: () => void;
}) {
  const { title, body } = COPY[kind];

  return (
    <Card role="alert" className="mx-auto w-full max-w-2xl">
      <Empty>
        <EmptyHeader>
          <EmptyMedia
            variant="icon"
            className="bg-destructive/10 text-destructive"
          >
            <Icon
              icon={kind === 'unreadable' ? FileNotFoundIcon : SearchRemoveIcon}
              className="size-5"
            />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{body}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onRetry}>
            <Icon icon={RefreshIcon} />
            {kind === 'unreadable'
              ? 'Choisir un autre fichier'
              : 'Modifier les filtres'}
          </Button>
        </EmptyContent>
      </Empty>
    </Card>
  );
}
