import { useRef, useState } from 'react';
import type { z } from 'zod';

export type Errors<V> = Partial<Record<keyof V, string>>;

/** Mensaje del primer problema, o undefined si el valor es válido. */
export const check = (schema: z.ZodType, value: unknown): string | undefined => {
  const result = schema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
};

/**
 * Valida al salir de cada campo y al continuar; el foco va al primer error.
 * `validate` devuelve los errores en el orden de los campos.
 */
export function useForm<V extends object>(initial: V | (() => V), validate: (values: V) => Errors<V>) {
  const [values, setValues] = useState<V>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof V, boolean>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const errors = validate(values);

  return {
    values,
    formRef,
    set: <K extends keyof V>(name: K, value: V[K]) =>
      setValues((current) => ({ ...current, [name]: value })),
    blur: (name: keyof V) => setTouched((current) => ({ ...current, [name]: true })),
    error: (name: keyof V): string | undefined => (touched[name] ? errors[name] : undefined),
    validateAll: (): boolean => {
      const names = (Object.keys(errors) as (keyof V)[]).filter((name) => errors[name]);
      if (names.length === 0) return true;
      setTouched((current) => ({
        ...current,
        ...Object.fromEntries(names.map((name) => [name, true])),
      }));
      formRef.current?.querySelector<HTMLElement>(`[name="${String(names[0])}"]`)?.focus();
      return false;
    },
    reset: (next: V) => {
      setValues(next);
      setTouched({});
    },
  };
}
