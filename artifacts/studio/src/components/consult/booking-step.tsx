import { useState } from 'react';
import type { FormEvent } from 'react';
import type { StyleReport } from '@workspace/api-client-react';
import { ArrowLeft } from 'lucide-react';
import { ErrorNote } from '@/components/studio-ui';
import { useBookingDays } from '@/hooks/use-local-data';
import { booking } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatDay, formatTime, relativeDay } from '@/lib/pacific';
import { saveAppointment } from '@/lib/store';
import type { Answers, Appointment, Draft } from '@/lib/types';
import { cn } from '@/lib/utils';

interface BookingStepProps {
  draft: Draft;
  photo: string;
  report: StyleReport;
  mode: 'client' | 'chair';
  existing?: Appointment;
  onBack: () => void;
  onDone: (appointmentId: string) => void;
}

export function BookingStep({ draft, photo, report, mode, existing, onBack, onDone }: BookingStepProps) {
  const inChair = mode === 'chair';
  const days = useBookingDays();
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState('');
  const [name, setName] = useState(existing?.clientName ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const style = report.styles[draft.activeStyle];
  const look = draft.looks.find((item) => item.id === draft.current[draft.activeStyle]) ?? null;
  const shown = days.data?.find((item) => item.key === day) ?? days.data?.[0];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    const clientName = name.trim();
    if (!clientName || (!inChair && !slot) || busy) return;
    setBusy(true);
    setProblem('');
    let reservationId: string | null = null;
    try {
      const now = new Date().toISOString();
      let start = existing?.start ?? now;
      if (!inChair) {
        const reservation = await booking.reserve({ start: slot, clientName });
        reservationId = reservation.id;
        start = reservation.start;
      }
      const id = existing?.id ?? crypto.randomUUID();
      await saveAppointment({
        id, clientName, start, source: existing?.source ?? mode, createdAt: existing?.createdAt ?? now,
        photo, answers: draft.answers as Answers, summary: report.summary, styles: report.styles,
        chosen: style, previewImage: look?.image ?? null, changes: look?.changes ?? [], note: note.trim(),
        reservationId: existing?.reservationId ?? reservationId, updatedInChair: inChair ? now : null,
      });
      onDone(id);
    } catch (error) {
      if (reservationId) await booking.cancel(reservationId).catch(() => undefined);
      else setSlot('');
      setProblem(errorMessage(error, 'This could not be saved in your browser. Please try again.'));
      void days.refetch();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="settle grid gap-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:gap-16">
      <aside className="flex gap-5 md:block">
        <img src={look?.image ?? photo} alt={look ? `Preview of ${style.name}` : 'Your portrait'} className="aspect-[4/5] w-28 shrink-0 self-start bg-secondary object-cover md:w-full" />
        <div className="md:mt-5">
          <p className="display text-3xl md:text-4xl" data-testid="text-chosen-style">{style.name}</p>
          <p className="mt-2 text-muted-foreground">{style.beard}</p>
          {look?.changes.length ? <p className="mt-2">With: {look.changes.join('. ')}</p> : null}
          <button type="button" onClick={onBack} className="link mt-1" data-testid="button-back-to-fitting"><ArrowLeft size={17} /> Back to the fitting</button>
        </div>
      </aside>

      <div>
        <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]">{inChair ? 'Put it in the book.' : 'When will you sit down?'}</h1>
        {!inChair ? (
          <>
            <p className="mt-5 max-w-[38rem] border-l-2 border-brass pl-4" data-testid="text-simulated">
              This is a demonstration. The times are simulated, and nothing is reserved with the real studio.
            </p>
            <div className="mt-8">
              {days.isPending ? (
                <div role="status" aria-label="Loading times" className="space-y-4"><div className="breathe h-16 bg-secondary" /><div className="breathe h-32 bg-secondary" /></div>
              ) : days.isError ? (
                <ErrorNote testId="status-times-error" onRetry={() => void days.refetch()}>The simulated times could not be read from this browser.</ErrorNote>
              ) : (
                <>
                  <div role="group" aria-label="Day" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0">
                    {days.data.map((item) => {
                      const on = item.key === shown?.key;
                      return <button key={item.key} type="button" aria-pressed={on} onClick={() => { setDay(item.key); setSlot(''); }} className={cn('min-h-12 shrink-0 border px-4 transition-colors duration-200', on ? 'border-ink bg-ink text-ivory' : 'border-input hover:border-ink')} data-testid={`button-day-${item.key}`}>{formatDay(item.key, 'short')}</button>;
                    })}
                  </div>
                  {shown ? (
                    <fieldset className="settle mt-5" key={shown.key}>
                      <legend className="font-medium">{relativeDay(shown.key)}, Pacific time</legend>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                        {shown.slots.map((item) => (
                          <button key={item.start} type="button" disabled={!item.open} aria-pressed={slot === item.start} onClick={() => setSlot(item.start)} className={cn('relative isolate min-h-14 overflow-hidden border font-serif text-xl transition-colors duration-300 disabled:cursor-not-allowed disabled:line-through disabled:opacity-40', slot === item.start ? 'border-cape text-ivory' : 'border-input enabled:hover:border-cape')} data-testid={`button-slot-${item.start}`}>
                            <span className={cn('absolute inset-0 -z-10 origin-top bg-cape transition-transform duration-300', slot === item.start ? 'scale-y-100' : 'scale-y-0')} />
                            {formatTime(item.start)}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ) : null}
                  {tried && !slot ? <p role="alert" className="mt-3 text-destructive">Choose a time.</p> : null}
                </>
              )}
            </div>
          </>
        ) : (
          <p className="mt-5 text-lg text-muted-foreground">{existing ? `This replaces the consultation on ${existing.clientName}'s appointment.` : 'This is added to today as a walk-in.'}</p>
        )}

        <div className="mt-8 grid gap-6">
          <div>
            <label htmlFor="client-name" className="font-medium">{inChair ? 'Client name' : 'Your name'}</label>
            <input id="client-name" className="field" value={name} maxLength={80} autoComplete={inChair ? 'off' : 'name'} aria-invalid={tried && !name.trim()} aria-describedby="name-problem" onChange={(event) => setName(event.target.value)} data-testid="input-name" />
            <p id="name-problem" role="alert" className="text-destructive">{tried && !name.trim() ? 'Enter a name.' : ''}</p>
          </div>
          <div>
            <label htmlFor="client-note" className="font-medium">{inChair ? 'Notes for next time' : 'Anything I should know?'} <span className="font-normal text-muted-foreground">Optional</span></label>
            <textarea id="client-note" rows={2} maxLength={300} className="field resize-none" value={note} onChange={(event) => setNote(event.target.value)} data-testid="input-note" />
          </div>
        </div>
        {problem ? <div className="mt-5"><ErrorNote testId="status-booking-error">{problem}</ErrorNote></div> : null}
        <button type="submit" className="btn btn-cape mt-7 w-full" disabled={busy || (!inChair && !days.data)} data-testid="button-submit">
          {busy ? 'Saving' : inChair ? 'Save the consultation' : slot ? `Submit for ${formatTime(slot)}` : 'Submit consultation'}
        </button>
        <p className="mt-3 text-[0.9375rem] text-muted-foreground">Saved in this browser only. Open the barber entrance on this device to see it.</p>
      </div>
    </form>
  );
}
