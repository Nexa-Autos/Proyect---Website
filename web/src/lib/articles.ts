import type { Article } from '@nexa/shared';

/** El destacado más reciente primero; el resto, por fecha. */
export const featuredFirst = (articles: Article[]): Article[] => {
  const featured = articles.find((article) => article.featured) ?? articles[0];
  return featured ? [featured, ...articles.filter((article) => article !== featured)] : [];
};
