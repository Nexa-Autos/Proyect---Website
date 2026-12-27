import {
  APPOINTMENT_REASONS,
  appointmentDates,
  type AppointmentInput,
  type AppointmentReason,
  type Slot,
} from '@nexa/shared';
import { Link, useSearchParams } from 'react-router';
import { contactErrors, emptyContact, newConsent } from '../components/form/contact.ts';
import { ConsentField, RadioField, TextField, type Option } from '../components/form/Fields.tsx';
import { SentNote, SubmitButton } from '../components/form/SubmitArea.tsx';
import { useForm } from '../components/form/useForm.ts';
import { useSubmit } from '../components/form/useSubmit.ts';
import { CheckIcon } from '../components/icons.tsx';
import { Pending } from '../components/Pending.tsx';
import { capitalize, carName, dayLabel } from '../lib/format.ts';
import { REASON_PARAM, REPORT_LABELS, REPORT_PARAM, fromParam } from '../lib/params.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data, submitMode } from '../services/index.ts';
import { siteConfig } from '../site.config.ts';

const REASON_LABELS: Record<AppointmentReason, string> = {
  buy: 'Compra',
  brokerage: 'Intermediación',
  quick_sale: 'Venta rápida',
  advice: 'Asesoría',
};
const CHOOSE = 'Elige una opción.';
const load = () => data.getCars();

export function Appointment() {
  usePageTitle('Agenda una cita');
  const [params] = useSearchParams();
  const { data: cars } = useData(load);
  const days = appointmentDates(new Date(), siteConfig.appointment.spanDays);
  const slots = siteConfig.appointment.slots;
  const car = cars?.find((item) => item.code === params.get('auto'));
  const { status, submit } = useSubmit();

  const form = useForm(
    () => ({
      reason: fromParam(REASON_PARAM, params.get('motivo')) ?? '',
      date: days.find((day) => day === params.get('dia')) ?? '',
      slot: slots.find((slot) => slot.id === params.get('horario'))?.id ?? '',
      autoText: '',
      ...emptyContact,
    }),
    (values) => {
      const contact = contactErrors(values);
      return {
        reason: values.reason ? undefined : CHOOSE,
        date: values.date ? undefined : CHOOSE,
        slot: values.slot ? undefined : CHOOSE,
        name: contact.name,
        phone: contact.phone,
        consent: contact.consent,
      };
    },
  );
  const { values } = form;
  const when = () =>
    `${dayLabel(values.date)} ${slots.find((slot) => slot.id === values.slot)?.label.toLowerCase()}`;
  const autoText = car ? `${carName(car)} ${car.year} (${car.code})` : values.autoText.trim();
  const kind = car && fromParam(REPORT_PARAM, params.get('informe'));
  const report = kind ? `Pide el informe: ${REPORT_LABELS[kind]}` : '';

  if (submitMode === 'hidden')
    return (
      <div className="flow">
        <h1>Agenda una cita</h1>
        <p>Estamos preparando este formulario.</p>
      </div>
    );

  if (status === 'sent' || status === 'whatsapp')
    return (
      <div className="flow sent" role="status">
        <CheckIcon />
        <h1>Cita solicitada</h1>
        <p>
          Pediste el {when()}. La cita queda confirmada cuando un asesor te responda.
        </p>
        <SentNote status={status} />
        <div className="actions">
          <Link to="/" className="btn primary">
            Ir al inicio
          </Link>
          <Link to="/autos" className="btn line">
            Ver autos disponibles
          </Link>
        </div>
      </div>
    );

  return (
    <form
      className="flow"
      ref={form.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.validateAll()) return;
        void submit({
          message: () =>
            `Hola, soy ${values.name}. Quiero una cita (${REASON_LABELS[values.reason as AppointmentReason].toLowerCase()}) el ${when()}.${autoText ? ` Auto: ${autoText}.` : ''}${report && ` ${report}.`}`,
          send: (requestId) => {
            const appointment: AppointmentInput = {
              requestId,
              reason: values.reason as AppointmentReason,
              date: values.date,
              slot: values.slot as Slot,
              ...(car ? { carCode: car.code } : autoText && { autoText }),
              // El pedido de informe viaja como texto junto al código del auto.
              ...(report && { autoText: report }),
              contact: { name: values.name, phone: values.phone },
              consent: newConsent(),
            };
            return data.createAppointment(appointment);
          },
        });
      }}
    >
      <h1>Agenda una cita</h1>
      <p>Elige cuándo te acomoda. La cita queda confirmada cuando un asesor te responda.</p>
      <RadioField
        name="reason"
        label="Motivo"
        options={APPOINTMENT_REASONS.map((reason) => [reason, REASON_LABELS[reason]] as Option)}
        value={values.reason}
        onChange={(value) => form.set('reason', value as AppointmentReason)}
        error={form.error('reason')}
      />
      <fieldset data-invalid={form.error('date') ? true : undefined}>
        <legend>Día</legend>
        <div className="opts days-grid">
          {days.map((day) => (
            <label key={day} className="opt">
              <input
                type="radio"
                name="date"
                value={day}
                checked={values.date === day}
                onChange={() => form.set('date', day)}
              />
              {capitalize(dayLabel(day))}
            </label>
          ))}
        </div>
        {form.error('date') && <p className="error">{form.error('date')}</p>}
      </fieldset>
      <RadioField
        name="slot"
        label="Horario"
        options={slots.map((slot) => [slot.id, slot.label] as Option)}
        value={values.slot}
        onChange={(value) => form.set('slot', value as Slot)}
        error={form.error('slot')}
      />
      <div className="actions">
        <Pending what="días y horas de atención" />
        <Pending what="lugar: local o a domicilio" />
      </div>
      {car ? (
        <p>
          Auto: <strong>{autoText}</strong>
          {report && <span className="report-ask">{report}</span>}
        </p>
      ) : (
        <TextField
          name="autoText"
          label="Marca, modelo y año"
          optional
          placeholder="Ej. BMW X3 2022"
          maxLength={120}
          value={values.autoText}
          onChange={(value) => form.set('autoText', value)}
        />
      )}
      <TextField
        name="name"
        label="Nombre y apellido"
        autoComplete="name"
        value={values.name}
        onChange={(value) => form.set('name', value)}
        onBlur={() => form.blur('name')}
        error={form.error('name')}
      />
      <TextField
        name="phone"
        label="Celular"
        type="tel"
        autoComplete="tel"
        placeholder="+51 999 999 999"
        value={values.phone}
        onChange={(value) => form.set('phone', value)}
        onBlur={() => form.blur('phone')}
        error={form.error('phone')}
      />
      <ConsentField
        checked={values.consent}
        onChange={(value) => {
          form.set('consent', value);
          form.blur('consent');
        }}
        error={form.error('consent')}
      />
      <SubmitButton status={status}>Solicitar cita</SubmitButton>
    </form>
  );
}
