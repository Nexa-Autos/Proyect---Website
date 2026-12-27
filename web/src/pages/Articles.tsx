import { ARTICLE_CATEGORIES, type ArticleCategory } from '@nexa/shared';
import { Link, useSearchParams } from 'react-router';
import { ArticleCard, CATEGORY_LABELS } from '../components/ArticleCard.tsx';
import { CarImage } from '../components/CarImage.tsx';
import { SellBand } from '../components/SellBand.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { featuredFirst, readingMinutes } from '../lib/articles.ts';
import { date } from '../lib/format.ts';
import { useData } from '../lib/useData.ts';
import { usePageTitle } from '../lib/usePageTitle.ts';
import { data } from '../services/index.ts';

const PAGE_SIZE = 9;
const load = () => data.getArticles();

export function Articles() {
  usePageTitle('Artículos');
  const { data: articles, failed } = useData(load);
  const [params, setParams] = useSearchParams();
  const category = ARTICLE_CATEGORIES.find((item) => item === params.get('categoria'));
  const pages = Math.max(1, Number(params.get('pag')) || 1);

  const matches = (articles ?? []).filter((item) => !category || item.category === category);
  const [main, ...rest] = featuredFirst(matches);
  const shown = rest.slice(0, pages * PAGE_SIZE);

  const pick = (value?: ArticleCategory) =>
    setParams(value ? { categoria: value } : {}, { preventScrollReset: true });
  const more = () => {
    const next = new URLSearchParams(params);
    next.set('pag', String(pages + 1));
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <section className="hero">
        <div className="wrap stack">
          <p className="eyebrow">Artículos</p>
          <h1 className="h2 h1sm">Novedades del mercado</h1>
          <p className="lead">Análisis, guías y noticias para comprar y vender autos seminuevos.</p>
        </div>
      </section>
      {failed && <LoadError />}
      {!articles && !failed && <Loading />}
      {articles && (
        <div className="wrap listing">
          <div className="tabbar" role="group" aria-label="Categoría">
            <button type="button" className="tab" aria-pressed={!category} onClick={() => pick()}>
              Todos
            </button>
            {ARTICLE_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className="tab"
                aria-pressed={category === item}
                onClick={() => pick(item)}
              >
                {CATEGORY_LABELS[item]}
              </button>
            ))}
          </div>
          {main ? (
            <Link to={`/articulos/${main.slug}`} className="card featured feat">
              <span className="ph">
                <CarImage photo={main.cover} lazy={false} />
              </span>
              <span className="card-body">
                <span className="eyebrow">
                  {main.featured && 'Destacado, '}
                  {CATEGORY_LABELS[main.category]}
                </span>
                <h2>{main.title}</h2>
                {main.summary && <span className="muted">{main.summary}</span>}
                <span className="note">
                  {date(main.publishedAt)}, {readingMinutes(main)} min de lectura
                </span>
              </span>
            </Link>
          ) : (
            <p className="lead">Muy pronto publicaremos artículos en esta categoría.</p>
          )}
          <div className="list">
            {shown.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
          {shown.length < rest.length && (
            <div className="center">
              <button type="button" className="btn line" onClick={more}>
                Ver más artículos
              </button>
            </div>
          )}
        </div>
      )}
      <SellBand />
    </>
  );
}
