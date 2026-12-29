import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { cn } from '@/lib/utils';

interface CompareSliderProps {
  before: string;
  after: string;
  name: string;
  afterLabel?: string;
  className?: string;
  testId: string;
  previewFirst?: boolean;
}

export function CompareSlider({ before, after, name, afterLabel = 'Preview', className, testId, previewFirst }: CompareSliderProps) {
  const rest = previewFirst ? 6 : 50;
  const [position, setPosition] = useState(rest);
  const frame = useRef<HTMLDivElement>(null);
  const animation = useRef(0);
  const dragging = useRef(false);

  // A new preview is drawn across the portrait once, keeping the handle within reach.
  useEffect(() => {
    if (previewFirst || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPosition(rest);
      return;
    }
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 1100);
      setPosition(100 - (100 - rest) * (1 - Math.pow(1 - t, 4)));
      if (t < 1) animation.current = requestAnimationFrame(tick);
    };
    animation.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation.current);
  }, [before, after, rest, previewFirst]);

  const place = (event: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (box) setPosition(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
  };
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    cancelAnimationFrame(animation.current);
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    place(event);
  };
  const stop = () => {
    dragging.current = false;
  };
  const onKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 20 : 5;
    const next: Record<string, number> = {
      ArrowLeft: position - step, ArrowDown: position - step,
      ArrowRight: position + step, ArrowUp: position + step, Home: 0, End: 100,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    cancelAnimationFrame(animation.current);
    setPosition(Math.min(100, Math.max(0, next[event.key])));
  };

  return (
    <div
      ref={frame}
      className={cn('group relative touch-pan-y select-none overflow-hidden bg-ink-soft cursor-ew-resize', className)}
      onPointerDown={onDown}
      onPointerMove={(event) => dragging.current && place(event)}
      onPointerUp={stop}
      onPointerCancel={stop}
      data-testid={testId}
    >
      <img src={after} alt={`${name}, ${afterLabel.toLowerCase()}`} draggable={false} className="absolute inset-0 size-full object-cover" />
      <img
        src={before}
        alt={`${name}, original photo`}
        draggable={false}
        className="absolute inset-0 size-full object-cover"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      />
      <span className={cn('absolute bottom-3 left-3 bg-ink/85 px-3 py-1 text-sm text-ivory transition-opacity', position < 22 && 'opacity-0')}>Now</span>
      <span className={cn('absolute bottom-3 right-3 bg-cape px-3 py-1 text-sm text-ivory transition-opacity', position > 74 && 'opacity-0')}>{afterLabel}</span>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Compare ${name} before and after`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${Math.round(position)}% original photo`}
        onKeyDown={onKey}
        className="absolute inset-y-0 -ml-6 flex w-12 items-center justify-center focus-visible:outline-none"
        style={{ left: `${position}%` }}
        data-testid={`${testId}-handle`}
      >
        <span className="absolute inset-y-0 w-px bg-ivory" />
        <span className="relative flex h-14 w-7 items-center justify-center gap-1 bg-ivory shadow-lg transition-transform duration-200 group-hover:scale-110 group-active:scale-95 in-focus-visible:ring-2 in-focus-visible:ring-brass">
          <i className="h-5 w-px bg-ink" /><i className="h-5 w-px bg-ink" />
        </span>
      </div>
    </div>
  );
}
