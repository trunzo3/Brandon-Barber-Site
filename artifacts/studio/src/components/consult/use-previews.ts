import { useRef, useState } from 'react';
import { editPortrait, type Cut } from '@workspace/api-client-react';
import type { UpdateDraft } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { references, sampleData } from '@/lib/references';
import type { Draft, Look, Provider } from '@/lib/types';

export const models = ['gemini', 'openai'] as const;
export const names = { gemini: 'Gemini', openai: 'GPT Image 2' };
type Attempt = { changes: string[]; pair: string; providers: readonly Provider[] };
type Status = { began?: number; error?: string; field?: string };
export type Run = Attempt & { status: Partial<Record<Provider, Status>> };

export function usePreviews(draft: Draft | null, update: UpdateDraft, compare: boolean) {
  const [runs, setRuns] = useState<Record<number, Run>>({});
  const session = useRef(draft?.session);
  session.current = draft?.session;
  const reset = () => setRuns({});
  async function draw(index: number, changes: string[], style: Cut | undefined = draft?.report?.styles[index], began = Date.now(), retry?: Attempt) {
    if (!draft?.photo || !style || models.some(p=>runs[index]?.status[p]?.began)) return;
    const { photo, answers, session: started } = draft;
    const pair = retry?.pair ?? crypto.randomUUID();
    const providers = retry?.providers ?? (compare ? models : ['gemini'] as const);
    const previous = runs[index];
    const status = previous?.pair === pair ? {...previous.status} : {};
    for (const p of providers) status[p] = {began};
    setRuns(now => ({...now, [index]: {changes, pair, providers: providers.includes("openai") ? models : previous?.pair === pair ? previous.providers : providers, status}}));
    const reference = index === 0 && references.find(item=>item.name === answers.inspiration);
    const guide = reference ? sampleData(reference.src) : undefined;
    await Promise.all(providers.map(async provider => {
      let result: Status = {};
      try {
        const { image } = await editPortrait({ photo, style, provider, compareConsent: provider === 'openai',
          texture: answers.texture || undefined, density: answers.density || undefined,
          referencePhoto: await guide, changes: changes.join('; ') || undefined }, {signal: AbortSignal.timeout?.(150000)});
        if (started !== session.current) return;
        const look: Look = { id: crypto.randomUUID(), styleIndex: index, image, changes, provider, pair };
        update(now => {
          if (now.session !== started) return now;
          const selected = now.looks.find(l=>l.id === now.current[index]);
          return {...now, looks: [...now.looks, look], current: selected?.pair === pair ? now.current : {...now.current, [index]:look.id}};
        });
      } catch (e) {
        const field = (e as {data?: {field?: string}})?.data?.field;
        result = { field, error: errorMessage(e, 'The preview did not arrive. Check your connection and retry.') };
      } finally {
        if (started === session.current) setRuns(now => {
          const run = now[index];
          if (run?.pair !== pair) return now;
          return {...now, [index]: {...run, status: {...run.status, [provider]:result}}};
        });
      }
    }));
  }
  function retry(index: number, provider: Provider) {
    const run = runs[index];
    if (run) void draw(index, run.changes, undefined, Date.now(), {...run, providers:[provider]});
  }
  return { runs, reset, draw, retry };
}
