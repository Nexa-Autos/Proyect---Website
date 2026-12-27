import { buildApp } from './app';
import { assertRunningProject, loadConfig } from './config';
import { createFirestore, FirestoreStore } from './data/firestore';
import { createStorage, GcsStorage } from './files/gcs';
import { noCaptcha, TurnstileCaptcha } from './http/captcha';
import { ConsoleCalendar, ConsoleNotifier } from './notify/console';
import { TestModeCalendar, TestModeNotifier } from './notify/test-mode';

const config = loadConfig(process.env);
await assertRunningProject(config);

const isTest = config.APP_ENV === 'test';
const notifier = new ConsoleNotifier();
const calendar = new ConsoleCalendar();

const app = await buildApp(
  {
    config,
    store: new FirestoreStore(createFirestore(config.GCP_PROJECT_ID)),
    storage: new GcsStorage(createStorage(config.GCP_PROJECT_ID, config.GCS_EMULATOR_URL), config.PHOTOS_BUCKET),
    notifier: isTest ? new TestModeNotifier(notifier, config.TEST_NOTIFY_EMAIL!) : notifier,
    calendar: isTest ? new TestModeCalendar(calendar) : calendar,
    captcha: config.TURNSTILE_ENABLED === 'true' ? new TurnstileCaptcha(config.TURNSTILE_SECRET!) : noCaptcha,
    now: () => new Date(),
  },
  // Formato que entiende el registro de Google Cloud.
  { base: null, messageKey: 'message', formatters: { level: (label) => ({ severity: label.toUpperCase() }) } },
);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => process.exit(0)));
}

await app.listen({ host: '0.0.0.0', port: config.PORT });
