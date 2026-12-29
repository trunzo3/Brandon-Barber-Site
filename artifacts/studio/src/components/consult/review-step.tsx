import { useEffect, useState } from 'react';
import { AnswerList, ErrorNote } from '@/components/studio-ui';
import type { Answers } from '@/lib/types';

export function Preparing({began}:{began:number}) {
  const [seconds, setSeconds] = useState(()=>Math.floor((Date.now()-began)/1000));
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - began) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [began]);
  return <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/20" data-testid="preparing">
    <div className="flex flex-wrap items-center justify-center gap-x-2 rounded-sm border border-white/40 bg-black/85 px-3 py-3 text-center text-[clamp(16px,4.8vw,24px)] font-semibold leading-tight text-white shadow-xl">
      Preparing <span className="tabular-nums text-[#f5d598]" aria-hidden="true">{seconds}s</span>
    </div>
  </div>;
}

interface ReviewStepProps {
  photo: string;
  answers: Partial<Answers>;
  pending: number;
  error: string;
  onSend: () => void;
  onEdit: (index: number) => void;
  onPhoto: () => void;
}

export function ReviewStep({ photo, answers, pending, error, onSend, onEdit, onPhoto }: ReviewStepProps) {
  if (pending) {
    return (
      <div role="status" className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-end md:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden bg-cape">
          <img src={photo} alt="" className="size-full object-cover" />
          <div aria-hidden="true" className="passing-light absolute inset-0 border-l-2 border-brass bg-linear-to-r from-cape/70 to-transparent to-40%" />
          <Preparing began={pending} />
        </div>
        <div className="pb-4">
          <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]">Preparing your preview.</h1>
          <p className="mt-5 text-lg text-muted-foreground">Choosing three cuts for you. The first will appear automatically.</p>
          <div aria-hidden="true" className="mt-10 space-y-4">
            {['w-4/5', 'w-3/5', 'w-2/3'].map((width) => <div key={width} className={`breathe h-9 bg-secondary ${width}`} />)}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="settle grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
      <div>
        <img src={photo} alt="Your portrait" className="aspect-[4/3] w-full bg-secondary object-cover object-[50%_25%] md:aspect-[4/5]" />
        <button type="button" onClick={onPhoto} className="link mt-1" data-testid="button-change-photo">Change photo</button>
      </div>
      <div>
        <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]">Your consultation</h1>
        <div className="mt-7"><AnswerList answers={answers} onEdit={onEdit} /></div>
        {error ? <div className="mt-6"><ErrorNote testId="status-recommend-error" onRetry={onSend}>{error}</ErrorNote></div> : null}
        <p className="mt-6 max-w-[36rem] text-[0.9375rem] text-muted-foreground" data-testid="text-gemini-disclosure">
          Continuing sends this photo and these answers to Google Gemini, which suggests three cuts and previews the first. A copy of everything stays in this browser until you delete it.
        </p>
        <button type="button" className="btn btn-cape mt-5 w-full sm:w-auto" onClick={onSend} data-testid="button-recommend">See my cut</button>
      </div>
    </div>
  );
}
