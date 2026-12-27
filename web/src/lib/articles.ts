import type { Article } from '@nexa/shared';

/** El destacado más reciente primero; el resto, por fecha. */
export const featuredFirst = (articles: Article[]): Article[] => {
  const featured = articles.find((article) => article.featured) ?? articles[0];
  return featured ? [featured, ...articles.filter((article) => article !== featured)] : [];
};

export const readingMinutes = (article: Article): number => {
  const text = article.blocks
    .map((block) =>
      block.type === 'list' ? block.items.join(' ') : block.type === 'image' ? '' : block.text,
    )
    .join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / 200));
};
