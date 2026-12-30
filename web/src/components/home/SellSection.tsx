import type { Service } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { copy } from '../../content.copy.ts';
import { sellPath } from '../../lib/params.ts';

const SERVICES: [Service, typeof copy.brokerage][] = [
  ['brokerage', copy.brokerage],
  ['quick_sale', copy.quickSale],
];

export function SellSection() {
  const [service, setService] = useState<Service>('brokerage');
  const steps = service === 'brokerage' ? copy.brokerage.steps : copy.quickSale.steps;

  return (
    <section id="vender" className="pv-band pv-dark">
      <div className="pv-wrap pv-sell">
        <div className="pv-intro">
          <h2>¿Quieres vender tu auto?</h2>
          <p>Elige cómo prefieres hacerlo. En los dos casos empezamos tasándolo.</p>
          {SERVICES.map(([value, info]) => (
            <button
              key={value}
              type="button"
              className="pv-way"
              aria-pressed={service === value}
              onClick={() => setService(value)}
            >
              <strong>{info.name}</strong>
              <span>{info.summary}</span>
            </button>
          ))}
          <div>
            <Link to={sellPath(service)} className="pv-btn white">
              Tasar mi auto
            </Link>
          </div>
        </div>
        <ol className="pv-steps" aria-live="polite">
          {steps.map(([title, text]) => (
            <li key={`${service}-${title}`}>
              <b>{title}</b>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
