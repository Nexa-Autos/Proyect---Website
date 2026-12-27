/** Textos sobre oferta de compra, comisión y plazos: faltan confirmar, por eso van juntos. */
export const copy = {
  brokerage: {
    name: 'Intermediación',
    summary:
      'Publicamos tu auto, atendemos a los interesados y te acompañamos hasta la transferencia.',
    forWhom: 'Para ti si puedes esperar al comprador adecuado.',
    steps: [
      ['Nos cuentas de tu auto', 'Datos básicos y, si puedes, algunas fotos.'],
      ['Lo tasamos', 'Acordamos contigo el precio de publicación.'],
      ['Lo publicamos y atendemos a los interesados', 'Tú sigues con tu rutina.'],
      ['Te acompañamos en la transferencia', 'Hasta que la venta queda cerrada.'],
    ],
  },
  quickSale: {
    name: 'Venta rápida',
    summary: 'Tasamos tu auto y te presentamos una oferta de compra para cerrar pronto.',
    forWhom: 'Para ti si necesitas el dinero pronto o ya vas por tu siguiente auto.',
    steps: [
      ['Nos cuentas de tu auto', 'Datos básicos y, si puedes, algunas fotos.'],
      ['Lo tasamos', 'Revisamos el auto y sus documentos.'],
      ['Recibes una oferta de compra', 'Tú decides si la aceptas.'],
      ['Hacemos la transferencia', 'Cerramos la venta contigo.'],
    ],
  },
  /** Pendientes que solo se muestran en TEST. */
  pending: {
    brokerage: ['comisión', 'confirmar alcance'],
    quickSale: ['plazo', 'confirmar compra directa'],
    response: 'plazo de respuesta',
  },
  footer: 'Compra, venta e intermediación de autos seminuevos en Perú.',
};
