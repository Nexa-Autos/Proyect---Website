import type { InquiryInput, InquiryKind } from '@nexa/shared';
import { z } from 'zod';
import { data, submitMode } from '../services/index.ts';
import { contactErrors, emptyContact, newConsent } from './form/contact.ts';
import { ConsentField, TextField } from './form/Fields.tsx';
import { SentNote, SubmitButton } from './form/SubmitArea.tsx';
import { check, useForm } from './form/useForm.ts';
import { useSubmit } from './form/useSubmit.ts';

const emailSchema = z.email('Revisa tu correo.').max(254, 'Revisa tu correo.');

interface Props {
  kind: InquiryKind;
  carCode?: string;
  button: string;
  /** Mensaje preparado si el envío va por WhatsApp. */
  message: string;
}

export function InquiryForm({ kind, carCode, button, message }: Props) {
  const form = useForm({ ...emptyContact, email: '' }, (values) => {
    const contact = contactErrors(values);
    return {
      name: contact.name,
      phone: contact.phone,
      email: values.email ? check(emailSchema, values.email) : undefined,
      consent: contact.consent,
    };
  });
  const { status, submit } = useSubmit();
  const { values } = form;

  if (submitMode === 'hidden') return null;

  if (status === 'sent' || status === 'whatsapp')
    return (
      <div className="stack" role="status">
        <strong>{status === 'sent' ? 'Recibimos tus datos' : 'Falta un paso'}</strong>
        <SentNote status={status} />
      </div>
    );

  return (
    <form
      className="inquiry"
      ref={form.formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.validateAll()) return;
        void submit({
          message: () => `Hola, soy ${values.name}. ${message}`,
          send: (requestId) => {
            const inquiry: InquiryInput = {
              requestId,
              kind,
              ...(carCode && { carCode }),
              contact: {
                name: values.name,
                phone: values.phone,
                ...(values.email && { email: values.email }),
              },
              consent: newConsent(),
            };
            return data.createInquiry(inquiry);
          },
        });
      }}
    >
      <TextField
        name="name"
        label="Nombre"
        autoComplete="name"
        value={values.name}
        onChange={(value) => form.set('name', value)}
        onBlur={() => form.blur('name')}
        error={form.error('name')}
      />
      <TextField
        name="phone"
        label="Celular / WhatsApp"
        type="tel"
        autoComplete="tel"
        value={values.phone}
        onChange={(value) => form.set('phone', value)}
        onBlur={() => form.blur('phone')}
        error={form.error('phone')}
      />
      <TextField
        name="email"
        label="Correo"
        optional
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(value) => form.set('email', value)}
        onBlur={() => form.blur('email')}
        error={form.error('email')}
      />
      <ConsentField
        checked={values.consent}
        onChange={(value) => {
          form.set('consent', value);
          form.blur('consent');
        }}
        error={form.error('consent')}
      />
      <SubmitButton status={status}>{button}</SubmitButton>
    </form>
  );
}
