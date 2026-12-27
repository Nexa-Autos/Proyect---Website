import type { Service, Term } from '@nexa/shared';
import { useState } from 'react';
import { Inventory } from '../components/home/Inventory.tsx';
import { Magazine } from '../components/home/Magazine.tsx';
import { SellWays } from '../components/home/SellWays.tsx';
import { Showroom } from '../components/home/Showroom.tsx';
import { Theater } from '../components/home/Theater.tsx';
import { Visit } from '../components/home/Visit.tsx';
import { recommendedService } from '../lib/params.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';

const load = async () => {
  const [cars, articles, videos] = await Promise.all([
    data.getCars(),
    data.getArticles(),
    data.getVideos(),
  ]);
  return { cars: cars.filter((car) => car.status === 'available'), articles, videos };
};

export function Home() {
  usePageTitle('Nexa Autos');
  const { data: content, failed } = useData(load);
  const [km, setKm] = useState(42000);
  const [term, setTerm] = useState<Term>('no_rush');
  // null = se sigue la recomendación según el plazo.
  const [picked, setPicked] = useState<Service | null>(null);
  const choice = { km, term, service: picked ?? recommendedService(term) };

  return (
    <>
      <Showroom
        cars={failed ? [] : content?.cars}
        choice={choice}
        onKm={setKm}
        onTerm={(value) => {
          setTerm(value);
          setPicked(null);
        }}
        onService={setPicked}
      />
      {content && <Inventory cars={content.cars} />}
      <SellWays choice={choice} onService={setPicked} />
      {content && <Magazine articles={content.articles} />}
      {content && <Theater videos={content.videos} />}
      <Visit />
    </>
  );
}
