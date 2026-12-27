export const localEnv = {
  APP_ENV: 'test',
  GCP_PROJECT_ID: 'demo-nexa-test',
  ALLOWED_ORIGINS: 'http://localhost:5173',
  PHOTOS_BUCKET: 'demo-nexa-test-photos',
  RETENTION_DAYS: '90',
  TEST_NOTIFY_EMAIL: 'pruebas@example.com',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8085',
  GCS_EMULATOR_URL: 'http://localhost:4443',
} satisfies NodeJS.ProcessEnv;
