import { IS_TEST } from '../env.ts';

/** Dato que aún falta: en TEST se ve "[pendiente]" y en LIVE no se muestra nada. */
export function Pending({ what }: { what?: string }) {
  if (!IS_TEST) return null;
  return <span className="pending">{what ? `Pendiente: ${what}` : '[pendiente]'}</span>;
}
