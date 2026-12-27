import { z } from 'zod';

const list = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()).filter(Boolean))
  .pipe(z.array(z.url()).min(1));

const schema = z
  .object({
    APP_ENV: z.enum(['test', 'live']),
    GCP_PROJECT_ID: z.string().min(1),
    ALLOWED_ORIGINS: list,
    PHOTOS_BUCKET: z.string().min(1),
    RETENTION_DAYS: z.coerce.number().int().min(1),
    /** En TEST todo aviso va a esta casilla, nunca al cliente. */
    TEST_NOTIFY_EMAIL: z.email().optional(),
    /** En LIVE, grupo del equipo que recibe los avisos. */
    TEAM_NOTIFY_EMAIL: z.email().optional(),
    TURNSTILE_ENABLED: z.enum(['true', 'false']).default('false'),
    TURNSTILE_SECRET: z.string().min(1).optional(),
    RATE_LIMIT_READS: z.coerce.number().int().min(1).default(120),
    RATE_LIMIT_FORMS: z.coerce.number().int().min(1).default(10),
    RATE_LIMIT_UPLOADS: z.coerce.number().int().min(1).default(30),
    PORT: z.coerce.number().int().default(8080),
    FIRESTORE_EMULATOR_HOST: z.string().optional(),
    GCS_EMULATOR_URL: z.url().optional(),
    /** Cloud Run la define sola. */
    K_SERVICE: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const project = env.GCP_PROJECT_ID;

    if (!project.endsWith(`-${env.APP_ENV}`)) {
      fail('GCP_PROJECT_ID', `el proyecto de ${env.APP_ENV} debe terminar en -${env.APP_ENV}`);
    }
    if (env.K_SERVICE) {
      if (project.startsWith('demo-')) fail('GCP_PROJECT_ID', 'un proyecto demo- no puede correr en la nube');
      if (env.FIRESTORE_EMULATOR_HOST) fail('FIRESTORE_EMULATOR_HOST', 'no se admiten emuladores en la nube');
      if (env.GCS_EMULATOR_URL) fail('GCS_EMULATOR_URL', 'no se admiten emuladores en la nube');
    } else {
      // Fuera de Cloud Run solo se trabaja con emuladores, para no tocar datos reales.
      if (!project.startsWith('demo-')) fail('GCP_PROJECT_ID', 'en local el proyecto debe empezar con demo-');
      if (!env.FIRESTORE_EMULATOR_HOST) fail('FIRESTORE_EMULATOR_HOST', 'falta el emulador de Firestore');
      if (!env.GCS_EMULATOR_URL) fail('GCS_EMULATOR_URL', 'falta el emulador de Storage');
    }
    if (env.APP_ENV === 'test' && !env.TEST_NOTIFY_EMAIL) fail('TEST_NOTIFY_EMAIL', 'obligatorio en TEST');
    if (env.APP_ENV === 'live' && !env.TEAM_NOTIFY_EMAIL) fail('TEAM_NOTIFY_EMAIL', 'obligatorio en LIVE');
    if (env.TURNSTILE_ENABLED === 'true' && !env.TURNSTILE_SECRET) {
      fail('TURNSTILE_SECRET', 'obligatorio si Turnstile está activo');
    }
  });

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Solo nombres de variables y motivo: nunca sus valores.
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Configuración inválida. ${issues.join('; ')}`);
  }
  return result.data;
}

/** Confirma que el proyecto configurado es el proyecto donde realmente corre el servicio. */
export async function assertRunningProject(config: Config, fetcher: typeof fetch = fetch): Promise<void> {
  if (!config.K_SERVICE) return;
  const response = await fetcher('http://metadata.google.internal/computeMetadata/v1/project/project-id', {
    headers: { 'Metadata-Flavor': 'Google' },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('No se pudo confirmar el proyecto de Google Cloud');
  if ((await response.text()).trim() !== config.GCP_PROJECT_ID) {
    throw new Error('El entorno configurado no corresponde al proyecto donde corre el servicio');
  }
}
