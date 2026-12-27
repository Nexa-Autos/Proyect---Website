import { describe, expect, it } from 'vitest';
import { assertRunningProject, loadConfig } from '../src/config';
import { localEnv } from './env';

const cloud = {
  ...localEnv,
  GCP_PROJECT_ID: 'nexa-ejemplo-test',
  FIRESTORE_EMULATOR_HOST: undefined,
  GCS_EMULATOR_URL: undefined,
  K_SERVICE: 'nexa-api',
};

describe('configuración', () => {
  it('acepta local con emuladores y la nube con proyecto real', () => {
    expect(loadConfig(localEnv).APP_ENV).toBe('test');
    expect(loadConfig(cloud).GCP_PROJECT_ID).toBe('nexa-ejemplo-test');
  });

  it.each([
    ['falta una variable', { ...localEnv, PHOTOS_BUCKET: undefined }],
    ['TEST apuntando al proyecto LIVE', { ...cloud, GCP_PROJECT_ID: 'nexa-ejemplo-live' }],
    ['LIVE apuntando al proyecto TEST', { ...cloud, APP_ENV: 'live', TEAM_NOTIFY_EMAIL: 'a@example.com' }],
    ['local contra un proyecto real', { ...localEnv, GCP_PROJECT_ID: 'nexa-ejemplo-test' }],
    ['local sin emulador', { ...localEnv, FIRESTORE_EMULATOR_HOST: undefined }],
    ['emulador en la nube', { ...cloud, GCS_EMULATOR_URL: 'http://localhost:4443' }],
    ['CORS abierto', { ...localEnv, ALLOWED_ORIGINS: '*' }],
    ['TEST sin casilla de prueba', { ...localEnv, TEST_NOTIFY_EMAIL: undefined }],
  ])('no arranca si %s', (_case, env) => {
    expect(() => loadConfig(env)).toThrow(/Configuración inválida/);
  });

  it('el error no repite los valores', () => {
    expect(() => loadConfig({ ...localEnv, TEST_NOTIFY_EMAIL: 'no-es-correo' })).toThrow(
      expect.not.stringContaining('no-es-correo'),
    );
  });

  it('comprueba contra Google el proyecto donde corre', async () => {
    const answers = (project: string) => (async () => new Response(project)) as typeof fetch;
    await expect(assertRunningProject(loadConfig(cloud), answers('nexa-ejemplo-test'))).resolves.toBeUndefined();
    await expect(assertRunningProject(loadConfig(cloud), answers('otro-proyecto-test'))).rejects.toThrow(
      /no corresponde/,
    );
  });
});
