import { references } from '@/lib/references';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Tape } from '@/components/studio-ui';
import { QUESTIONS } from '@/lib/questions';
import { cn } from '@/lib/utils';

const TEXTURES = ['straight', 'wavy', 'curly', 'coily'];
const STRANDS = [9, 18, 34, 26];

function Strands({ index }: { index: number }) {
  const count = STRANDS[index] ?? 18;
  return (
    <svg viewBox="0 0 96 40" className="h-10 w-24 shrink-0" aria-hidden="true" stroke="currentColor" strokeWidth={index === 0 ? 0.7 : 1.1} fill="none">
      {Array.from({ length: count }, (_, i) => {
        const x = 3 + (i * 90) / (count - 1);
        if (index === 3 && x > 34 && x < 62 && i % 4) return null;
        return <path key={i} d={`M${x} 39C${x - 2} 26 ${x + 3} 16 ${x + 2 + (i % 3)} ${3 + (i % 4) * 2}`} />;
      })}
    </svg>
  );
}

interface QuestionStepProps {
  index: number;
  photo: string;
  value: string | undefined;
  finishes: boolean;
  compare: boolean;
  onCompare: (value: boolean) => void;
  onNext: (value: string) => void;
  onBack: () => void;
}

export function QuestionStep({ index, photo, value, finishes, compare, onCompare, onNext, onBack }: QuestionStepProps) {
  const question = QUESTIONS[index];
  const known = question.multiple
    ? (value ?? '').split(', ').filter((item) => question.options.includes(item))
    : question.options.filter((item) => item === value);
  const [picked, setPicked] = useState<string[]>(known);
  const [own, setOwn] = useState(() =>
    question.multiple
      ? (value ?? '').split(', ').filter((item) => item && !question.options.includes(item)).join(', ')
      : value && !known.length ? value : '',
  );
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return () => window.clearTimeout(timer.current);
  }, []);

  const choose = (option: string) => {
    if (leaving) return;
    if (question.multiple) {
      const none = question.options[0];
      setPicked((now) =>
        now.includes(option) ? now.filter((item) => item !== option)
          : option === none ? [none] : [...now.filter((item) => item !== none), option],
      );
      return;
    }
    setPicked([option]);
    setOwn('');
    setLeaving(true);
    timer.current = window.setTimeout(() => onNext(option), finishes ? 120 : 460);
  };

  const spoken = own.trim();
  const answer = question.multiple ? [...picked, spoken].filter(Boolean).join(', ') : spoken || picked[0] || '';
  const tooLong = answer.length > question.limit;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!answer || tooLong || leaving) return;
    onNext(answer);
  };

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-16">
      <aside className="flex items-center gap-4 md:block">
        <img src={photo} alt="Your portrait" className="size-16 bg-secondary object-cover md:aspect-[4/5] md:size-auto md:w-full" />
        <div className="flex-1 md:mt-6">
          <Tape value={(index + 1) / QUESTIONS.length} label="Consultation progress" />
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{index + 1} of {QUESTIONS.length}, {question.short.toLowerCase()}</p>
        </div>
      </aside>

      <form onSubmit={submit} className="settle">
        <h1 ref={heading} tabIndex={-1} className="display max-w-[15ch] text-[clamp(2.5rem,6vw,5rem)] focus:outline-none" data-testid="text-question">{question.ask}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{question.aside}</p>
        {finishes && <p className="mt-3 text-sm text-muted-foreground" data-testid="text-gemini-disclosure">Your choice starts the preview. Google Gemini uses your photo and answers to recommend three cuts and preview the first.</p>}

        {finishes && <label className="my-4 flex items-start gap-3 border-y border-border py-3">
          <input type="checkbox" className="mt-1 size-5 shrink-0 accent-cape" checked={compare} onChange={e=>onCompare(e.target.checked)} disabled={leaving}/>
          <span><strong>Compare Gemini and GPT Image 2</strong><span className="block text-sm text-muted-foreground">Also send my portrait, reference and cut details to OpenAI for side-by-side previews.</span></span>
        </label>}
        {question.key === 'inspiration' ? <div className="grid grid-cols-3 gap-2">
          {references.map((item,i)=><button key={item.name} type="button" disabled={leaving} aria-pressed={picked.includes(item.name)} className="text-left text-sm font-medium aria-pressed:underline" onClick={()=>choose(item.name)} data-testid={`button-option-${i}`}>
            <img className="mb-2 aspect-[4/5] w-full object-cover object-top" src={item.src} alt=""/>{item.name}
          </button>)}
          <button type="button" className="btn btn-line col-span-3 mt-3" onClick={()=>choose(question.options[3])} disabled={leaving}>Choose for me <ArrowRight size={16}/></button>
          <button type="button" className="link col-span-3" onClick={onBack}><ArrowLeft size={18}/> Back</button>
        </div> : <>
        <div role="group" aria-label={question.ask} className={cn('mt-8', question.key === 'texture' ? 'grid grid-cols-2 gap-3 lg:grid-cols-4' : 'border-t border-border', question.multiple && 'sm:grid sm:grid-cols-2 sm:gap-x-8')}>
          {question.options.map((option, i) => {
            const on = picked.includes(option);
            if (question.key === 'texture') {
              return (
                <button key={option} type="button" aria-pressed={on} onClick={() => choose(option)} className="group relative aspect-[4/5] overflow-hidden bg-ink text-left text-ivory" data-testid={`button-option-${i}`}>
                  <img src={`${import.meta.env.BASE_URL}images/texture-${TEXTURES[i]}.jpg`} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className={cn('absolute inset-0 origin-bottom bg-cape/80 transition-transform duration-400', on ? 'scale-y-100' : 'scale-y-0')} />
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink to-transparent px-3 pb-3 pt-12 font-medium leading-tight">{option}</span>
                  {on ? <Check className="settle absolute right-3 top-3" size={22} /> : null}
                </button>
              );
            }
            return (
              <button key={option} type="button" aria-pressed={on} onClick={() => choose(option)} className="group relative isolate flex min-h-16 w-full items-center gap-5 overflow-hidden border-b border-border py-3 text-left text-lg" data-testid={`button-option-${i}`}>
                <span className={cn('absolute inset-0 -z-10 origin-left bg-cape transition-transform duration-400 ease-[cubic-bezier(.7,0,.2,1)]', on ? 'scale-x-100' : 'scale-x-0')} />
                <span className={cn('flex-1 transition-[transform,color] duration-300', on ? 'translate-x-4 text-ivory' : 'group-hover:translate-x-2')}>{option}</span>
                {question.key === 'density' ? <span className={cn('mr-3 transition-colors duration-300', on ? 'text-ivory' : 'text-ink')}><Strands index={i} /></span> : null}
                {question.multiple || on ? <Check size={20} className={cn('mr-4 transition-[transform,opacity] duration-200', on ? 'text-ivory' : 'scale-50 opacity-0')} /> : null}
              </button>
            );
          })}
        </div>

        <label htmlFor="own-words" className="mt-8 block font-medium">{question.multiple ? 'Anything else on the shelf?' : 'Or tell me in your own words'}</label>
        <input
          id="own-words" className="field max-w-xl" value={own} maxLength={question.multiple ? 100 : question.limit} autoComplete="off"
          onChange={(event) => { setOwn(event.target.value); if (!question.multiple) setPicked([]); }}
          data-testid="input-own-words"
        />
        {tooLong ? <p role="alert" className="mt-2 text-destructive">That is a little long. Please trim it to {question.limit} characters in all.</p> : null}

        <div className="mt-8 flex items-center justify-between gap-4">
          <button type="button" className="link" onClick={onBack} data-testid="button-back"><ArrowLeft size={18} /> Back</button>
          <button type="submit" className="btn btn-cape" disabled={!answer || tooLong || leaving} data-testid="button-next">{finishes ? 'See my cut' : 'Continue'} <ArrowRight size={18} /></button>
        </div>
        </>}
      </form>
    </div>
  );
}
