import { useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CapeLink } from '@/components/cape';
import { CompareSlider } from '@/components/compare-slider';
import { AnswerList, BarberHeader, ConfirmButton, ErrorNote } from '@/components/studio-ui';
import { useAppointments, useSamplesShown } from '@/hooks/use-local-data';
import { errorMessage } from '@/lib/errors';
import { dayKey, formatDay, formatTime, relativeDay } from '@/lib/pacific';
import { removeAppointment, setSamplesShown } from '@/lib/store';
import type { Appointment } from '@/lib/types';
import { cn } from '@/lib/utils';

type Tab = 'today' | 'upcoming' | 'past';
const TAB_NAMES: Record<Tab, string> = { today: 'Today', upcoming: 'Upcoming', past: 'Past' };

function tabFor(appointment: Appointment): Tab {
  const day = dayKey(appointment.start);
  const today = dayKey();
  return day === today ? 'today' : day > today ? 'upcoming' : 'past';
}

function origin(appointment: Appointment): string {
  if (appointment.source === 'sample') return appointment.updatedInChair ? 'Sample client, updated in the chair' : 'Sample client';
  if (appointment.source === 'chair') return 'Walk-in';
  return appointment.updatedInChair ? 'Updated in the chair' : 'Simulated booking';
}

function Brief({ appointment, onRemove }: { appointment: Appointment; onRemove: () => void }) {
  const others = appointment.styles.filter((style) => style.name !== appointment.chosen.name);
  return (
    <article className="settle" data-testid={`panel-appointment-${appointment.id}`}>
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-brass" data-testid="text-brief-time">{relativeDay(dayKey(appointment.start))}, {formatTime(appointment.start)}. {origin(appointment)}</p>
          <h1 className="display mt-2 text-[clamp(3rem,6vw,5.75rem)]" data-testid="text-client-name">{appointment.clientName}</h1>
        </div>
        <CapeLink href={`/barber/chair/${appointment.id}`} className="btn btn-cape w-full sm:w-auto" data-testid="link-start-chair">Consult in the chair <ArrowRight size={18} /></CapeLink>
      </header>

      <div className="mt-8 grid gap-9 xl:grid-cols-2 xl:gap-12">
        <div>
          {appointment.previewImage ? (
            <CompareSlider before={appointment.photo} after={appointment.previewImage} name={appointment.clientName} afterLabel={appointment.source === 'sample' && !appointment.updatedInChair ? 'Sample preview' : 'Preview'} className="aspect-[4/5] w-full" testId="slider-brief" />
          ) : (
            <img src={appointment.photo} alt={`${appointment.clientName}, original photo`} className="aspect-[4/5] w-full bg-secondary object-cover" />
          )}
          <div className="mt-3 flex gap-3">
            <a href={appointment.photo} download={`${appointment.clientName} original.jpg`} className="link text-[0.9375rem]" data-testid="link-download-original">Save original</a>
            {appointment.previewImage ? <a href={appointment.previewImage} download={`${appointment.clientName} preview`} className="link text-[0.9375rem]" data-testid="link-download-preview">Save preview</a> : <p className="py-2.5 text-[0.9375rem] text-muted-foreground">No preview was drawn.</p>}
          </div>
        </div>
        <div>
          <h2 className="display text-4xl text-brass md:text-5xl" data-testid="text-brief-style">{appointment.chosen.name}</h2>
          <p className="mt-4 text-lg">{appointment.chosen.description}</p>
          <p className="mt-3"><strong className="font-semibold">Beard.</strong> {appointment.chosen.beard}</p>
          {appointment.changes.length ? (
            <div className="mt-6 bg-cape p-5">
              <h3 className="font-semibold">Asked to change</h3>
              <ul className="mt-1">{appointment.changes.map((change, i) => <li key={i} className="font-serif text-xl">{change}</li>)}</ul>
            </div>
          ) : null}
          {appointment.note ? <p className="mt-6 border-l-2 border-brass pl-4"><strong className="font-semibold">Note.</strong> {appointment.note}</p> : null}
          <h3 className="mb-3 mt-8 font-serif text-2xl">How this hair behaves</h3>
          <AnswerList answers={appointment.answers} />
        </div>
      </div>

      <div className="mt-10 grid gap-8 border-t border-border pt-8 xl:grid-cols-2 xl:gap-12">
        <section><h3 className="font-serif text-2xl">Consultation summary</h3><p className="mt-3 text-lg">{appointment.summary}</p><p className="mt-4 text-muted-foreground">{appointment.chosen.reason}</p></section>
        {others.length ? (
          <section>
            <h3 className="font-serif text-2xl">Also suggested</h3>
            <ul className="mt-3 space-y-4">{others.map((style) => <li key={style.name}><strong className="font-semibold">{style.name}.</strong> {style.description} <span className="text-muted-foreground">{style.beard}.</span></li>)}</ul>
          </section>
        ) : null}
      </div>
      {appointment.source !== 'sample' || appointment.updatedInChair ? (
        <div className="mt-8 border-t border-border pt-3">
          <ConfirmButton label={appointment.source === 'sample' ? 'Restore the original sample' : 'Remove this appointment'} confirm={appointment.source === 'sample' ? 'Restore it' : 'Remove it from this browser'} onConfirm={onRemove} testId="button-remove-appointment" />
        </div>
      ) : null}
    </article>
  );
}

export default function Barber() {
  const { id } = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const appointments = useAppointments();
  const samples = useSamplesShown();
  const [picked, setPicked] = useState<Tab | null>(null);
  const [problem, setProblem] = useState('');

  const all = appointments.data ?? [];
  const requested = all.find((item) => item.id === id);
  const tab = picked ?? (requested ? tabFor(requested) : 'today');
  const listed = all.filter((item) => tabFor(item) === tab);
  const selected = requested ?? (id ? undefined : listed[0]);
  const count = (name: Tab) => all.filter((item) => tabFor(item) === name).length;
  const tabs = (['today', 'upcoming', 'past'] as const).filter((name) => name !== 'past' || count('past') > 0);

  const attempt = async (work: Promise<void>) => {
    setProblem('');
    try {
      await work;
    } catch (error) {
      setProblem(errorMessage(error, 'The browser could not save that change.'));
    }
  };
  const drop = async (appointment: Appointment) => {
    await attempt(removeAppointment(appointment));
    if (appointment.source !== 'sample') navigate('/barber');
  };

  return (
    <div className="dark min-h-[100dvh] bg-background text-foreground">
      <BarberHeader />
      <main className="mx-auto grid max-w-[90rem] gap-10 px-5 pb-20 pt-4 md:px-10 lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-14">
        <section className={cn('lg:sticky lg:top-6 lg:self-start', id && 'max-lg:hidden')} aria-label="Appointments">
          <h2 className="display text-6xl">The book</h2>
          <p className="mt-3 text-muted-foreground">{formatDay(dayKey())}, Pacific time</p>
          <CapeLink href="/barber/chair" className="btn btn-cape mt-6 w-full" data-testid="link-walk-in">Start a walk-in consultation</CapeLink>
          <Link href="/barber/compare" className="link mt-3 text-brass">Compare AI previews</Link>

          <div role="group" aria-label="Which appointments" className="mt-7 flex gap-6 border-b border-border">
            {tabs.map((name) => (
              <button key={name} type="button" aria-pressed={tab === name} onClick={() => { setPicked(name); if (id) navigate('/barber'); }} className={cn('relative min-h-12 text-lg transition-colors', tab === name ? 'text-ivory' : 'text-muted-foreground hover:text-ivory')} data-testid={`button-tab-${name}`}>
                {TAB_NAMES[name]} <span className="tabular-nums">{count(name)}</span>
                <span className={cn('absolute inset-x-0 -bottom-px h-0.5 origin-left bg-brass transition-transform duration-300', tab === name ? 'scale-x-100' : 'scale-x-0')} />
              </button>
            ))}
          </div>

          {appointments.isPending ? (
            <div role="status" aria-label="Loading appointments" className="space-y-3 py-4">{[0, 1, 2].map((i) => <div key={i} className="breathe h-24 bg-secondary" />)}</div>
          ) : appointments.isError ? (
            <div className="py-5"><ErrorNote testId="status-book-error" onRetry={() => void appointments.refetch()}>The book could not be read from this browser.</ErrorNote></div>
          ) : listed.length === 0 ? (
            <p className="py-8 text-lg text-muted-foreground" data-testid="text-empty-book">{tab === 'today' ? 'No one is booked today. A walk-in would be welcome.' : 'Nothing further ahead yet.'}</p>
          ) : (
            <ul>
              {listed.map((item, i) => {
                const key = dayKey(item.start);
                const newDay = tab !== 'today' && (i === 0 || dayKey(listed[i - 1].start) !== key);
                const on = selected?.id === item.id;
                return (
                  <li key={item.id}>
                    {newDay ? <p className="pb-1 pt-6 text-brass">{relativeDay(key)}</p> : null}
                    <Link href={`/barber/book/${item.id}`} aria-current={on ? 'true' : undefined} className="group relative isolate flex items-center gap-4 border-b border-border py-4" data-testid={`row-appointment-${item.id}`}>
                      <span className={cn('absolute inset-y-0 -left-4 -right-4 -z-10 origin-left bg-card transition-transform duration-300 max-lg:hidden', on ? 'scale-x-100' : 'scale-x-0')} />
                      <img src={item.photo} alt="" className="size-16 bg-secondary object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-serif text-2xl leading-tight">{item.clientName}</span>
                        <span className="mt-1 block truncate text-[0.9375rem]">{item.chosen.name}</span>
                        <span className="block text-sm text-muted-foreground">{origin(item)}</span>
                      </span>
                      <span className="self-start whitespace-nowrap pt-1 tabular-nums transition-transform duration-300 group-hover:-translate-x-1">{formatTime(item.start)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {problem ? <div className="mt-4"><ErrorNote testId="status-barber-error">{problem}</ErrorNote></div> : null}
          <button type="button" className="link mt-5 text-[0.9375rem] text-muted-foreground" onClick={() => void attempt(setSamplesShown(!(samples.data ?? true)))} data-testid="button-toggle-samples">{samples.data ?? true ? 'Hide sample clients' : 'Show sample clients'}</button>
          <p className="mt-1 text-sm text-muted-foreground">A demonstration book. It reads only from this browser, and anyone here can open it.</p>
        </section>

        <div className={cn('min-w-0', !id && 'max-lg:hidden')}>
          {id ? <Link href="/barber" className="link mb-4 lg:hidden" data-testid="link-back-book"><ArrowLeft size={18} /> The book</Link> : null}
          {selected ? (
            <Brief key={selected.id} appointment={selected} onRemove={() => void drop(selected)} />
          ) : appointments.isPending ? (
            <div aria-hidden="true" className="breathe h-[70dvh] bg-secondary" />
          ) : (
            <div className="relative">
              <img src={`${import.meta.env.BASE_URL}images/chair.jpg`} alt="An empty barber chair with a charcoal cape over its arm" className="h-[78dvh] w-full object-cover" />
              <p className="display absolute bottom-8 left-8 max-w-[12ch] text-6xl">{id ? 'That page of the book is gone.' : 'The chair is free.'}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
