import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { IS_TEST } from '../env.ts';
import { Footer } from './Footer.tsx';
import { Header } from './Header.tsx';
import { ScrollManager } from './ScrollManager.tsx';
import { Loading } from './Status.tsx';
import { WhatsAppButton } from './WhatsAppButton.tsx';

export function Layout() {
  const { pathname } = useLocation();
  // La ficha y los formularios traen sus propias acciones.
  const showBar = !/^\/(autos\/|vender\/solicitud|cita)/.test(pathname);
  return (
    <div className="nx">
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      {IS_TEST && <p className="test-strip">TEST: sitio de prueba. Los formularios no envían nada.</p>}
      <ScrollManager />
      <Header />
      <main id="contenido" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {showBar && (
        <div className="mob bottom-bar">
          <WhatsAppButton message="Hola, Nexa Autos." className="btn primary">
            WhatsApp
          </WhatsAppButton>
          <Link to="/vender" className="btn line">
            Vender mi auto
          </Link>
        </div>
      )}
    </div>
  );
}
