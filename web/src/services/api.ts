import {
  API_PREFIX,
  HONEYPOT_FIELD,
  articleSchema,
  carSchema,
  createdResponseSchema,
  uploadResponseSchema,
  videoSchema,
} from '@nexa/shared';
import type { DataService } from './types.ts';

export function createApiService(baseUrl: string): DataService {
  const url = (path: string) => `${baseUrl.replace(/\/+$/, '')}${API_PREFIX}${path}`;

  const getJson = async (path: string): Promise<unknown> => {
    const response = await fetch(url(path));
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Error ${response.status}`);
    return response.json();
  };

  const post = async (path: string, body: object): Promise<unknown> => {
    const response = await fetch(url(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, [HONEYPOT_FIELD]: '' }),
    });
    if (!response.ok) throw new Error(`Error ${response.status}`);
    return response.json();
  };

  const create = async (path: string, body: object): Promise<void> => {
    createdResponseSchema.parse(await post(path, body));
  };

  return {
    getCars: async () => carSchema.array().parse(await getJson('/cars')),
    getCar: async (slug) => {
      const car = await getJson(`/cars/${encodeURIComponent(slug)}`);
      return car ? carSchema.parse(car) : null;
    },
    getArticles: async () => articleSchema.array().parse(await getJson('/articles')),
    getArticle: async (slug) => {
      const article = await getJson(`/articles/${encodeURIComponent(slug)}`);
      return article ? articleSchema.parse(article) : null;
    },
    getVideos: async () => videoSchema.array().parse(await getJson('/videos')),
    createSellRequest: (request) => create('/sell-requests', request),
    createAppointment: (appointment) => create('/appointments', appointment),
    createInquiry: (inquiry) => create('/inquiries', inquiry),
    uploadPhoto: async (file) => {
      const upload = uploadResponseSchema.parse(
        await post('/uploads', { contentType: file.type, size: file.size }),
      );
      const response = await fetch(upload.url, {
        method: upload.method,
        headers: upload.headers,
        body: file,
      });
      if (!response.ok) throw new Error(`Error ${response.status}`);
      return upload.photoId;
    },
  };
}
