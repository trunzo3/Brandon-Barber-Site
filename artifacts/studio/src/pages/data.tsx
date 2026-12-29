import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { ClientHeader, ConfirmButton, ErrorNote } from '@/components/studio-ui';
import { useAppointments, useFavorites } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { STORES, clearEverything, getAll } from '@/lib/idb';

export default function DataPage() {
  const favorites = useFavorites();
  const appointments = useAppointments();
  const client = useQueryClient();
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const own = appointments.data?.filter((item) => item.source !== 'sample' || item.updatedInChair).length;

  const attempt = async (work: () => Promise<void>, success: string) => {
    setMessage('');
    setProblem('');
    try {
      await work();
      setMessage(success);
    } catch (error) {
      setProblem(errorMessage(error, 'The browser could not do that. Please try again.'));
    }
  };
  const download = async () => {
    const entries = await Promise.all(STORES.map(async (store) => [store, await getAll(store)] as const));
    const url = URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(entries), null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'style-studio-data.json';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const erase = async () => {
    await clearEverything();
    client.removeQueries({ queryKey: ['local', 'reservations'] });
  };

  return (
    <div className="min-h-[100dvh]">
      <ClientHeader />
      <main className="mx-auto grid max-w-7xl gap-10 px-5 pb-24 pt-6 md:grid-cols-[6fr_5fr] md:gap-20 md:px-10 md:pt-12">
        <div>
          <h1 className="display text-[clamp(3.25rem,8vw,7rem)]">What stays, what leaves.</h1>
          <div className="mt-10 space-y-8 text-lg">
            <section><h2 className="font-serif text-3xl">Stays in this browser</h2><p className="mt-2">Your photos, answers, previews, saved looks and simulated appointments. There is no account and no cloud copy. Anyone using this browser can open them, including through the barber entrance.</p></section>
            <section><h2 className="font-serif text-3xl">Leaves this browser</h2><p className="mt-2">Your photo and answers go to Google Gemini when you finish the questions, to recommend three cuts and preview the first. Your original photo, the cut and any changes you request go there when you ask for a preview. If you choose comparison, your photo, selected reference and haircut instructions also go to OpenAI.</p></section>
          </div>
        </div>
        <section className="self-start bg-ink p-6 text-ivory md:mt-6 md:p-10" aria-label="Manage local data">
          <dl>
            <div className="flex items-baseline justify-between border-b border-ivory/25 pb-4"><dt>Saved looks</dt><dd className="font-serif text-5xl tabular-nums" data-testid="text-count-favorites">{favorites.data?.length ?? '–'}</dd></div>
            <div className="flex items-baseline justify-between border-b border-ivory/25 py-4"><dt>Appointments and in-chair notes</dt><dd className="font-serif text-5xl tabular-nums" data-testid="text-count-appointments">{own ?? '–'}</dd></div>
          </dl>
          <button type="button" className="btn btn-ivory mt-7 w-full" onClick={() => void attempt(download, 'Your copy is downloading.')} data-testid="button-export"><Download size={18} /> Download a copy</button>
          <div className="dark mt-4">
            <ConfirmButton label="Delete everything in this browser" confirm="Yes, delete it all" onConfirm={() => void attempt(erase, 'Everything has been deleted from this browser.')} testId="button-delete-all" />
          </div>
          <p className="mt-3 text-[0.9375rem] text-ivory/80">Deleting includes any consultation in progress. It cannot recall photos already sent to Gemini or OpenAI.</p>
          <p role="status" className="mt-4 text-brass" data-testid="status-data">{message}</p>
          {problem ? <ErrorNote testId="status-data-error">{problem}</ErrorNote> : null}
        </section>
      </main>
    </div>
  );
}
