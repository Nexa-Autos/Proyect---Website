import { Hero } from '../components/home/Hero.tsx';
import { Magazine } from '../components/home/Magazine.tsx';
import { Reel } from '../components/home/Reel.tsx';
import { SellSection } from '../components/home/SellSection.tsx';
import { Stock } from '../components/home/Stock.tsx';
import { Visit } from '../components/home/Visit.tsx';
import { heroCars } from '../lib/catalog.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';
import { siteConfig } from '../site.config.ts';
import '../styles/home.css';

const load = async () => {
  const [cars, articles, videos] = await Promise.all([
    data.getCars(),
    data.getArticles(),
    data.getVideos(),
  ]);
  const available = cars.filter((car) => car.status === 'available');
  return { total: cars.length, available, hero: heroCars(cars, siteConfig.heroCars), articles, videos };
};

export function Home() {
  usePageTitle('Nexa Autos');
  const { data: content, failed } = useData(load);

  return (
    <div className="pv">
      <Hero cars={content?.hero ?? []} />
      {failed && <p className="pv-failed" role="alert">No pudimos cargar los autos. Vuelve a intentarlo en un momento.</p>}
      {content && <Stock cars={content.available} total={content.total} />}
      <SellSection />
      {content && <Magazine articles={content.articles} />}
      {content && <Reel videos={content.videos} />}
      <Visit />
    </div>
  );
}
