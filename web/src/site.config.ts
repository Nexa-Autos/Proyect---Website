import { API_URL } from './env.ts';

/**
 * Datos del negocio. Lo que aún no se sabe vale null: en TEST se ve "[pendiente]"
 * y en LIVE se oculta.
 */
export const siteConfig = {
  /** Número en formato internacional sin "+", p. ej. 519XXXXXXXX. */
  whatsapp: null as string | null,
  email: null as string | null,
  address: null as string | null,
  hours: null as string | null,
  /** URL del canal de YouTube. */
  youtubeChannel: null as string | null,
  apiUrl: API_URL,
  /** Autos del selector de la portada. El que ya no esté disponible se sustituye solo. */
  heroCars: ['NA1633', 'NA1641', 'NA1646'],
  appointment: {
    /** Días hacia adelante que se pueden pedir (sin domingos ni hoy). Por confirmar. */
    spanDays: 14,
    slots: [
      { id: 'morning', label: 'Por la mañana' },
      { id: 'afternoon', label: 'Por la tarde' },
    ] as const,
  },
  /** Entregar el auto en parte de pago: falta confirmar si se ofrece. */
  tradeInEnabled: false,
};
