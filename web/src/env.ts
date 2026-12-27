// Condición estática: en LIVE el código de prueba queda fuera del paquete.
export const IS_TEST: boolean = import.meta.env.VITE_ENV !== 'live';
export const ENV: 'test' | 'live' = IS_TEST ? 'test' : 'live';
export const API_URL: string | null = import.meta.env.VITE_API_URL || null;

/** TEST y LIVE comparten origen en github.io: cada clave lleva su entorno. */
export const storageKey = (name: string): string => `nexa:${ENV}:${name}`;

export const asset = (path: string): string =>
  /^https?:\/\//.test(path) ? path : `${import.meta.env.BASE_URL}${path}`;
