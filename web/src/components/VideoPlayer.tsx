import type { Video } from '@nexa/shared';
import { useCallback, useState } from 'react';
import { asset } from '../env.ts';
import { PlayIcon } from './icons.tsx';

/** Nada se carga hasta pulsar: ni el marco de YouTube ni el archivo de video. */
export function VideoPlayer({ video, autoStart = false }: { video: Video; autoStart?: boolean }) {
  const [playing, setPlaying] = useState(autoStart);
  const focus = useCallback((node: HTMLVideoElement | null) => node?.focus(), []);
  const portrait = video.orientation === 'portrait';

  const playback = video.file ? (
    <video
      // En la ventana del Inicio el foco lo pone el diálogo, que luego lo devuelve a la tarjeta.
      ref={autoStart ? undefined : focus}
      src={asset(video.file)}
      poster={video.poster && asset(video.poster.url)}
      aria-label={video.title}
      controls
      autoPlay
      playsInline
      preload="metadata"
    />
  ) : (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
      title={video.title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );

  return (
    <div className="player">
      {playing ? (
        playback
      ) : (
        <button
          type="button"
          className="poster"
          onClick={() => setPlaying(true)}
          aria-label={`Reproducir: ${video.title}`}
        >
          {video.poster && (
            <img
              className={portrait ? 'portrait' : undefined}
              src={asset(video.poster.url)}
              alt=""
              width={video.poster.width}
              height={video.poster.height}
              loading="lazy"
            />
          )}
          <span>{video.title}</span>
          <span className="play">
            <PlayIcon size={30} />
          </span>
        </button>
      )}
    </div>
  );
}
