import { shortAutoSchema, type SellRequestInput } from '@nexa/shared';
import { Link } from 'react-router';
import { copy } from '../../content.copy.ts';
import { km as formatKm } from '../../lib/format.ts';
import { sellPath } from '../../lib/params.ts';
import { data, submitMode } from '../../services/index.ts';
import { contactErrors, emptyContact, newConsent } from '../form/contact.ts';
import { ConsentField, TextField } from '../form/Fields.tsx';
import { SentNote, SubmitButton } from '../form/SubmitArea.tsx';
import { check, useForm } from '../form/useForm.ts';
import { useSubmit } from '../form/useSubmit.ts';
import { CheckIcon } from '../icons.tsx';
import type { SellChoice } from './Showroom.tsx';

const initial = { ...emptyContact, brandModel: '', year: '' };

/** Tasación corta: crea una solicitud con origin "short". */
export function ShortForm({ choice }: { choice: SellChoice }) {
  const form = useForm(initial, (values) => {
    const contact = contactErrors(values);
    return {
      name: contact.name,
      phone: contact.phone,
      brandModel: check(shortAutoSchema.shape.brandModel, values.brandModel),
      year: check(shortAutoSchema.shape.year, Number(values.year)),
      consent: contact.consent,
    };
  });
  const { status, submit, reset } = useSubmit();
  const { values } = form;
  const serviceName = (choice.service === 'brokerage' ? copy.brokerage : copy.quickSale).name;
  const summary = `${serviceName} para un auto con ${formatKm(choice.km)}.`;
  const fullForm = sellPath(choice.service, choice.km, choice.term);

  if (submitMode === 'hidden')
    return (
      <div className="form">
        <h3 className="form-title">Pide tu tasación</h3>
        <p className="muted">Estamos preparando este formulario.</p>
      </div>
    );

  if (status === 'sent' || status === 'whatsapp')
    return (
      <div className="form form-done" role="status">
        <CheckIcon />
        <h3 className="form-title">
          {status === 'sent' ? 'Solicitud enviada' : 'Falta un paso'}
        </h3>
        <p>
          Gracias, {values.name}. Te escribiremos al {values.phone}.
        </p>
        <SentNote status={status} />
        <button
          type="button"
          className="btn line"
          onClick={() => {
            form.reset(initial);
            reset();
          }}
        >
          Enviar otra
        </button>
      </div>
    );

  return (
    <form
      className="form"
      ref={form.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.validateAll()) return;
        void submit({
          message: () =>
            `Hola, soy ${values.name}. Quiero tasar mi ${values.brandModel} ${values.year}. ${summary}`,
          send: (requestId) => {
            const request: SellRequestInput = {
              requestId,
              origin: 'short',
              service: choice.service,
              term: choice.term,
              auto: { brandModel: values.brandModel, year: Number(values.year), km: choice.km },
              contact: { name: values.name, phone: values.phone },
              consent: newConsent(),
            };
            return data.createSellRequest(request);
          },
        });
      }}
    >
      <h3 className="form-title">Pide tu tasación</h3>
      <p className="muted small">{summary}</p>
      <div className="gf">
        <TextField
          name="name"
          label="Nombre"
          autoComplete="name"
          placeholder="Tu nombre"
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
          placeholder="987 654 321"
          value={values.phone}
          onChange={(value) => form.set('phone', value)}
          onBlur={() => form.blur('phone')}
          error={form.error('phone')}
        />
        <TextField
          name="brandModel"
          label="Marca y modelo"
          placeholder="Ej. Volvo XC60"
          value={values.brandModel}
          onChange={(value) => form.set('brandModel', value)}
          onBlur={() => form.blur('brandModel')}
          error={form.error('brandModel')}
        />
        <TextField
          name="year"
          label="Año"
          inputMode="numeric"
          maxLength={4}
          placeholder="Ej. 2021"
          value={values.year}
          onChange={(value) => form.set('year', value.replace(/\D/g, ''))}
          onBlur={() => form.blur('year')}
          error={form.error('year')}
        />
      </div>
      <ConsentField
        checked={values.consent}
        onChange={(value) => {
          form.set('consent', value);
          form.blur('consent');
        }}
        error={form.error('consent')}
      />
      <SubmitButton status={status}>Enviar solicitud</SubmitButton>
      <Link to={fullForm} className="form-link">
        Completar la solicitud con fotos
      </Link>
    </form>
  );
}
