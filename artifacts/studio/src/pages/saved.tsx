import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CapeLink, useCape } from '@/components/cape';
import { CompareSlider } from '@/components/compare-slider';
import { ClientHeader, ConfirmButton, ErrorNote } from '@/components/studio-ui';
import { useFavorites } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { newDraft, removeFavorite, saveDraft } from '@/lib/store';
import type { Favorite } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function Saved() {
  const favorites = useFavorites();
  const drape = useCape();
  const [problem, setProblem] = useState('');

  const open = async (favorite: Favorite, stage: 'fitting' | 'book') => {
    setProblem('');
    try {
      await saveDraft({
        ...newDraft('client'), stage, ...(favorite.image ? {} : { session: favorite.id.replace(/-\d$/, '') }), photo: favorite.photo, answers: favorite.answers, report: favorite.report,
        activeStyle: favorite.styleIndex,
        looks: favorite.image ? [{ id: favorite.id, styleIndex: favorite.styleIndex, image: favorite.image, provider: favorite.provider, changes: favorite.changes }] : [],
        current: favorite.image ? { [favorite.styleIndex]: favorite.id } : {},
      });
      drape('/client');
    } catch (error) {
      setProblem(errorMessage(error, 'That look could not be opened.'));
    }
  };
  const drop = (id: string) =>
    void removeFavorite(id).catch((error: unknown) => setProblem(errorMessage(error, 'That look could not be removed.')));

  return (
    <div className="min-h-[100dvh]">
      <ClientHeader />
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-6 md:px-10 md:pt-12">
        <h1 className="display text-[clamp(3.25rem,9vw,8rem)]">Looks you kept.</h1>
        {problem ? <div className="mt-6"><ErrorNote testId="status-saved-error">{problem}</ErrorNote></div> : null}
        {favorites.isPending ? (
          <div role="status" aria-label="Loading saved looks" className="mt-10 grid gap-8 md:grid-cols-2"><div className="breathe aspect-[4/5] bg-secondary" /><div className="breathe aspect-[4/5] bg-secondary" /></div>
        ) : favorites.isError ? (
          <div className="mt-8"><ErrorNote testId="status-favorites-error" onRetry={() => void favorites.refetch()}>Your saved looks could not be read from this browser.</ErrorNote></div>
        ) : favorites.data.length === 0 ? (
          <div className="mt-10 grid bg-cape text-ivory md:grid-cols-2">
            <img src={`${import.meta.env.BASE_URL}images/tools.jpg`} alt="" className="aspect-[4/3] size-full object-cover" />
            <div className="flex flex-col items-start justify-end p-6 md:p-12">
              <h2 className="display text-4xl md:text-5xl">Nothing on the rail yet.</h2>
              <p className="mt-4 text-lg">When a cut feels like you, save it. It will wait here in this browser.</p>
              <CapeLink href="/client" className="btn btn-ivory mt-7" data-testid="link-start-fitting">Go to my fitting</CapeLink>
            </div>
          </div>
        ) : (
          <ul className="mt-12 grid gap-x-12 gap-y-16 md:grid-cols-2">
            {favorites.data.map((favorite, i) => (
              <li key={favorite.id} className={cn('settle', i % 2 === 1 && 'md:mt-28')} data-testid={`card-favorite-${favorite.id}`}>
                {favorite.image ? (
                  <CompareSlider before={favorite.photo} after={favorite.image} name={favorite.style.name} className="aspect-[4/5] w-full" testId={`slider-favorite-${favorite.id}`} />
                ) : (
                  <div className="relative">
                    <img src={favorite.photo} alt="Your original portrait" className="aspect-[4/5] w-full bg-secondary object-cover" />
                    <span className="absolute bottom-3 left-3 bg-ink px-3 py-1 text-sm text-ivory">Not tried on yet</span>
                  </div>
                )}
                <h2 className="display mt-5 text-4xl md:text-5xl">{favorite.style.name}</h2>
                <p className="mt-3">{favorite.style.beard}</p>
                {favorite.changes.length ? <p className="mt-2 text-muted-foreground">With: {favorite.changes.join('. ')}</p> : null}
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <button type="button" className="btn btn-cape" onClick={() => void open(favorite, 'book')} data-testid={`button-book-${favorite.id}`}>Bring this to the chair <ArrowRight size={18} /></button>
                  <button type="button" className="link" onClick={() => void open(favorite, 'fitting')} data-testid={`button-refine-${favorite.id}`}>{favorite.image ? 'Keep refining' : 'Try it on'}</button>
                  <ConfirmButton label="Remove" confirm="Remove this look" onConfirm={() => drop(favorite.id)} testId={`button-remove-${favorite.id}`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
