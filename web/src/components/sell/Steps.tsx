import { useRef } from 'react';
import { gsap, useGSAP } from '../../lib/gsap.ts';
import { reducedMotion } from '../../lib/motion.ts';

export const STEP_NAMES = ['Tu auto', 'Estado y fotos', 'Tus datos'];

export function Steps({ step }: { step: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      root.current!.querySelectorAll('i').forEach((bar, index) => {
        gsap.to(bar, { scaleX: index < step ? 1 : 0, duration: reducedMotion() ? 0 : 0.5 });
      });
    },
    { dependencies: [step], scope: root },
  );
  return (
    <div>
      <p className="eyebrow" role="status">
        Paso {step} de 3, {STEP_NAMES[step - 1]}
      </p>
      <div className="steps" ref={root} aria-hidden="true">
        {STEP_NAMES.map((name) => (
          <span key={name}>
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}
