import { IS_TEST } from '../env.ts';
import { whatsappUrl } from '../lib/whatsapp.ts';

interface Props {
  message: string;
  className?: string;
  children: string;
}

/** Sin número configurado: en TEST se ve deshabilitado y en LIVE no aparece. */
export function WhatsAppButton({ message, className = 'btn line', children }: Props) {
  const url = whatsappUrl(message);
  if (url)
    return (
      <a className={className} href={url} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  if (!IS_TEST) return null;
  return (
    <button type="button" className={`${className} disabled`} disabled title="Falta el número">
      {children} [pendiente]
    </button>
  );
}
