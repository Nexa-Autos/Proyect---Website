import '@fontsource-variable/archivo/wdth.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.tsx';
import './styles/design.css';
import './styles/pages.css';
import './styles/site.css';

// En Pages, una ruta de TEST desconocida cae en el 404 de la raíz, que redirige con ?ruta=.
const redirected = new URLSearchParams(window.location.search).get('ruta');
if (redirected !== null) {
  const route = redirected.replace(/^\/+/, '');
  window.history.replaceState(null, '', `${import.meta.env.BASE_URL}${route}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
