import type { Article } from '@nexa/shared';
import { Link } from 'react-router';
import { featuredFirst } from '../../lib/articles.ts';
import { CarImage } from '../CarImage.tsx';

export function Magazine({ articles }: { articles: Article[] }) {
  const shown = featuredFirst(articles).slice(0, 2);
  return (
    <section id="articulos" className="pv-band">
      <div className="pv-wrap">
        <div className="pv-head">
          <h2>Novedades del mercado</h2>
          <Link to="/articulos" className="pv-btn navy">
            Ver artículos
          </Link>
        </div>
        {shown.length > 0 ? (
          <div className="pv-mag">
            {shown.map((article) => (
              <Link key={article.slug} to={`/articulos/${article.slug}`} className="pv-story">
                <span className="img">
                  <CarImage photo={article.cover} sizes="(max-width: 900px) 100vw, 740px" />
                </span>
                <h3>{article.title}</h3>
                {article.summary && <span className="d">{article.summary}</span>}
              </Link>
            ))}
          </div>
        ) : (
          <p>Muy pronto publicaremos artículos.</p>
        )}
      </div>
    </section>
  );
}
