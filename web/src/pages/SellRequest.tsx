import {
  CONDITIONS,
  MAX_PHOTOS,
  MIN_YEAR,
  SELL_FUELS,
  maxYear,
  type Service,
} from '@nexa/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  CheckField,
  ConsentField,
  RadioField,
  SelectField,
  TextField,
  type Option,
} from '../components/form/Fields.tsx';
import { SentNote, SubmitButton } from '../components/form/SubmitArea.tsx';
import { useSubmit } from '../components/form/useSubmit.ts';
import { CheckIcon, CloseIcon } from '../components/icons.tsx';
import {
  BRANDS,
  OTHER_BRAND,
  PRIVATE_FIELDS,
  brandOf,
  changeService,
  emptySell,
  pickPhotos,
  stepErrors,
  toRequest,
  type SellValues,
} from '../components/sell/model.ts';
import { Steps } from '../components/sell/Steps.tsx';
import { WhatsAppButton } from '../components/WhatsAppButton.tsx';
import { copy } from '../content.copy.ts';
import { storageKey } from '../env.ts';
import { FUEL_LABELS, km as formatKm } from '../lib/format.ts';
import { SERVICE_PARAM, TERM_PARAM, fromParam } from '../lib/params.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data, submitMode } from '../services/index.ts';

const DRAFT = storageKey('solicitud');

const SERVICE_OPTIONS: Option[] = [
  ['brokerage', 'Intermediación'],
  ['quick_sale', 'Venta rápida'],
];
const CONDITION_LABELS = {
  excellent: 'Excelente',
  very_good: 'Muy bueno',
  good: 'Bueno',
  needs_work: 'Necesita trabajos',
};
const YES_NO: Option[] = [
  ['yes', 'Sí'],
  ['no', 'No'],
];
const NO_YES: Option[] = [
  ['no', 'No'],
  ['yes', 'Sí'],
];

/** Borrador de la pestaña: sin fotos ni datos del paso 3. */
function readDraft(params: URLSearchParams): { values: SellValues; step: number } {
  let values = { ...emptySell };
  let step = 1;
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as {
      values?: Partial<SellValues>;
      step?: number;
    } | null;
    if (saved?.values) values = { ...values, ...saved.values };
    if (saved?.step) step = saved.step;
  } catch {
    // Sin almacenamiento o borrador dañado: se empieza de cero.
  }
  const service = fromParam(SERVICE_PARAM, params.get('servicio'));
  if (service && service !== values.service) {
    values = changeService(values, service);
    step = 1;
  }
  const km = params.get('km');
  if (km && /^\d+$/.test(km)) values.km = km;
  const term = fromParam(TERM_PARAM, params.get('plazo'));
  if (term && values.service === 'quick_sale') values.term = term;
  return { values, step };
}

function writeDraft(values: SellValues, step: number) {
  const safe: Partial<SellValues> = { ...values };
  for (const field of PRIVATE_FIELDS) delete safe[field];
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify({ values: safe, step }));
  } catch {
    // El formulario funciona igual sin borrador.
  }
}

function Photos({ photos, onChange }: { photos: File[]; onChange: (photos: File[]) => void }) {
  const [rejected, setRejected] = useState(false);
  return (
    <div className="field">
      <label htmlFor="photos">
        Fotos <span className="optional">(opcional, puedes enviarlas después)</span>
      </label>
      <input
        id="photos"
        name="photos"
        type="file"
        accept="image/jpeg,image/png"
        multiple
        className="file"
        onChange={(event) => {
          const result = pickPhotos(photos, [...(event.target.files ?? [])]);
          setRejected(result.rejected);
          onChange(result.photos);
          event.target.value = '';
        }}
      />
      <p className="note">Hasta {MAX_PHOTOS} fotos JPG o PNG de 10 MB cada una.</p>
      {rejected && (
        <p className="error" role="alert">
          No agregamos algunas fotos: revisa el formato, el peso o la cantidad.
        </p>
      )}
      {photos.length > 0 && (
        <ul className="files">
          {photos.map((photo, index) => (
            <li key={`${photo.name}-${index}`}>
              <span>{photo.name}</span>
              <button
                type="button"
                aria-label={`Quitar ${photo.name}`}
                onClick={() => onChange(photos.filter((_, other) => other !== index))}
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SellRequest() {
  usePageTitle('Tu solicitud de venta');
  const [params] = useSearchParams();
  const [initial] = useState(() => readDraft(params));
  const [values, setValues] = useState(initial.values);
  const [step, setStep] = useState(initial.step);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<keyof SellValues, boolean>>>({});
  const { status, submit } = useSubmit();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const uploaded = useRef(new Map<File, string>());
  const done = status === 'sent' || status === 'whatsapp';

  useEffect(() => {
    if (done) sessionStorage.removeItem(DRAFT);
    else writeDraft(values, step);
  }, [values, step, done]);

  // Al cambiar de paso o terminar, el foco va al título.
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current === step && !done) return;
    previous.current = step;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, done]);

  const errors = stepErrors(step, values);
  const error = (name: keyof SellValues) => (touched[name] ? errors[name] : undefined);
  const blur = (name: keyof SellValues) => setTouched((now) => ({ ...now, [name]: true }));
  const set = <K extends keyof SellValues>(name: K, value: SellValues[K]) =>
    setValues((now) => ({ ...now, [name]: value }));

  /** Marca los errores del paso y lleva el foco al primero. */
  const validate = () => {
    const names = (Object.keys(errors) as (keyof SellValues)[]).filter((name) => errors[name]);
    if (names.length === 0) return true;
    setTouched((now) => ({ ...now, ...Object.fromEntries(names.map((name) => [name, true])) }));
    form.current?.querySelector<HTMLElement>(`[name="${names[0]}"]`)?.focus();
    return false;
  };

  const text = (
    name: 'model' | 'version' | 'city' | 'plate' | 'otherBrand' | 'name' | 'phone' | 'email',
    label: string,
    extra: Record<string, unknown> = {},
  ) => (
    <TextField
      name={name}
      label={label}
      value={values[name]}
      onChange={(value) => set(name, value)}
      onBlur={() => blur(name)}
      error={error(name)}
      {...extra}
    />
  );
  const digits = (
    name: 'km' | 'expectedPrice' | 'minPrice',
    label: string,
    extra: Record<string, unknown> = {},
  ) => (
    <TextField
      name={name}
      label={label}
      inputMode="numeric"
      maxLength={8}
      value={values[name]}
      onChange={(value) => set(name, value.replace(/\D/g, ''))}
      onBlur={() => blur(name)}
      error={error(name)}
      {...extra}
    />
  );
  const radio = (
    name: 'transmission' | 'condition' | 'owner' | 'accidents' | 'debts' | 'maintenance' | 'term' | 'channel',
    label: string,
    options: readonly Option[],
    optional = false,
  ) => (
    <RadioField
      name={name}
      label={label}
      optional={optional}
      options={options}
      value={values[name]}
      onChange={(value) => set(name, value as never)}
      error={error(name)}
    />
  );
  const serviceField = (
    <RadioField
      name="service"
      label="Servicio"
      options={SERVICE_OPTIONS}
      value={values.service}
      onChange={(value) => setValues((now) => changeService(now, value as Service))}
      error={error('service')}
    />
  );

  const summary = `${brandOf(values)} ${values.model} ${values.year}, ${formatKm(Number(values.km))}`;
  const serviceName = (values.service === 'quick_sale' ? copy.quickSale : copy.brokerage).name;
  const message = () =>
    `Hola, soy ${values.name}. Quiero ${serviceName.toLowerCase()} para mi ${summary}, en ${values.city}.`;

  const send = async (requestId: string) => {
    setPhotoError(false);
    const ids: string[] = [];
    for (const photo of photos) {
      let id = uploaded.current.get(photo);
      if (!id) {
        try {
          id = await data.uploadPhoto(photo);
        } catch (cause) {
          setPhotoError(true);
          throw cause;
        }
        uploaded.current.set(photo, id);
      }
      ids.push(id);
    }
    await data.createSellRequest(toRequest(values, requestId, ids));
  };

  if (submitMode === 'hidden')
    return (
      <div className="flow">
        <h1>Tu solicitud</h1>
        <p>Estamos preparando este formulario.</p>
        <div className="actions">
          <Link to="/vender" className="btn line">
            Volver
          </Link>
        </div>
      </div>
    );

  if (done)
    return (
      <div className="flow sent">
        <CheckIcon />
        <h1 ref={heading} tabIndex={-1}>
          {status === 'sent' ? 'Recibimos tu solicitud' : 'Falta un paso'}
        </h1>
        <p>
          Un asesor de Nexa revisará los datos de tu auto y te contactará por el medio que elegiste.
        </p>
        <SentNote status={status} />
        <div className="panel weave">
          <strong>Resumen</strong>
          <p>{summary}</p>
          <p>Servicio: {serviceName}</p>
        </div>
        <div className="actions">
          <Link
            to={`/cita?motivo=${SERVICE_PARAM[values.service as Service]}`}
            className="btn primary"
          >
            Agendar una cita
          </Link>
          <WhatsAppButton message={`${message()} Les envío las fotos.`}>
            Enviar fotos por WhatsApp
          </WhatsAppButton>
          <Link to="/autos" className="btn line">
            Ver autos disponibles
          </Link>
        </div>
      </div>
    );

  return (
    <form
      className="flow"
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!validate()) return;
        if (step < 3) setStep(step + 1);
        else void submit({ message, send });
      }}
    >
      <Steps step={step} />
      {step === 1 && (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Cuéntanos sobre tu auto
          </h1>
          <p>Los campos marcados como opcionales pueden quedar en blanco.</p>
          {serviceField}
          <div className="gf">
            <SelectField
              name="brand"
              label="Marca"
              value={values.brand}
              options={[
                ['', 'Elige una marca'],
                ...[...BRANDS, OTHER_BRAND].map((brand) => [brand, brand] as Option),
              ]}
              onChange={(value) => set('brand', value)}
              onBlur={() => blur('brand')}
              error={error('brand')}
            />
            {values.brand === OTHER_BRAND && text('otherBrand', '¿Qué marca?', { maxLength: 80 })}
            {text('model', 'Modelo', { placeholder: 'Ej. X3', maxLength: 80 })}
            {text('version', 'Versión', {
              placeholder: 'Ej. xDrive30i',
              optional: true,
              maxLength: 80,
            })}
            <SelectField
              name="year"
              label="Año"
              value={values.year}
              options={[
                ['', 'Elige'],
                ...Array.from({ length: maxYear() - MIN_YEAR + 1 }, (_, index) => {
                  const year = String(maxYear() - index);
                  return [year, year] as Option;
                }),
              ]}
              onChange={(value) => set('year', value)}
              onBlur={() => blur('year')}
              error={error('year')}
            />
            {digits('km', 'Kilometraje', { placeholder: 'Ej. 35000' })}
            <SelectField
              name="fuel"
              label="Combustible"
              value={values.fuel}
              options={[
                ['', 'Elige'],
                ...SELL_FUELS.map(
                  (fuel) => [fuel, fuel === 'lpg_cng' ? 'GLP / GNV' : FUEL_LABELS[fuel]] as Option,
                ),
              ]}
              onChange={(value) => set('fuel', value as SellValues['fuel'])}
              onBlur={() => blur('fuel')}
              error={error('fuel')}
            />
            {text('city', 'Ciudad o distrito', {
              placeholder: 'Ej. San Isidro, Lima',
              maxLength: 80,
            })}
            {text('plate', 'Placa', { placeholder: 'Ej. ABC-123', optional: true, maxLength: 7 })}
          </div>
          {radio('transmission', 'Transmisión', [
            ['automatic', 'Automática'],
            ['manual', 'Mecánica'],
          ])}
        </>
      )}
      {step === 2 && (
        <>
          <h1 ref={heading} tabIndex={-1}>
            Estado y fotos
          </h1>
          {serviceField}
          {radio(
            'condition',
            'Estado general',
            CONDITIONS.map((value) => [value, CONDITION_LABELS[value]] as Option),
          )}
          {radio('owner', '¿El auto está a tu nombre?', YES_NO)}
          {radio('accidents', '¿Ha tenido choques o siniestros?', NO_YES)}
          {radio('debts', '¿Tiene deudas, papeletas o gravámenes?', [
            ...NO_YES,
            ['unknown', 'No sé'],
          ])}
          {radio(
            'maintenance',
            '¿Mantenimientos en concesionario?',
            [...YES_NO, ['some', 'Algunos']],
            true,
          )}
          {values.service === 'quick_sale' ? (
            <>
              {radio('term', '¿En cuánto tiempo necesitas vender?', [
                ['asap', 'Lo antes posible'],
                ['month', 'Este mes'],
                ['no_rush', 'Sin apuro'],
              ])}
              {digits('minPrice', 'Precio mínimo que aceptarías (US$)', { optional: true })}
            </>
          ) : (
            digits('expectedPrice', 'Precio que esperas (US$)', { optional: true })
          )}
          {submitMode === 'whatsapp' ? (
            <p className="note">Las fotos se envían por WhatsApp al terminar.</p>
          ) : (
            <Photos photos={photos} onChange={setPhotos} />
          )}
          <div className="field">
            <label htmlFor="comments">
              Comentarios <span className="optional">(opcional)</span>
            </label>
            <textarea
              id="comments"
              name="comments"
              rows={3}
              maxLength={1000}
              placeholder="Extras, detalles o algo que debamos saber"
              value={values.comments}
              onChange={(event) => set('comments', event.target.value)}
            />
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <h1 ref={heading} tabIndex={-1}>
            ¿Cómo te contactamos?
          </h1>
          {text('name', 'Nombre y apellido', { autoComplete: 'name', maxLength: 80 })}
          {text('phone', 'Celular', {
            type: 'tel',
            autoComplete: 'tel',
            placeholder: '+51 999 999 999',
          })}
          {radio('channel', 'Prefiero que me contacten por', [
            ['whatsapp', 'WhatsApp'],
            ['call', 'Llamada'],
            ['email', 'Correo'],
          ])}
          {text('email', 'Correo', {
            type: 'email',
            autoComplete: 'email',
            optional: values.channel !== 'email',
          })}
          <ConsentField
            checked={values.consent}
            onChange={(value) => {
              set('consent', value);
              blur('consent');
            }}
            error={error('consent')}
          />
          <CheckField
            name="marketing"
            checked={values.marketing}
            onChange={(value) => set('marketing', value)}
          >
            Quiero recibir novedades y ofertas de Nexa Autos. (opcional)
          </CheckField>
        </>
      )}
      {photoError && (
        <p className="error" role="alert">
          No pudimos subir la foto. Intenta otra vez.
        </p>
      )}
      <div className="flow-actions">
        {step > 1 && (
          <button type="button" className="btn line" onClick={() => setStep(step - 1)}>
            Volver
          </button>
        )}
        {step < 3 ? (
          // La clave evita que un doble clic en "Continuar" envíe el paso 3.
          <button key="next" type="submit" className="btn primary">
            Continuar
          </button>
        ) : (
          <SubmitButton key="send" status={status}>
            Enviar solicitud
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
