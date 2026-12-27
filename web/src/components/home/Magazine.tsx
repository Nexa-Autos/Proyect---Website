import type { Article } from '@nexa/shared';
import { Link } from 'react-router';
import { featuredFirst } from '../../lib/articles.ts';
import { CarImage } from '../CarImage.tsx';

export function Magazine({ articles }: { articles: Article[] }) {
  const [main, ...rest] = featuredFirst(articles);
  return (
    <section id="articulos" className="sec weave">
      <div className="wrap section">
        <div className="section-head">
          <h2 className="h2">Novedades del mercado</h2>
          <Link to="/articulos" className="btn line">
            Ver todos los artículos
          </Link>
        </div>
        {main ? (
          <div className="mag">
            <Link to={`/articulos/${main.slug}`} className="story">
              <div className="img story-img">
                <CarImage photo={main.cover} />
              </div>
              <h3>{main.title}</h3>
              {main.summary && <p>{main.summary}</p>}
            </Link>
            <div className="minis">
              {rest.slice(0, 3).map((article) => (
                <Link key={article.slug} to={`/articulos/${article.slug}`} className="mini">
                  <CarImage photo={article.cover} className="mini-img" />
                  <h3>{article.title}</h3>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <p className="lead">Muy pronto publicaremos artículos.</p>
        )}
      </div>
    </section>
  );
}
