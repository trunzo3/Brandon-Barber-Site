import { useEffect, useRef, useState } from 'react';
import { useEditPortrait, useRecommendStyles } from '@workspace/api-client-react';
import type { Cut } from '@workspace/api-client-react';
import { BookingStep } from '@/components/consult/booking-step';
import { FittingRoom } from '@/components/consult/fitting-room';
import { PhotoStep } from '@/components/consult/photo-step';
import { QuestionStep } from '@/components/consult/question-step';
import { ReviewStep } from '@/components/consult/review-step';
import { CapeLink, clothImage } from '@/components/cape';
import { ConfirmButton, ErrorNote } from '@/components/studio-ui';
import { useAppointments, useDraft } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { dayKey, formatTime, relativeDay } from '@/lib/pacific';
import { QUESTIONS } from '@/lib/questions';
import { newDraft } from '@/lib/store';
import type { Answers, Appointment, Look } from '@/lib/types';

function Finished({ id, inChair, onRestart }: { id: string | null; inChair: boolean; onRestart: () => void }) {
  const { data, isPending } = useAppointments();
  const appointment = data?.find((item) => item.id === id);
  if (isPending) return <div role="status" aria-label="Loading appointment" className="breathe h-96 bg-secondary" />;
  if (!appointment) {
    return (
      <div className="max-w-xl">
        <h1 className="display text-6xl">That appointment is no longer here.</h1>
        <p className="mt-4 text-lg">It was removed from this browser.</p>
        <button type="button" className="btn btn-cape mt-6" onClick={onRestart} data-testid="button-restart">Start a new consultation</button>
      </div>
    );
  }
  return (
    <div className="settle cape-cloth grid text-ivory md:grid-cols-[5fr_6fr]" style={clothImage}>
      <img src={appointment.previewImage ?? appointment.photo} alt={`${appointment.chosen.name} for ${appointment.clientName}`} className="aspect-[4/5] size-full bg-cape-deep object-cover" />
      <div className="flex flex-col justify-between gap-10 p-6 md:p-12">
        <div>
          <h1 className="display text-[clamp(3rem,7vw,6rem)]" data-testid="text-confirmation">{inChair ? 'It is in the book.' : `See you in the chair, ${appointment.clientName.split(' ')[0]}.`}</h1>
          <p className="mt-6 font-serif text-2xl" data-testid="text-appointment-time">{relativeDay(dayKey(appointment.start))}, {formatTime(appointment.start)} Pacific</p>
          <p className="mt-2 text-lg">{appointment.chosen.name}. {appointment.chosen.beard}</p>
          {!inChair ? <p className="mt-5 border-t border-ivory/40 pt-4">This appointment is simulated. No time is held with the real studio, and the details are only in this browser.</p> : null}
        </div>
        <div className="flex flex-wrap gap-3">
          <CapeLink href={`/barber/book/${appointment.id}`} className="btn btn-ivory" data-testid="link-view-barber">{inChair ? 'Open the appointment' : 'See what the barber sees'}</CapeLink>
          <button type="button" className="btn btn-line" onClick={onRestart} data-testid="button-restart">Start another</button>
        </div>
      </div>
    </div>
  );
}

export function ConsultFlow({ mode, existing }: { mode: 'client' | 'chair'; existing?: Appointment }) {
  const { draft, update, storageFailed } = useDraft(mode === 'client' ? 'client' : `chair-${existing?.id ?? 'walk-in'}`);
  const recommend = useRecommendStyles();
  const edit = useEditPortrait();
  const [queued, setQueued] = useState(false);
  const [reading, setReading] = useState(0);
  const [readError, setReadError] = useState('');
  const [pending, setPending] = useState<Record<number, number>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const attempts = useRef<Record<number, string[]>>({});
  const session = useRef('');
  session.current = draft?.session ?? '';
  const stage = draft?.stage;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  // Only a user action queues AI work, never reloading a saved consultation.
  useEffect(() => {
    if (queued && stage === 'review' && draft?.photo) {
      setQueued(false);
      void read();
    }
  }, [queued, stage, draft]);

  if (!draft) return <div role="status" aria-label="Opening your consultation" className="breathe h-[60dvh] bg-secondary" />;

  const clearResults = () => {
    setPending({});
    setErrors({});
    setReadError('');
    return { report: null, looks: [], current: {}, activeStyle: 0, session: crypto.randomUUID() };
  };
  const restart = () => {
    clearResults();
    update(newDraft(draft.id));
  };

  const read = async () => {
    if (!draft.photo || reading) return;
    const started = draft.session;
    const began = Date.now();
    setReading(began);
    setReadError('');
    try {
      const report = await recommend.mutateAsync({ data: { photo: draft.photo, ...(draft.answers as Answers) } });
      if (session.current !== started) return;
      update({ report, looks: [], current: {}, activeStyle: 0, stage: 'fitting' });
      void drawPreview(0, [], report.styles[0], began);
    } catch (error) {
      if (session.current === started) setReadError(errorMessage(error, 'The recommendations did not come back. Your photo and answers are still here.'));
    } finally {
      setReading(0);
    }
  };

  const drawPreview = async (styleIndex: number, changes: string[], style: Cut | undefined = draft.report?.styles[styleIndex], began = Date.now()) => {
    if (!draft.photo || !style || pending[styleIndex]) return;
    const started = draft.session;
    attempts.current[styleIndex] = changes;
    setPending((now) => ({ ...now, [styleIndex]: began }));
    setErrors((now) => ({ ...now, [styleIndex]: '' }));
    try {
      const joined = changes.join('; ');
      const { image } = await edit.mutateAsync({ data: { photo: draft.photo, style, texture: draft.answers.texture!, density: draft.answers.density!, ...(joined ? { changes: joined } : {}) } });
      if (session.current !== started) return;
      const look: Look = { id: crypto.randomUUID(), styleIndex, image, changes };
      update((now) => ({ ...now, looks: [...now.looks, look], current: { ...now.current, [styleIndex]: look.id } }));
    } catch (error) {
      if (session.current === started) setErrors((now) => ({ ...now, [styleIndex]: errorMessage(error, 'The preview could not be drawn. Your photo and earlier versions are safe.') }));
    } finally {
      if (session.current === started) setPending((now) => ({ ...now, [styleIndex]: 0 }));
    }
  };

  const inChair = mode === 'chair';
  const { photo, report } = draft;
  let screen;
  if (stage === 'done') {
    screen = <Finished id={draft.appointmentId} inChair={inChair} onRestart={restart} />;
  } else if (stage === 'photo' || !photo) {
    screen = (
      <PhotoStep
        photo={photo}
        onPhoto={(next) => update({ photo: next, ...clearResults() })}
        onContinue={() => {
          const complete = QUESTIONS.every((q) => draft.answers[q.key]);
          setQueued(complete);
          update({ stage: complete ? 'review' : 'questions' });
        }}
        onFile={existing ? { path: existing.photo, name: existing.clientName } : undefined}
      />
    );
  } else if (stage === 'questions') {
    const index = draft.question;
    screen = (
      <QuestionStep
        key={index} index={index} photo={photo} value={draft.answers[QUESTIONS[index].key]}
        finishes={QUESTIONS.every((q, i) => i === index || draft.answers[q.key])}
        onNext={(value) => {
          const key = QUESTIONS[index].key;
          if (report && draft.answers[key] === value) {
            update({ stage: 'fitting' });
            return;
          }
          const answers = { ...draft.answers, [key]: value };
          const next = QUESTIONS.findIndex((q) => !answers[q.key]);
          if (next === -1) {
            setQueued(true);
            update({ ...clearResults(), answers, stage: 'review' });
          } else {
            update({ answers, question: Math.min(index + 1, next) });
          }
        }}
        onBack={() => update(report ? { stage: 'fitting' } : index === 0 ? { stage: 'photo' } : { question: index - 1 })}
      />
    );
  } else if (stage === 'review' || !report) {
    screen = (
      <>
        {report && !reading ? <button type="button" className="link mb-4" onClick={() => update({ stage: 'fitting' })} data-testid="button-return-fitting">Return to my three cuts</button> : null}
        <ReviewStep
          photo={photo} answers={draft.answers} pending={reading || (queued ? Date.now() : 0)} error={readError} onSend={() => void read()}
          onEdit={(question) => update({ stage: 'questions', question })} onPhoto={() => update({ stage: 'photo' })}
        />
      </>
    );
  } else if (stage === 'book') {
    screen = (
      <BookingStep
        draft={draft} photo={photo} report={report} mode={mode} existing={existing}
        onBack={() => update({ stage: 'fitting' })} onDone={(appointmentId) => update({ stage: 'done', appointmentId })}
      />
    );
  } else {
    screen = (
      <FittingRoom
        draft={draft} photo={photo} report={report} update={update} pending={pending} errors={errors}
        onDraw={(index, changes) => void drawPreview(index, changes)}
        onRetry={(index) => void drawPreview(index, attempts.current[index] ?? [])}
        onChoose={() => update({ stage: 'book' })} onEdit={(question) => update({ stage: 'questions', question })}
        onPhoto={() => update({ stage: 'photo' })}
        chooseLabel={inChair ? 'Choose this cut' : 'Bring this to the chair'}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 pb-20 pt-6 md:px-10 md:pt-12">
      {storageFailed ? <div className="mb-6"><ErrorNote testId="status-storage-error">This browser is not saving your progress. You can carry on, but closing the tab will lose it.</ErrorNote></div> : null}
      {screen}
      {photo && stage !== 'done' && !reading ? (
        <div className="mt-12 border-t border-border pt-3">
          <ConfirmButton label="Start over" confirm="Yes, clear this consultation" onConfirm={restart} testId="button-start-over" />
        </div>
      ) : null}
    </main>
  );
}
