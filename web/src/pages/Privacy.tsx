import { usePageTitle } from '../lib/usePageTitle.ts';

export function Privacy() {
  usePageTitle('Política de privacidad');
  return (
    <section className="sec">
      <div className="wrap stack">
        <h1 className="h2">Política de privacidad</h1>
        <p className="lead">El texto de la política está en preparación.</p>
      </div>
    </section>
  );
}
