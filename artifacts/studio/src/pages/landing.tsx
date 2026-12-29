import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { CapeLink, clothImage } from '@/components/cape';
import { CompareSlider } from '@/components/compare-slider';
import { Wordmark } from '@/components/studio-ui';
import { samplePath } from '@/lib/samples';
import { cn } from '@/lib/utils';

const image = (name: string) => `${import.meta.env.BASE_URL}images/${name}.jpg`;

const FITTINGS = [
  { name: 'Curly taper', beard: 'Short boxed beard', line: 'The curl stays. The width at the sides goes.' },
  { name: 'Textured crop', beard: 'Even stubble', line: 'Movement cut in, so the towel does the styling.' },
  { name: 'Waves with a fade', beard: 'Shaped goatee', line: 'Depth on top, a clean line all the way round.' },
];

const ORDER = [
  ['You show me', 'One photo, in good light, with your hair as it really falls.'],
  ['I ask', 'Six short questions about your hair, your mornings and your patience.'],
  ['You try it on', 'Three cuts, each with a beard to match, drawn on your own face. Ask for changes in plain words.'],
  ['You sit down', 'The look you chose is already in the book when you reach the chair.'],
];

function Entrance({ href, who, action, testId }: { href: string; who: string; action: string; testId: string }) {
  return (
    <CapeLink href={href} className="group relative isolate flex min-h-24 items-center justify-between gap-4 overflow-hidden px-5 py-5 md:min-h-32 md:px-10" data-testid={testId}>
      <span aria-hidden="true" className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-ivory transition-transform duration-500 ease-[cubic-bezier(.7,0,.2,1)] group-hover:scale-y-100 group-focus-visible:scale-y-100" />
      <span className="transition-colors duration-300 group-hover:text-cape group-focus-visible:text-cape">
        <span className="display block text-3xl md:text-5xl">{who}</span>
        <span className="mt-1.5 block">{action}</span>
      </span>
      <ArrowRight className="shrink-0 text-[#d5b981] transition-[transform,color] duration-300 group-hover:translate-x-2 group-hover:text-cape group-focus-visible:text-cape" />
    </CapeLink>
  );
}

export default function Landing() {
  const [fitting, setFitting] = useState(0);
  const current = FITTINGS[fitting];
  return (
    <div className="bg-ink text-ivory">
      <section className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-ink">
        <div className="absolute inset-x-0 top-0 h-[74dvh] overflow-hidden md:left-auto md:h-full md:w-[66%]">
          <img src={image('hero-cape')} alt="A man seated in a deep charcoal barber cape, looking past the camera" className="hero-settle size-full object-cover object-[50%_22%]" fetchPriority="high" />
          <div className="absolute inset-0 hidden bg-linear-to-r from-ink to-transparent to-35% md:block" />
          <div className="absolute inset-x-0 bottom-0 h-[38%] bg-linear-to-t from-ink via-ink/70 to-transparent md:h-[30%]" />
        </div>
        <div className="absolute inset-x-0 bottom-0 top-[74dvh] bg-ink md:hidden" />
        <div className="relative bg-linear-to-b from-ink/80 to-transparent px-5 pb-8 pt-4 md:px-10"><Wordmark /></div>
        <div className="relative mt-auto px-5 pb-7 md:my-auto md:px-10 md:pb-10">
          <h1 className="display text-[clamp(3.6rem,9.6vw,10.5rem)] leading-[0.88]">Try it on<br /><em className="text-[#d5b981]">before</em> it's cut.</h1>
          <p className="mt-5 max-w-[27rem] text-lg md:mt-8 md:text-xl">A personal fitting for your hair and beard, before you sit in the chair.</p>
        </div>
        <nav aria-label="Demo entrances" className="relative grid divide-y divide-brass/50 border-t border-brass/50 bg-ink-soft md:grid-cols-[1.4fr_1fr] md:divide-x md:divide-y-0">
          <Entrance href="/client" who="Client" action="Start my fitting" testId="link-client" />
          <Entrance href="/barber" who="Barber" action="Open today's book" testId="link-barber" />
        </nav>
      </section>

      <section className="cape-cloth px-5 py-20 md:px-10 md:py-32" style={clothImage}>
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[6fr_5fr] md:items-center md:gap-20">
          <CompareSlider before={samplePath(fitting + 1, 'before')} after={samplePath(fitting + 1, 'after')} name={current.name} className="aspect-[4/5] w-full" testId="slider-landing" />
          <div>
            <h2 className="display text-[clamp(2.75rem,6vw,5.5rem)]">Same man. Better frame.</h2>
            <p className="mt-6 max-w-[28rem] text-lg">Drag across the portrait. The cut and the beard are considered together, because nobody sees them apart.</p>
            <div className="mt-9 border-t border-ivory/40" role="group" aria-label="Sample fittings">
              {FITTINGS.map((item, i) => (
                <button key={item.name} type="button" aria-pressed={i === fitting} onClick={() => setFitting(i)} className="group block w-full border-b border-ivory/40 py-4 text-left" data-testid={`button-fitting-${i}`}>
                  <span className={cn('display block text-3xl transition-transform duration-300 md:text-4xl', i === fitting ? 'translate-x-3 italic' : 'group-hover:translate-x-1.5')}>{item.name}</span>
                  {i === fitting ? <span className="settle mt-2 block pl-3">{item.beard}. {item.line}</span> : null}
                </button>
              ))}
            </div>
            <p className="mt-5 text-[0.9375rem]">Sample portraits, made for this demonstration.</p>
          </div>
        </div>
      </section>

      <section className="bg-ivory text-ink">
        <div className="md:grid md:grid-cols-[5fr_7fr]">
          <img src={image('collar')} alt="A barber's hands fastening a charcoal cape at the nape of a client's neck" className="aspect-square size-full bg-ivory-deep object-cover md:sticky md:top-0 md:h-[100dvh] md:self-start" loading="lazy" />
          <div className="px-5 py-16 md:px-16 md:py-32 lg:px-24">
            <h2 className="display max-w-[11ch] text-[clamp(2.75rem,7vw,7rem)]">A tailor would never start with the scissors.</h2>
            <ol className="mt-14 md:mt-24">
              {ORDER.map(([title, text]) => (
                <li key={title} className="grid gap-2 border-t border-ink/25 py-7 md:grid-cols-[1fr_1.4fr] md:gap-10 md:py-10">
                  <h3 className="font-serif text-3xl leading-tight text-cape">{title}</h3>
                  <p className="text-lg">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-ink">
        <img src={image('tools')} alt="Brass shears, a black comb and a measuring tape laid on a folded charcoal cape" className="aspect-square w-full bg-ink-soft object-cover md:aspect-auto md:h-[88dvh]" loading="lazy" />
        <div className="relative px-5 py-14 md:absolute md:bottom-0 md:right-0 md:w-[46rem] md:bg-ink md:p-14">
          <h2 className="display text-[clamp(2.5rem,5vw,4.75rem)]">On the other side of the chair</h2>
          <p className="mt-5 max-w-[36rem] text-lg">Brandon opens the book and sees who is coming in, how their hair behaves, what they chose and what they asked to change. If someone arrives without a plan, the fitting can happen right there.</p>
          <CapeLink href="/barber" className="btn btn-ivory mt-8" data-testid="link-barber-section">Look inside the book</CapeLink>
        </div>
      </section>

      <footer className="relative overflow-hidden bg-cape">
        <div className="grid md:grid-cols-2">
          <div className="flex flex-col justify-between gap-16 px-5 py-16 md:p-10 md:py-24">
            <div>
              <h2 className="display text-[clamp(3.25rem,8vw,8rem)]">The chair is ready.</h2>
              <CapeLink href="/client" className="btn btn-ivory mt-8" data-testid="link-client-footer">Start my fitting <ArrowRight size={18} /></CapeLink>
            </div>
            <div className="max-w-[34rem] border-t border-ivory/40 pt-5">
              <p>Your photos, answers and saved looks stay in this browser. Google Gemini uses your photo and answers to create your first preview when you finish the questions.</p>
              <Link href="/data" className="link mt-1" data-testid="link-data-footer">See or delete your data</Link>
              <p className="mt-6 text-[0.9375rem]">Brandon Moore | Style Studio. A demonstration, with no registration and simulated appointments.</p>
            </div>
          </div>
          <img src={image('chair')} alt="An empty charcoal leather barber chair with a charcoal cape over its arm" className="aspect-square size-full bg-cape-deep object-cover" loading="lazy" />
        </div>
      </footer>
    </div>
  );
}
