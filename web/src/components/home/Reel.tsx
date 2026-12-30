import type { Video } from '@nexa/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { asset } from '../../env.ts';
import { Dialog } from '../Dialog.tsx';
import { CloseIcon, PlayIcon } from '../icons.tsx';
import { VideoPlayer } from '../VideoPlayer.tsx';

/** Los videos más recientes. El archivo se carga solo al abrir uno. */
export function Reel({ videos }: { videos: Video[] }) {
  const [open, setOpen] = useState<Video | null>(null);
  const shown = videos.slice(0, 4);

  return (
    <section id="videos" className="pv-band pv-dark">
      <div className="pv-wrap">
        <div className="pv-head">
          <h2>Videos</h2>
          {shown.length > 0 && (
            <Link to="/videos" className="pv-btn glass">
              Ver todos
            </Link>
          )}
        </div>
        {shown.length > 0 ? (
          <div className="pv-reel">
            {shown.map((video) => (
              <button
                key={video.id}
                type="button"
                className="pv-clip"
                onClick={() => setOpen(video)}
                aria-label={`Ver video: ${video.title}`}
              >
                <span className="pv-poster">
                  {video.poster && <img src={asset(video.poster.url)} alt="" loading="lazy" />}
                  <i aria-hidden="true">
                    <PlayIcon />
                  </i>
                </span>
                <span>{video.title}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="pv-soon">Muy pronto</p>
        )}
      </div>
      {open && (
        <Dialog label={open.title} className="pv-video" onClose={() => setOpen(null)}>
          <div className="pv-video-head">
            <span>{open.title}</span>
            <button type="button" onClick={() => setOpen(null)} aria-label="Cerrar video">
              <CloseIcon />
            </button>
          </div>
          <VideoPlayer video={open} autoStart />
        </Dialog>
      )}
    </section>
  );
}
