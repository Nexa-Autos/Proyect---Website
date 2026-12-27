import type { Service } from '@nexa/shared';
import { useRef } from 'react';
import { copy } from '../../content.copy.ts';
import { gsap, useGSAP } from '../../lib/gsap.ts';
import { reducedMotion } from '../../lib/motion.ts';
import { ShortForm } from './ShortForm.tsx';
import type { SellChoice } from './Showroom.tsx';

export function SellWays({
  choice,
  onService,
}: {
  choice: SellChoice;
  onService: (service: Service) => void;
}) {
  const track = useRef<HTMLOListElement>(null);
  const steps = choice.service === 'brokerage' ? copy.brokerage.steps : copy.quickSale.steps;

  // Los pasos avanzan uno tras otro al cambiar de servicio y al llegar a la sección.
  useGSAP(
    () => {
      const list = track.current!;
      if (reducedMotion()) return;
      const items = list.querySelectorAll('li');
      const tween = gsap.from(items, {
        autoAlpha: 0.2,
        y: 8,
        stagger: 0.22,
        duration: 0.45,
        paused: true,
      });
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          tween.play();
          observer.disconnect();
        },
        { threshold: 0.3 },
      );
      observer.observe(list);
      return () => observer.disconnect();
    },
    { dependencies: [choice.service], scope: track, revertOnUpdate: true },
  );

  return (
    <section id="vender" className="sec paint">
      <div className="wrap two">
        <div>
          <h2 className="h2">Dos maneras de vender tu auto</h2>
          <div className="tabs" role="group" aria-label="Servicio">
            {(['brokerage', 'quick_sale'] as const).map((service) => (
              <button
                key={service}
                type="button"
                className="chip"
                aria-pressed={choice.service === service}
                onClick={() => onService(service)}
              >
                {(service === 'brokerage' ? copy.brokerage : copy.quickSale).name}
              </button>
            ))}
          </div>
          <ol className="track" ref={track}>
            {steps.map(([title, text]) => (
              <li key={`${choice.service}-${title}`}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
        <ShortForm choice={choice} />
      </div>
    </section>
  );
}
