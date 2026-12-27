import type { Video } from '@nexa/shared';
import { useState } from 'react';
import { PlayIcon } from './icons.tsx';

/** El reproductor de YouTube carga solo al pulsar. */
export function VideoPlayer({ video }: { video: Video }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="player">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          type="button"
          className="poster"
          onClick={() => setPlaying(true)}
          aria-label={`Reproducir: ${video.title}`}
        >
          <span>{video.title}</span>
          <span className="play">
            <PlayIcon size={30} />
          </span>
        </button>
      )}
    </div>
  );
}
