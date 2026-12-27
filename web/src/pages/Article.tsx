import type { ArticleBlock } from '@nexa/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArticleCard, CATEGORY_LABELS } from '../components/ArticleCard.tsx';
import { CarCard } from '../components/CarCard.tsx';
import { CarImage } from '../components/CarImage.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { asset } from '../env.ts';
import { readingMinutes } from '../lib/articles.ts';
import { date } from '../lib/format.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';
import { NotFound } from './NotFound.tsx';

/** Los artículos son datos: nunca se inserta HTML. */
function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case 'heading':
      return <h2>{block.text}</h2>;
    case 'list':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'image':
      return (
        <img
          src={asset(block.image.url)}
          alt={block.image.alt}
          width={block.image.width}
          height={block.image.height}
          loading="lazy"
        />
      );
    default:
      return <p>{block.text}</p>;
  }
}

function Share({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${window.location.pathname}`;
  return (
    <div className="actions">
      <a
        className="btn line"
        href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
        target="_blank"
        rel="noreferrer"
      >
        Compartir por WhatsApp
      </a>
      <button
        type="button"
        className="btn line"
        onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))}
      >
        <span aria-live="polite">{copied ? 'Enlace copiado' : 'Copiar enlace'}</span>
      </button>
    </div>
  );
}

export function Article() {
  const { slug = '' } = useParams();
  const { data: content, failed } = useData(async () => {
    const [article, articles, cars] = await Promise.all([
      data.getArticle(slug),
      data.getArticles(),
      data.getCars(),
    ]);
    return { article, articles, car: cars.find((item) => item.status === 'available') };
  }, slug);
  const article = content?.article;
  usePageTitle(article?.title ?? 'Artículo');

  if (failed) return <LoadError />;
  if (!content) return <Loading />;
  if (!article) return <NotFound />;
  const related = content.articles.filter((item) => item.slug !== article.slug).slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="wrap stack">
          <Link to={`/articulos?categoria=${article.category}`} className="link">
            Artículos / {CATEGORY_LABELS[article.category]}
          </Link>
          <h1 className="h2 h1sm">{article.title}</h1>
          {article.summary && <p className="lead">{article.summary}</p>}
          <p className="note">
            {date(article.publishedAt)}, {readingMinutes(article)} min de lectura
          </p>
        </div>
      </section>
      {article.cover && (
        <div className="wrap cover">
          <CarImage photo={article.cover} lazy={false} />
        </div>
      )}
      <div className="wrap art">
        <article className="body">
          {article.blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
          <Share key={article.slug} title={article.title} />
        </article>
        <aside className="side">
          <div className="panel weave">
            <h2>¿Vendes tu auto?</h2>
            <p>Solicita una tasación y elige entre intermediación o venta rápida.</p>
            <Link to="/vender" className="btn primary">
              Solicitar tasación
            </Link>
          </div>
          {content.car && (
            <>
              <p className="eyebrow">Disponible en el catálogo</p>
              <CarCard car={content.car} level="h3" />
            </>
          )}
        </aside>
      </div>
      {related.length > 0 && (
        <section className="weave sec">
          <div className="wrap section">
            <h2 className="h2 h2sm">Sigue leyendo</h2>
            <div className="g3">
              {related.map((item) => (
                <ArticleCard key={item.slug} article={item} level="h3" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
