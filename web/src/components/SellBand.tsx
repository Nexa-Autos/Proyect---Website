import { Link } from 'react-router';

export function SellBand() {
  return (
    <section className="relief sec band">
      <div className="wrap">
        <div>
          <h2 className="h2 h2sm">¿Quieres vender tu auto?</h2>
          <p>Intermediación o venta rápida. En ambos casos empezamos por una tasación.</p>
        </div>
        <div className="actions">
          <Link to="/vender" className="btn light">
            Pedir tasación
          </Link>
          <Link to="/cita" className="btn ghost">
            Agendar cita
          </Link>
        </div>
      </div>
    </section>
  );
}
