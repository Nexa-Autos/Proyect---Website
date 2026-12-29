import type { Article, ArticleCategory } from '@nexa/shared';
import { Link } from 'react-router';
import { date } from '../lib/format.ts';
import { CarImage } from './CarImage.tsx';

export const CATEGORY_LABELS: Record<ArticleCategory, string> = {
  market: 'Mercado',
  buying: 'Guías de compra',
  selling: 'Venta',
  paperwork: 'Trámites',
  models: 'Modelos',
};

export function ArticleCard({ article, level: Heading = 'h2' }: { article: Article; level?: 'h2' | 'h3' }) {
  return (
    <Link to={`/articulos/${article.slug}`} className="card">
      <span className="ph story-ph">
        <CarImage photo={article.cover} />
      </span>
      <span className="card-body">
        <span className="eyebrow">{CATEGORY_LABELS[article.category]}</span>
        <Heading>{article.title}</Heading>
        <span className="note">{date(article.publishedAt)}</span>
      </span>
    </Link>
  );
}
