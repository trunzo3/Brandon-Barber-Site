import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Link, useLocation } from 'wouter';

type Phase = 'idle' | 'down' | 'up';
const CapeContext = createContext<(to: string) => void>(() => undefined);
export const useCape = () => useContext(CapeContext);

export const clothImage = { backgroundImage: `url(${import.meta.env.BASE_URL}images/cape-cloth.jpg)` };

/** The studio's signature: the charcoal cape is drawn over the screen between rooms. */
export function CapeProvider({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const [phase, setPhase] = useState<Phase>('idle');
  const timers = useRef<number[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const drape = useCallback(
    (to: string) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        navigate(to);
        return;
      }
      timers.current.forEach(window.clearTimeout);
      setPhase('down');
      timers.current = [
        window.setTimeout(() => navigate(to), 540),
        window.setTimeout(() => setPhase('up'), 640),
        window.setTimeout(() => setPhase('idle'), 1300),
      ];
    },
    [navigate],
  );

  return (
    <CapeContext.Provider value={drape}>
      {children}
      <div aria-hidden="true" className="cape-panel cape-cloth" data-phase={phase} style={clothImage} />
    </CapeContext.Provider>
  );
}

interface CapeLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
  'data-testid': string;
}

export function CapeLink({ href, children, ...rest }: CapeLinkProps) {
  const drape = useCape();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    drape(href);
  };
  return (
    <Link href={href} onClick={onClick} {...rest}>
      {children}
    </Link>
  );
}
