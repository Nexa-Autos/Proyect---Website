import type { InputHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

interface Common {
  name: string;
  label: ReactNode;
  error?: string | undefined;
  optional?: boolean;
}

function Label({ label, optional }: Pick<Common, 'label' | 'optional'>) {
  return (
    <>
      {label}
      {optional && <span className="optional"> (opcional)</span>}
    </>
  );
}

const describe = (name: string, error?: string) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${name}-error` } : {};

const ErrorText = ({ name, error }: { name: string; error?: string | undefined }) =>
  error ? (
    <p className="error" id={`${name}-error`}>
      {error}
    </p>
  ) : null;

type InputProps = Common &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'name' | 'value'> & {
    value: string;
    onChange: (value: string) => void;
  };

export function TextField({ name, label, error, optional, value, onChange, ...rest }: InputProps) {
  return (
    <div className="field">
      <label htmlFor={name}>
        <Label label={label} optional={optional} />
      </label>
      <input
        id={name}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...describe(name, error)}
        {...rest}
      />
      <ErrorText name={name} error={error} />
    </div>
  );
}

export type Option = readonly [value: string, label: string];

interface ChoiceProps extends Common {
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export function SelectField({
  name,
  label,
  error,
  optional,
  value,
  options,
  onChange,
  onBlur,
  disabled,
}: ChoiceProps & { disabled?: boolean }) {
  return (
    <div className="field">
      <label htmlFor={name}>
        <Label label={label} optional={optional} />
      </label>
      <select
        id={name}
        name={name}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        {...describe(name, error)}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
      <ErrorText name={name} error={error} />
    </div>
  );
}

export function RadioField({
  name,
  label,
  error,
  optional,
  value,
  options,
  onChange,
}: ChoiceProps) {
  return (
    <fieldset data-invalid={error ? true : undefined} {...describe(name, error)}>
      <legend>
        <Label label={label} optional={optional} />
      </legend>
      <div className="opts">
        {options.map(([option, text]) => (
          <label key={option} className="opt">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {text}
          </label>
        ))}
      </div>
      <ErrorText name={name} error={error} />
    </fieldset>
  );
}

interface CheckProps {
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | undefined;
  children: ReactNode;
}

export function CheckField({ name, checked, onChange, error, children }: CheckProps) {
  return (
    <div>
      <label className="check">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          {...describe(name, error)}
        />
        <span>{children}</span>
      </label>
      <ErrorText name={name} error={error} />
    </div>
  );
}

/** Consentimiento de datos: obligatorio y nunca premarcado. */
export function ConsentField(props: Omit<CheckProps, 'children' | 'name'>) {
  return (
    <CheckField name="consent" {...props}>
      He leído la <Link to="/privacidad">política de privacidad</Link> y autorizo a Nexa Autos a
      usar mis datos para atender esta solicitud.
    </CheckField>
  );
}
