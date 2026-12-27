import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { Home } from './pages/Home.tsx';
import { NotFound } from './pages/NotFound.tsx';

// Las páginas interiores se descargan al visitarlas.
const Appointment = lazy(async () => ({ default: (await import('./pages/Appointment.tsx')).Appointment }));
const Article = lazy(async () => ({ default: (await import('./pages/Article.tsx')).Article }));
const Articles = lazy(async () => ({ default: (await import('./pages/Articles.tsx')).Articles }));
const CarDetail = lazy(async () => ({ default: (await import('./pages/CarDetail.tsx')).CarDetail }));
const Catalog = lazy(async () => ({ default: (await import('./pages/Catalog.tsx')).Catalog }));
const Privacy = lazy(async () => ({ default: (await import('./pages/Privacy.tsx')).Privacy }));
const Sell = lazy(async () => ({ default: (await import('./pages/Sell.tsx')).Sell }));
const SellRequest = lazy(async () => ({ default: (await import('./pages/SellRequest.tsx')).SellRequest }));
const Videos = lazy(async () => ({ default: (await import('./pages/Videos.tsx')).Videos }));

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="autos" element={<Catalog />} />
        <Route path="autos/:slug" element={<CarDetail />} />
        <Route path="vender" element={<Sell />} />
        <Route path="vender/solicitud" element={<SellRequest />} />
        <Route path="cita" element={<Appointment />} />
        <Route path="articulos" element={<Articles />} />
        <Route path="articulos/:slug" element={<Article />} />
        <Route path="videos" element={<Videos />} />
        <Route path="privacidad" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
