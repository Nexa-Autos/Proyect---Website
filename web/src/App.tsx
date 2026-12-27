import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { Appointment } from './pages/Appointment.tsx';
import { Article } from './pages/Article.tsx';
import { Articles } from './pages/Articles.tsx';
import { CarDetail } from './pages/CarDetail.tsx';
import { Catalog } from './pages/Catalog.tsx';
import { Home } from './pages/Home.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Privacy } from './pages/Privacy.tsx';
import { Sell } from './pages/Sell.tsx';
import { SellRequest } from './pages/SellRequest.tsx';
import { Videos } from './pages/Videos.tsx';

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
