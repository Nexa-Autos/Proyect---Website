import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsap.ts';
import { reducedMotion } from '../lib/motion.ts';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Número con dígitos que ruedan. `length` mantiene ceros a la izquierda atenuados. */
export function Odometer({ value, length, label }: { value: number; length: number; label: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const text = String(value).padStart(length, '0');
  const lead = text.length - String(value).length;

  useGSAP(
    () => {
      const columns = root.current!.querySelectorAll<HTMLElement>('.odc');
      columns.forEach((column, index) => {
        gsap.to(column, {
          yPercent: -10 * Number(text[index]),
          duration: reducedMotion() ? 0 : 0.7,
          ease: 'power3.out',
          overwrite: true,
        });
      });
    },
    { dependencies: [text], scope: root },
  );

  return (
    <span className="od" role="img" aria-label={label} ref={root}>
      {[...text].map((_, index) => {
        const position = text.length - index;
        return (
          <span key={position} aria-hidden="true" style={{ display: 'contents' }}>
            {index > 0 && position % 3 === 0 && <span className="ods">,</span>}
            <span className="odw" style={{ opacity: index < lead ? 0.28 : 1 }}>
              <span className="odc">
                {DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}
