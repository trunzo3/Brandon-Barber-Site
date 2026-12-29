import { useState } from 'react';
import type { FormEvent } from 'react';
import type { StyleReport } from '@workspace/api-client-react';
import { ArrowRight, Bookmark } from 'lucide-react';
import { CompareSlider } from '@/components/compare-slider';
import { Elapsed } from '@/components/consult/review-step';
import { AnswerList, ErrorNote } from '@/components/studio-ui';
import { useFavorites } from '@/hooks/use-local-data';
import type { UpdateDraft } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { removeFavorite, saveFavorite } from '@/lib/store';
import type { Answers, Draft } from '@/lib/types';
import { cn } from '@/lib/utils';

const NUDGES = ['A little longer on top', 'Softer at the sides', 'Shorter beard', 'Keep my natural hairline'];
const CHANGE_LIMIT = 500;

interface FittingRoomProps {
  draft: Draft;
  photo: string;
  report: StyleReport;
  update: UpdateDraft;
  pending: Record<number, boolean>;
  errors: Record<number, string>;
  onDraw: (styleIndex: number, changes: string[]) => void;
  onRetry: (styleIndex: number) => void;
  onChoose: () => void;
  onEdit: (question: number) => void;
  onPhoto: () => void;
  chooseLabel: string;
}

export function FittingRoom({ draft, photo, report, update, pending, errors, onDraw, onRetry, onChoose, onEdit, onPhoto, chooseLabel }: FittingRoomProps) {
  const { data: favorites } = useFavorites();
  const [words, setWords] = useState('');
  const [saveProblem, setSaveProblem] = useState('');
  const active = draft.activeStyle;
  const style = report.styles[active];
  const versions = draft.looks.filter((look) => look.styleIndex === active);
  const look = versions.find((item) => item.id === draft.current[active]) ?? null;
  const drawing = Boolean(pending[active]);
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
          image: look?.image ?? null, changes: look?.changes ?? [], answers: draft.answers as Answers, report,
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
          <div className="relative">
            {look ? (
              <CompareSlider previewFirst before={photo} after={look.image} name={style.name} className="aspect-[4/5] w-full" testId="slider-preview" />
            ) : (
              <img src={photo} alt="Your original portrait" className="aspect-[4/5] w-full bg-secondary object-cover" data-testid="img-original" />
            )}
            {drawing ? (
              <div role="status" className="absolute inset-0 overflow-hidden text-ivory">
                <div className="absolute inset-0 bg-cape/60" />
                <div aria-hidden="true" className="passing-light absolute inset-0 border-l-2 border-brass" />
                <p className="absolute inset-x-5 bottom-5 bg-ink px-4 py-3">Drawing {style.name} on your photo. You can look at the others while you wait. <Elapsed /></p>
              </div>
            ) : null}
          </div>
          {versions.length > 1 ? (
            <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Versions of this cut">
              {versions.map((version, i) => (
                <button key={version.id} type="button" aria-pressed={version.id === look?.id} aria-label={`Version ${i + 1}${version.changes.length ? `, ${version.changes.at(-1)}` : ', as recommended'}`}
                  onClick={() => update((now) => ({ ...now, current: { ...now.current, [active]: version.id } }))}
                  className={cn('relative h-20 w-16 shrink-0 overflow-hidden border-2 transition-colors', version.id === look?.id ? 'border-cape' : 'border-transparent')} data-testid={`button-version-${i}`}>
                  <img src={version.image} alt="" className="size-full object-cover" />
                </button>
              ))}
              <p className="pl-2 text-[0.9375rem] text-muted-foreground">{look?.changes.length ? look.changes.join('. ') : 'As recommended'}</p>
            </div>
          ) : null}
          {look && <p className="mt-3 text-[0.9375rem] text-muted-foreground">AI preview · Drag to compare with your original.</p>}
          {errors[active] && <div className="mt-4"><ErrorNote testId="status-preview-error" onRetry={() => onRetry(active)}>{errors[active]}</ErrorNote></div>}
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
                      <span className="shrink-0 text-[0.9375rem] text-muted-foreground">{pending[i] ? 'Drawing' : draft.looks.some((l) => l.styleIndex === i) ? 'Tried on' : ''}</span>
                    </button>
                  </h2>
                  {open ? (
                    <div className="settle pb-7">
                      <p>{item.description}</p>
                      <p className="mt-4"><strong className="font-semibold">Beard.</strong> {item.beard}</p>
                      <p className="mt-4"><strong className="font-semibold">Why it suits you.</strong> {item.reason}</p>



                      {!look && (drawing || errors[i]) ? null : !look ? (
                        <>
                          <button type="button" className="btn btn-cape mt-6 w-full" disabled={drawing} onClick={() => onDraw(i, [])} data-testid="button-try-on">{drawing ? 'Drawing your preview' : 'Try it on my photo'}</button>
                          <p className="mt-2 text-[0.9375rem] text-muted-foreground">Sends your original photo to Google Gemini.</p>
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
