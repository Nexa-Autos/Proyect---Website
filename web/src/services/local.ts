import {
  appointmentSchema,
  articleSchema,
  carSchema,
  codeFromSlug,
  inquirySchema,
  itemOfCode,
  sellRequestSchema,
  videoSchema,
} from '@nexa/shared';
import realArticlesJson from '../../content/articles-nexa.json';
import sampleArticlesJson from '../../content/articles.json';
import carsJson from '../../content/cars.json';
import realVideosJson from '../../content/videos-nexa.json';
import sampleVideosJson from '../../content/videos.json';
import { IS_TEST } from '../env.ts';
import type { DataService } from './types.ts';

const publishable = <T extends { sample: boolean }>(items: T[]): T[] =>
  IS_TEST ? items : items.filter((item) => !item.sample);

const newestFirst = <T extends { publishedAt: string }>(a: T, b: T): number =>
  b.publishedAt.localeCompare(a.publishedAt);

const cars = () =>
  publishable(carSchema.array().parse(carsJson)).sort((a, b) => itemOfCode(b.code) - itemOfCode(a.code));
/** Los artículos reales van antes que los de ejemplo, que tienen su propio archivo. */
const articles = () =>
  publishable(articleSchema.array().parse([...realArticlesJson, ...sampleArticlesJson])).sort(
    (a, b) => Number(a.sample) - Number(b.sample) || newestFirst(a, b),
  );
/** Con al menos un video real, los de ejemplo se retiran. */
const videos = () => {
  const all = publishable(videoSchema.array().parse([...realVideosJson, ...sampleVideosJson]));
  const real = all.filter((video) => !video.sample);
  return (real.length > 0 ? real : all).sort(newestFirst);
};

/** En TEST valida y simula; en LIVE nunca se simula un envío. */
const simulate = async (validate: () => unknown): Promise<void> => {
  if (import.meta.env.VITE_ENV === 'live') throw new Error('No hay envío disponible.');
  validate();
  await new Promise((resolve) => setTimeout(resolve, 500));
};

export const localService: DataService = {
  getCars: async () => cars().filter((car) => car.status !== 'sold'),
  getCar: async (slug) => {
    const code = codeFromSlug(slug);
    return cars().find((car) => car.code === code) ?? null;
  },
  getArticles: async () => articles(),
  getArticle: async (slug) => articles().find((article) => article.slug === slug) ?? null,
  getVideos: async () => videos(),
  createSellRequest: (request) => simulate(() => sellRequestSchema.parse(request)),
  createAppointment: (appointment) => simulate(() => appointmentSchema.parse(appointment)),
  createInquiry: (inquiry) => simulate(() => inquirySchema.parse(inquiry)),
  uploadPhoto: async (file) => `local-${file.name}`,
};
