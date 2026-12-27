import type { Video } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { siteConfig } from '../../site.config.ts';
import { PlayIcon } from '../icons.tsx';
import { VideoPlayer } from '../VideoPlayer.tsx';

export function Theater({ videos }: { videos: Video[] }) {
  const list = videos.slice(0, 4);
  const [selected, setSelected] = useState(0);
  const current = list[selected] ?? list[0];

  return (
    <section id="videos" className="sec relief">
      <div className="wrap section">
        <div className="section-head">
          <div>
            <h2 className="h2">Desde nuestro canal</h2>
            {!siteConfig.youtubeChannel && (
              <p className="lead on-dark">El canal de YouTube está en preparación.</p>
            )}
          </div>
          <Link to="/videos" className="btn ghost">
            Ver todos los videos
          </Link>
        </div>
        {current ? (
          <div className="theater">
            <VideoPlayer key={current.id} video={current} />
            <div className="playlist">
              {list.map((video, index) => (
                <button
                  key={video.id}
                  type="button"
                  className="item"
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                >
                  <PlayIcon />
                  <span>{video.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="soon">Muy pronto</p>
        )}
      </div>
    </section>
  );
}
