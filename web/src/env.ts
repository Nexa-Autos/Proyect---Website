export const ENV: 'test' | 'live' = import.meta.env.VITE_ENV === 'live' ? 'live' : 'test';
export const IS_TEST = ENV === 'test';
export const API_URL: string | null = import.meta.env.VITE_API_URL || null;

/** TEST y LIVE comparten origen en github.io: cada clave lleva su entorno. */
export const storageKey = (name: string): string => `nexa:${ENV}:${name}`;

export const asset = (path: string): string => `${import.meta.env.BASE_URL}${path}`;
