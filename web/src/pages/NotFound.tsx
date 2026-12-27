import { Link } from 'react-router';
import { usePageTitle } from '../lib/usePageTitle.ts';

export function NotFound() {
  usePageTitle('Página no encontrada');
  return (
    <section className="sec">
      <div className="wrap stack">
        <h1 className="h2">No encontramos esta página</h1>
        <p className="lead">Puede que la dirección haya cambiado.</p>
        <div className="actions">
          <Link to="/" className="btn primary">
            Ir al inicio
          </Link>
          <Link to="/autos" className="btn line">
            Ver autos disponibles
          </Link>
        </div>
      </div>
    </section>
  );
}
