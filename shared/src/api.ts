import { z } from 'zod';

/**
 * Contrato HTTP /v1.
 * GET /cars, /articles y /videos devuelven un arreglo JSON. /cars excluye los vendidos.
 * GET /cars/:slug sí devuelve vendidos y basta con que coincida el código.
 */
export const API_PREFIX = '/v1';

/** Campo trampa en el cuerpo de los POST; va vacío y el backend lo quita antes de validar. */
export const HONEYPOT_FIELD = 'website';
export const TURNSTILE_HEADER = 'X-Turnstile-Token';

export const PHOTO_TYPES = ['image/jpeg', 'image/png'] as const;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export const uploadRequestSchema = z.strictObject({
  contentType: z.enum(PHOTO_TYPES),
  size: z.int().positive().max(MAX_PHOTO_BYTES),
});

export const uploadResponseSchema = z.strictObject({
  photoId: z.string().min(1),
  url: z.url(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  expiresAt: z.iso.datetime(),
});

export const createdResponseSchema = z.strictObject({ id: z.string().min(1) });

export const errorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

export type UploadRequest = z.infer<typeof uploadRequestSchema>;
export type UploadResponse = z.infer<typeof uploadResponseSchema>;
export type CreatedResponse = z.infer<typeof createdResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
