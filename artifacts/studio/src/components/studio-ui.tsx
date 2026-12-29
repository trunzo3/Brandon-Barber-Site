import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { Bookmark, RotateCcw } from 'lucide-react';
import { CapeLink } from '@/components/cape';
import { useFavorites } from '@/hooks/use-local-data';
import { QUESTIONS } from '@/lib/questions';
import type { Answers } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Wordmark({ className }: { className?: string }) {
  return (
    <CapeLink href="/" className={cn('inline-flex min-h-11 flex-col justify-center leading-none', className)} data-testid="link-home">
      <span className="font-serif text-xl tracking-tight">Brandon Moore</span>
      <span className="mt-1 text-[0.8125rem] opacity-80">Style Studio, Sacramento</span>
    </CapeLink>
  );
}

export function ClientHeader() {
  const { data: favorites } = useFavorites();
  const count = favorites?.length ?? 0;
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 md:px-10">
      <Wordmark />
      <nav className="flex items-center gap-4 text-[0.9375rem] md:gap-7" aria-label="Your consultation">
        <Link href="/client" className="link no-underline hover:underline max-sm:hidden" data-testid="link-consultation">Consultation</Link>
        <Link href="/saved" className="link no-underline hover:underline" data-testid="link-saved" aria-label={`Saved looks, ${count}`}>
          <Bookmark size={17} className={count ? 'fill-cape text-cape' : ''} />
          <span className="max-[400px]:hidden">Saved</span>
          <span key={count} className="settle tabular-nums">{count}</span>
        </Link>
        <Link href="/data" className="link no-underline hover:underline" data-testid="link-data">Your data</Link>
      </nav>
    </header>
  );
}

export function BarberHeader({ chair = false }: { chair?: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-5 py-4 md:px-10">
      <Wordmark />
      <nav className="flex items-center gap-4 text-[0.9375rem] md:gap-7" aria-label="Barber">
        <Link href="/barber" className="link no-underline hover:underline" data-testid="link-book">
          {chair ? 'Back to the book' : 'The book'}
        </Link>
        <Link href="/data" className="link no-underline hover:underline max-sm:hidden" data-testid="link-barber-data">Local data</Link>
      </nav>
    </header>
  );
}

export function ErrorNote({ children, onRetry, testId }: { children: ReactNode; onRetry?: () => void; testId: string }) {
  return (
    <div role="alert" className="settle border-l-2 border-destructive bg-destructive/10 px-4 py-3" data-testid={testId}>
      <p>{children}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="link font-medium" data-testid={`${testId}-retry`}>
          <RotateCcw size={16} /> Try again
        </button>
      ) : null}
    </div>
  );
}

/** Two deliberate taps, in place. */
export function ConfirmButton({ label, confirm, onConfirm, className, testId }: {
  label: ReactNode; confirm: string; onConfirm: () => void; className?: string; testId: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={cn('link', className)} data-testid={testId}>{label}</button>
    );
  }
  return (
    <span className="settle inline-flex flex-wrap items-center gap-x-5">
      <button type="button" autoFocus onClick={() => { setAsking(false); onConfirm(); }} className="link font-semibold text-destructive dark:text-[#e58d78]" data-testid={`${testId}-confirm`}>{confirm}</button>
      <button type="button" onClick={() => setAsking(false)} className="link" data-testid={`${testId}-keep`}>Keep</button>
    </span>
  );
}

export function AnswerList({ answers, onEdit }: { answers: Partial<Answers>; onEdit?: (index: number) => void }) {
  return (
    <dl className="border-t border-border">
      {QUESTIONS.map((question, index) => (
        <div key={question.key} className="grid grid-cols-[7.5rem_1fr_auto] items-baseline gap-4 border-b border-border py-3">
          <dt className="text-[0.9375rem] text-muted-foreground">{question.short}</dt>
          <dd data-testid={`text-answer-${question.key}`}>{answers[question.key] ?? 'Not answered'}</dd>
          {onEdit ? (
            <button type="button" onClick={() => onEdit(index)} className="-my-2 min-h-11 px-1 text-[0.9375rem] underline underline-offset-4" aria-label={`Change ${question.short.toLowerCase()}`} data-testid={`button-edit-${question.key}`}>Change</button>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

/** Progress as a tailor's tape. */
export function Tape({ value, label }: { value: number; label: string }) {
  const ticks = 36;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className="flex h-6 items-end justify-between">
      {Array.from({ length: ticks + 1 }, (_, i) => (
        <i
          key={i}
          className={cn('w-px origin-bottom transition-transform duration-500', i % 6 === 0 ? 'h-5' : 'h-2.5', i / ticks <= value ? 'scale-y-100 bg-cape' : 'scale-y-75 bg-brass')}
          style={{ transitionDelay: `${(i % 6) * 40}ms` }}
        />
      ))}
    </div>
  );
}
