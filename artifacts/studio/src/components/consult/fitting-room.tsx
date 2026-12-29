import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { StyleReport } from '@workspace/api-client-react';
import { ArrowRight, Bookmark } from 'lucide-react';
import { CompareSlider } from '@/components/compare-slider';
import { Preparing } from '@/components/consult/review-step';
import { AnswerList, ErrorNote } from '@/components/studio-ui';
import { useFavorites } from '@/hooks/use-local-data';
import type { UpdateDraft } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { removeFavorite, saveFavorite } from '@/lib/store';
import { models, names, type Run } from './use-previews';
import type { Answers, Draft, Provider } from '@/lib/types';
import { cn } from '@/lib/utils';

const NUDGES = ['A little longer on top', 'Softer at the sides', 'Shorter beard', 'Keep my natural hairline'];
const CHANGE_LIMIT = 500;

interface FittingRoomProps {
  draft: Draft;
  photo: string;
  report: StyleReport;
  update: UpdateDraft;
  runs: Record<number, Run>;
  compare: boolean;
  onCompare: (value: boolean) => void;
  onRefresh: () => void;
  onSecond: () => void;
  onDraw: (styleIndex: number, changes: string[]) => void;
  onRetry: (styleIndex: number, provider: Provider) => void;
  onChoose: () => void;
  onEdit: (question: number) => void;
  onPhoto: () => void;
  chooseLabel: string;
}

export function FittingRoom({ draft, photo, report, update, runs, compare, onCompare, onRefresh, onSecond, onDraw, onRetry, onChoose, onEdit, onPhoto, chooseLabel }: FittingRoomProps) {
  const { data: favorites } = useFavorites();
  const [words, setWords] = useState('');
  const [saveProblem, setSaveProblem] = useState('');
  const active = draft.activeStyle;
  const style = report.styles[active];
  const versions = draft.looks.filter((look) => look.styleIndex === active);
  const look = versions.find((item) => item.id === draft.current[active]) ?? null;
  const run = runs[active];
  const drawing = models.some(p=>run?.status[p]?.began);
  const failed = models.filter(p=>run?.status[p]?.error);
  const pair = drawing || failed.length ? run?.pair : look?.pair;
  const match = versions.filter(v=>pair && v.pair === pair);
  const sideBySide = match.length > 1 || ((drawing || failed.length > 0) && run?.providers.length === 2);
  const frame = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (drawing) frame.current?.scrollIntoView({behavior:'instant', block:'start'});
  },[drawing,active]);
  const select = (id: string) => update(now=>({...now,current:{...now.current, [active]:id}}));
  const favoriteId = look?.id ?? `${draft.session}-${active}`;
  const saved = favorites?.some((item) => item.id === favoriteId) ?? false;
  const request = [...(look?.changes ?? []), words.trim()].filter(Boolean).join('; ');
  const room = CHANGE_LIMIT - request.length;

  const toggleSaved = async () => {
    setSaveProblem('');
    try {
      if (saved) await removeFavorite(favoriteId);
      else {
        await saveFavorite({
          id: favoriteId, createdAt: new Date().toISOString(), style, styleIndex: active, photo,
          provider: look?.provider, image: look?.image ?? null, changes: look?.changes ?? [], answers: draft.answers as Answers, report,
        });
      }
    } catch (error) {
      setSaveProblem(errorMessage(error, 'This look could not be saved in your browser.'));
    }
  };
  const refine = (event: FormEvent) => {
    event.preventDefault();
    if (!words.trim() || room < 0 || drawing || !look) return;
    onDraw(active, [...look.changes, words.trim()]);
    setWords('');
  };

  return (
    <div className="settle">
      <h1 className="sr-only">Your hairstyle preview</h1>
      <div className="grid gap-7 md:grid-cols-2 md:gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="min-w-0 md:sticky md:top-6 md:self-start">
          <div ref={frame} className="scroll-mt-4">
            {sideBySide && <>
              <h2 className="display mb-3 text-3xl">Choose your preview</h2>
              <div className="mb-4 grid grid-cols-2 gap-3">
                {models.map(provider=>{
                  const variant = match.find(v=>v.provider === provider);
                  const status = run?.status[provider];
                  const selected = !!variant && look?.id === variant.id;
                  return <button type="button" key={provider} disabled={!variant} aria-pressed={selected} onClick={()=>variant && select(variant.id)} className="min-w-0 text-left" data-testid={`preview-${provider}`}>
                    <div className={cn('relative aspect-[4/5] overflow-hidden bg-ink',selected && 'outline-2 outline-offset-2 outline-brass-deep')}>
                      <img src={variant?.image ?? photo} alt="" className={cn('size-full object-cover',!variant && 'opacity-60')}/>
                      {status?.began ? <><div className="passing-light absolute inset-0 border-l-2 border-brass"/><Preparing began={status.began}/></> : !variant && <span className="absolute inset-0 grid place-items-center bg-black/60 text-sm text-white">Unavailable</span>}
                    </div>
                    <span className="mt-2 block text-sm font-medium">{names[provider]} {selected && '✓'}</span>
                  </button>;
                })}
              </div>
            </>}
            {failed.map(provider=>{
              const issue = run.status[provider]!;
              return <div key={provider} className="my-3"><ErrorNote testId={`status-preview-error-${provider}`} onRetry={drawing || issue.field ? undefined : ()=>onRetry(active,provider)}>{names[provider]}: {issue.error}</ErrorNote>
              {issue.field === 'photo' ? <button className="link" onClick={onPhoto}>Change photo</button> : issue.field === 'referencePhoto' ? <button className="link" onClick={()=>onEdit(6)}>Choose a reference</button> : issue.field && <button className="link" disabled={drawing} onClick={onRefresh}>Refresh recommendations</button>}</div>;
            })}
            {(!sideBySide || look?.pair === pair) && <div className="relative overflow-hidden">
              {look ? <CompareSlider previewFirst before={photo} after={look.image} name={style.name} afterLabel={names[look.provider ?? 'gemini']} className="aspect-[4/5] w-full" testId="slider-preview" /> : <img src={photo} alt="Your original portrait" className="aspect-[4/5] w-full bg-secondary object-cover" data-testid="img-original"/>}
              {!sideBySide && drawing && <div role="status" className="absolute inset-0 z-20 overflow-hidden">
                <div className="passing-light absolute inset-0 border-l-2 border-brass bg-linear-to-r from-cape/60 to-transparent"/>
                <Preparing began={run.status.gemini?.began ?? run.status.openai!.began!}/>
              </div>}
            </div>}
          </div>
          {look && !drawing && !sideBySide && look.provider !== 'openai' && !failed.length && <div className="mt-4">
            <button className="btn btn-line w-full" onClick={onSecond}>Compare with GPT Image 2</button>
            <p className="mt-2 text-sm text-muted-foreground">Sends this portrait, reference and cut details to OpenAI for a second preview.</p>
          </div>}
          {versions.length > Math.max(1,match.length) ? (
            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Versions of this cut">
              {versions.map((version, i) => (
                <button disabled={drawing} key={version.id} type="button" aria-pressed={version.id === look?.id} aria-label={`Version ${i + 1}, ${names[version.provider ?? "gemini"]}${version.changes.length ? `, ${version.changes.at(-1)}` : ', as recommended'}`}
                  onClick={() => update((now) => ({ ...now, current: { ...now.current, [active]: version.id } }))}
                  className={cn('relative h-20 w-16 shrink-0 overflow-hidden border-2 transition-colors', version.id === look?.id ? 'border-cape' : 'border-transparent')} data-testid={`button-version-${i}`}>
                  <img src={version.image} alt="" className="size-full object-cover" />
                </button>
              ))}
              <p className="pl-2 text-[0.9375rem] text-muted-foreground">{look?.changes.length ? look.changes.join('. ') : 'As recommended'}</p>
            </div>
          ) : null}
          {look && <p className="mt-3 text-[0.9375rem] text-muted-foreground">AI preview · Drag to compare with your original.</p>}
          {!drawing && <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={compare} onChange={e=>onCompare(e.target.checked)} className="size-5 shrink-0 accent-cape"/>Send future previews to both Gemini and OpenAI in this consultation</label>}
          <button className="link mt-2" disabled={drawing} onClick={()=>onEdit(6)}>Choose a different haircut photo</button>
        </div>

        <div className="min-w-0">
          <div className="border-t border-border">
            {report.styles.map((item, i) => {
              const open = i === active;
              return (
                <section key={i} className="border-b border-border">
                  <h2>
                    <button type="button" aria-expanded={open} onClick={() => { update({ activeStyle: i }); setWords(''); setSaveProblem(''); }} className="group flex w-full items-center justify-between gap-4 py-4 text-left" data-testid={`button-style-${i}`}>
                      <span className={cn('display text-[clamp(1.9rem,3.4vw,3rem)] transition-[transform,color] duration-300', open ? 'text-cape' : 'group-hover:translate-x-2')}>{item.name}</span>
                      <span className="shrink-0 text-[0.9375rem] text-muted-foreground">{models.some(p=>runs[i]?.status[p]?.began) ? 'Drawing' : draft.looks.some((l) => l.styleIndex === i) ? 'Tried on' : ''}</span>
                    </button>
                  </h2>
                  {open ? (
                    <div className="settle pb-7">
                      <p>{item.description}</p>
                      <p className="mt-4"><strong className="font-semibold">Beard.</strong> {item.beard}</p>
                      <p className="mt-4"><strong className="font-semibold">Why it suits you.</strong> {item.reason}</p>



                      {!look && (drawing || failed.length) ? null : !look ? (
                        <>
                          <button type="button" className="btn btn-cape mt-6 w-full" disabled={drawing} onClick={() => onDraw(i, [])} data-testid="button-try-on">{drawing ? 'Drawing your preview' : 'Try it on my photo'}</button>
                          <p className="mt-2 text-[0.9375rem] text-muted-foreground">Sends your original photo to Google Gemini{compare && ' and OpenAI'}.</p>
                        </>
                      ) : (
                        <form onSubmit={refine} className="mt-7">
                          <label htmlFor="refine" className="font-serif text-2xl">What would you change?</label>
                          <textarea id="refine" rows={2} value={words} maxLength={CHANGE_LIMIT} onChange={(event) => setWords(event.target.value)} placeholder="Less off the top, and a softer beard line" className="field mt-1 resize-none" data-testid="input-refinement" />
                          <div className="mt-3 flex flex-wrap gap-2">
                            {NUDGES.map((nudge, n) => (
                              <button key={nudge} type="button" onClick={() => setWords((now) => (now.includes(nudge) ? now : [now.trim(), nudge].filter(Boolean).join(', ')))} className="min-h-11 border border-input px-3 text-[0.9375rem] transition-transform hover:-translate-y-0.5 active:translate-y-0" data-testid={`button-nudge-${n}`}>{nudge}</button>
                            ))}
                          </div>
                          {room < 80 ? <p className="mt-3 text-[0.9375rem]" role="status">{room >= 0 ? `${room} characters left for this version.` : 'That is more than one drawing can take. Shorten it, or pick an earlier version to refine.'}</p> : null}
                          <button type="submit" className="btn btn-line mt-4 w-full" disabled={drawing || !words.trim() || room < 0} data-testid="button-refine">{drawing ? 'Drawing your preview' : 'Redraw with this change'}</button>
                        </form>
                      )}
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                        <button type="button" disabled={drawing && !look} aria-pressed={saved} onClick={() => void toggleSaved()} className="link no-underline" data-testid="button-favorite">
                          <Bookmark key={String(saved)} size={20} className={cn('settle', saved && 'fill-cape text-cape')} /> {saved ? 'Saved to your looks' : 'Save this look'}
                        </button>
                        <button type="button" className={cn('btn', look ? 'btn-cape' : 'btn-line')} disabled={drawing} onClick={onChoose} data-testid="button-choose">{chooseLabel} <ArrowRight size={18} /></button>
                      </div>
                      {saveProblem ? <div className="mt-4"><ErrorNote testId="status-save-error" onRetry={() => void toggleSaved()}>{saveProblem}</ErrorNote></div> : null}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
          <section className="mt-9">
            <h2 className="display text-3xl">Your consultation</h2>
            <p className="my-5" data-testid="text-summary">{report.summary}</p>
            <AnswerList answers={draft.answers} onEdit={onEdit} />
            <button type="button" className="link mt-3" onClick={onPhoto} data-testid="button-change-photo">Change photo</button>
          </section>
        </div>
      </div>
    </div>
  );
}
