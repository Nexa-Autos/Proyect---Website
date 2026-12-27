import { VIDEO_CATEGORIES, type Video, type VideoCategory } from '@nexa/shared';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { InquiryForm } from '../components/InquiryForm.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { VideoPlayer } from '../components/VideoPlayer.tsx';
import { date } from '../lib/format.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data, submitMode } from '../services/index.ts';
import { siteConfig } from '../site.config.ts';

const LABELS: Record<VideoCategory, string> = {
  tours: 'Recorridos',
  reviews: 'Reseñas',
  tips: 'Consejos',
};
const ABOUT: Record<VideoCategory, string> = {
  tours: 'Cada auto disponible, por dentro y por fuera.',
  reviews: 'Nuestra opinión sobre modelos de gama media alta y alta.',
  tips: 'Cómo comprar y vender con seguridad.',
};
const load = () => data.getVideos();

/** Con la lista vacía se ve "Muy pronto". */
function ComingSoon() {
  const [notify, setNotify] = useState(false);
  return (
    <>
      <section className="relief sec">
        <div className="wrap stack">
          <p className="eyebrow">Muy pronto</p>
          <h1 className="h2">Nuestro canal de YouTube está en camino</h1>
          <p className="lead on-dark">Estamos preparando los primeros videos.</p>
          <div className="actions">
            {submitMode !== 'hidden' && !notify && (
              <button type="button" className="btn light" onClick={() => setNotify(true)}>
                Avísame cuando salgan
              </button>
            )}
            <Link to="/articulos" className="btn ghost">
              Leer artículos
            </Link>
          </div>
          {notify && (
            <div className="form notify">
              <InquiryForm
                kind="videos_notify"
                button="Avísame"
                message="Avísenme cuando publiquen videos."
              />
            </div>
          )}
        </div>
      </section>
      <section className="weave sec">
        <div className="wrap section">
          <h2 className="h2 h2sm">Lo que vas a encontrar</h2>
          <div className="list">
            {VIDEO_CATEGORIES.map((category) => (
              <div key={category} className="panel about">
                <h2>{LABELS[category]}</h2>
                <p>{ABOUT[category]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function Gallery({ videos }: { videos: Video[] }) {
  const [params, setParams] = useSearchParams();
  const category = VIDEO_CATEGORIES.find((item) => item === params.get('categoria'));
  const [latest] = videos;
  const shown = videos.filter((video) => !category || video.category === category);
  const pick = (value?: VideoCategory) =>
    setParams(value ? { categoria: value } : {}, { preventScrollReset: true });

  return (
    <>
      <section className="hero">
        <div className="wrap stack">
          <p className="eyebrow">Videos</p>
          <h1 className="h2 h1sm">Desde nuestro canal</h1>
          <p className="lead">Recorridos, reseñas y consejos de Nexa Autos.</p>
        </div>
      </section>
      {latest && (
        <div className="wrap listing">
          <div className="feat">
            <VideoPlayer video={latest} />
            <div className="stack">
              <p className="eyebrow">Último video</p>
              <h2 className="h2 h2sm">{latest.title}</h2>
              <p className="note">{date(latest.publishedAt)}</p>
              <Link to="/autos" className="btn primary">
                Ver autos disponibles
              </Link>
            </div>
          </div>
        </div>
      )}
      <section className="weave sec">
        <div className="wrap section">
          <div className="tabbar" role="group" aria-label="Categoría">
            <button type="button" className="tab" aria-pressed={!category} onClick={() => pick()}>
              Todos
            </button>
            {VIDEO_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className="tab"
                aria-pressed={category === item}
                onClick={() => pick(item)}
              >
                {LABELS[item]}
              </button>
            ))}
          </div>
          <div className="list">
            {shown.map((video) => (
              <div key={video.id} className="vid">
                <VideoPlayer video={video} />
                <p className="eyebrow">{LABELS[video.category]}</p>
                <h3>{video.title}</h3>
                <p className="note">{date(video.publishedAt)}</p>
              </div>
            ))}
          </div>
          {siteConfig.youtubeChannel && (
            <div className="center">
              <a
                className="btn line"
                href={siteConfig.youtubeChannel}
                target="_blank"
                rel="noreferrer"
              >
                Ver canal en YouTube
              </a>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function Videos() {
  usePageTitle('Videos');
  const { data: videos, failed } = useData(load);
  if (failed) return <LoadError />;
  if (!videos) return <Loading />;
  return videos.length > 0 ? <Gallery videos={videos} /> : <ComingSoon />;
}
