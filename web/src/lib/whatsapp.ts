import { siteConfig } from '../site.config.ts';

/** Enlace a WhatsApp con el mensaje preparado, o null si aún no hay número. */
export const whatsappUrl = (message: string): string | null =>
  siteConfig.whatsapp
    ? `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(message)}`
    : null;
