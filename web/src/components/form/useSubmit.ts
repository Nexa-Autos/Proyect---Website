import { useRef, useState } from 'react';
import { whatsappUrl } from '../../lib/whatsapp.ts';
import { submitMode } from '../../services/index.ts';

export type SubmitStatus = 'idle' | 'sending' | 'sent' | 'whatsapp' | 'failed';

interface Submission {
  send: (requestId: string) => Promise<void>;
  /** Mensaje preparado cuando en LIVE el envío es por WhatsApp. */
  message: () => string;
}

/** El mismo requestId se repite en los reintentos, para no duplicar. */
export function useSubmit() {
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const requestId = useRef<string | null>(null);

  const submit = async ({ send, message }: Submission) => {
    if (status === 'sending') return;
    if (submitMode === 'whatsapp') {
      const url = whatsappUrl(message());
      if (url) window.open(url, '_blank', 'noopener');
      setStatus('whatsapp');
      return;
    }
    setStatus('sending');
    requestId.current ??= crypto.randomUUID();
    try {
      await send(requestId.current);
      requestId.current = null;
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  return { status, submit, reset: () => setStatus('idle') };
}
