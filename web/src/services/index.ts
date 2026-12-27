import { API_URL, IS_TEST } from '../env.ts';
import { siteConfig } from '../site.config.ts';
import { createApiService } from './api.ts';
import { localService } from './local.ts';
import type { DataService } from './types.ts';

/** Las páginas solo importan de aquí y no saben cuál implementación está activa. */
export const data: DataService = API_URL ? createApiService(API_URL) : localService;

/**
 * Qué hace un formulario al enviar:
 * api: envía de verdad · simulate: TEST sin backend · whatsapp: LIVE sin backend ·
 * hidden: LIVE sin backend ni número, el formulario no se muestra.
 */
export type SubmitMode = 'api' | 'simulate' | 'whatsapp' | 'hidden';

export const submitMode: SubmitMode = API_URL
  ? 'api'
  : IS_TEST
    ? 'simulate'
    : siteConfig.whatsapp
      ? 'whatsapp'
      : 'hidden';

export type { DataService };
