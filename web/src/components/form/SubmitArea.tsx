import type { SubmitStatus } from './useSubmit.ts';
import { submitMode } from '../../services/index.ts';

/** Botón de envío con bloqueo, error con reintento y aviso del modo. */
export function SubmitButton({ status, children }: { status: SubmitStatus; children: string }) {
  const sending = status === 'sending';
  return (
    <>
      {status === 'failed' && (
        <p className="error" role="alert">
          No pudimos enviar. Tus datos siguen aquí: inténtalo otra vez.
        </p>
      )}
      <button type="submit" className="btn primary" disabled={sending}>
        {sending ? 'Enviando…' : submitMode === 'whatsapp' ? 'Enviar por WhatsApp' : children}
      </button>
    </>
  );
}

/** Qué pasó con el envío, según el modo. */
export function SentNote({ status }: { status: SubmitStatus }) {
  if (status === 'whatsapp')
    return <p>Abrimos WhatsApp con tu mensaje listo. Envíalo para completar la solicitud.</p>;
  if (import.meta.env.VITE_ENV !== 'live' && submitMode === 'simulate')
    return <p className="test-note">Modo de prueba: no se envió a nadie.</p>;
  return null;
}
