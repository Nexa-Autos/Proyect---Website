import { appointmentDates } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { capitalize, dayLabel } from '../../lib/format.ts';
import { submitMode } from '../../services/index.ts';
import { siteConfig } from '../../site.config.ts';
import { WhatsAppButton } from '../WhatsAppButton.tsx';

/** "Lun 31" */
const shortDay = (day: string): string => {
  const [weekday, number] = dayLabel(day).split(' ');
  return `${capitalize(weekday!.slice(0, 3))} ${number}`;
};

export function Visit() {
  const days = appointmentDates(new Date(), siteConfig.appointment.spanDays).slice(0, 6);
  const [day, setDay] = useState(days[0]!);
  // Sin backend ni número en LIVE no hay cómo recibir la cita: se oculta el selector.
  const available = submitMode !== 'hidden';

  return (
    <section id="contacto" className="pv-band pv-soft">
      <div className="pv-wrap pv-visit">
        <div>
          <h2>Míralo de cerca antes de decidir</h2>
          <p>
            {available
              ? 'Elige un día y coordinamos contigo la hora para ver el auto o tasar el tuyo.'
              : 'Muy pronto podrás pedir tu cita desde aquí.'}
          </p>
          <div className="pv-contact">
            <WhatsAppButton message="Hola, Nexa Autos. Quiero más información." className="pv-btn outline">
              Escribir por WhatsApp
            </WhatsAppButton>
          </div>
        </div>
        {available && (
          <div>
            <div className="pv-days" role="group" aria-label="Día de la cita">
              {days.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="pv-day"
                  aria-pressed={day === value}
                  aria-label={capitalize(dayLabel(value))}
                  onClick={() => setDay(value)}
                >
                  {shortDay(value)}
                </button>
              ))}
            </div>
            <Link to={`/cita?dia=${day}`} className="pv-btn navy">
              Pedir cita el {dayLabel(day)}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
