import { Link } from 'react-router';
import { Pending } from '../components/Pending.tsx';
import { WhatsAppButton } from '../components/WhatsAppButton.tsx';
import { copy } from '../content.copy.ts';
import { sellPath } from '../lib/params.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';

const HOW = [
  ['Cuéntanos de tu auto', 'Completa el formulario. Las fotos ayudan, y puedes enviarlas después.'],
  ['Recibe tu tasación', 'Un asesor te contacta y coordina la revisión.'],
  [
    'Cerramos la venta',
    'Con intermediación buscamos comprador. Con venta rápida recibes una oferta y tú decides.',
  ],
] as const;

const FAQ: { question: string; answer: string; pending?: string }[] = [
  { question: '¿Cuánto cuesta el servicio?', answer: 'Un asesor te lo explica al contactarte.', pending: 'comisión de intermediación y costo de la tasación' },
  { question: '¿Cuánto demora la respuesta?', answer: 'Te contactamos por el medio que elijas.', pending: 'plazo de respuesta' },
  { question: '¿Qué documentos necesito?', answer: 'Tarjeta de propiedad (física o TIVe), tu documento de identidad y SOAT vigente.', pending: 'confirmar la lista completa' },
  { question: '¿Qué autos aceptan?', answer: 'Autos seminuevos de gama media alta en adelante.', pending: 'año mínimo, kilometraje máximo y marcas' },
];

export function Sell() {
  usePageTitle('Vende tu auto');
  const cards = [
    { ...copy.brokerage, pending: copy.pending.brokerage, to: sellPath('brokerage'), action: 'Solicitar intermediación' },
    { ...copy.quickSale, pending: copy.pending.quickSale, to: sellPath('quick_sale'), action: 'Solicitar tasación' },
  ];
  return (
    <>
      <section className="relief sec">
        <div className="wrap section">
          <div>
            <h1 className="h2">¿Quieres vender tu auto?</h1>
            <p className="lead on-dark intro">
              Elige cómo quieres venderlo. En ambos casos empezamos por una tasación.
            </p>
          </div>
          <div className="choices">
            {cards.map((card) => (
              <div key={card.name} className="rec">
                <h2 className="h2 h2sm">{card.name}</h2>
                <p>{card.summary}</p>
                <p className="muted">{card.forWhom}</p>
                <div className="actions">
                  {card.pending.map((item) => (
                    <Pending key={item} what={item} />
                  ))}
                </div>
                <Link to={card.to} className="btn primary">
                  {card.action}
                </Link>
              </div>
            ))}
          </div>
          <div className="undecided">
            <p>¿Aún no sabes cuál elegir? Conversemos.</p>
            <div className="actions">
              <WhatsAppButton
                message="Hola, Nexa Autos. Quiero información para vender mi auto."
                className="btn ghost"
              >
                Escribir por WhatsApp
              </WhatsAppButton>
              <Link to="/cita?motivo=asesoria" className="btn ghost">
                Agendar una cita
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="weave sec">
        <div className="wrap section">
          <h2 className="h2">Tres pasos, con un asesor a tu lado</h2>
          <ol className="how">
            {HOW.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="sec">
        <div className="wrap faq">
          <h2 className="h2">Preguntas frecuentes</h2>
          <div>
            {FAQ.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <p>
                  {item.answer} <Pending what={item.pending} />
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
