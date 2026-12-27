import { appointmentDates, type Slot } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { capitalize, dayLabel } from '../../lib/format.ts';
import { submitMode } from '../../services/index.ts';
import { siteConfig } from '../../site.config.ts';
import { WhatsAppButton } from '../WhatsAppButton.tsx';

export function Visit() {
  const days = appointmentDates(new Date(), siteConfig.appointment.spanDays).slice(0, 6);
  const [day, setDay] = useState(days[0]!);
  const [slot, setSlot] = useState<Slot>('morning');
  const slotLabel = siteConfig.appointment.slots.find((item) => item.id === slot)!.label;

  // Sin backend ni número en LIVE no hay cómo recibir la cita: se oculta el selector.
  const available = submitMode !== 'hidden';

  return (
    <section id="contacto" className="sec">
      <div className="wrap two">
        <div className="visit-copy">
          <h2 className="h2">Veamos tu próximo auto, o el que quieres vender.</h2>
          <p className="lead muted">
            {available
              ? 'Elige un momento y completa tus datos. Un asesor confirma la cita.'
              : 'Muy pronto podrás pedir tu cita desde aquí.'}
          </p>
          <div>
            <WhatsAppButton message="Hola, Nexa Autos. Quiero más información.">
              Escribir por WhatsApp
            </WhatsAppButton>
          </div>
        </div>
        {available && (
          <div className="visit-picker">
            <div className="days" role="group" aria-label="Día">
              {days.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="day"
                  aria-pressed={day === value}
                  onClick={() => setDay(value)}
                >
                  {capitalize(dayLabel(value))}
                </button>
              ))}
            </div>
            <div className="slots" role="group" aria-label="Horario">
              {siteConfig.appointment.slots.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="day"
                  aria-pressed={slot === item.id}
                  onClick={() => setSlot(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <Link to={`/cita?dia=${day}&horario=${slot}`} className="btn primary big-btn">
              Pedir cita el {dayLabel(day)} {slotLabel.toLowerCase()}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
