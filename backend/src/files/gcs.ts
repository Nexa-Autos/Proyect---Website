import { generateKeyPairSync } from 'node:crypto';
import { Storage, type Bucket } from '@google-cloud/storage';
import { OAuth2Client } from 'google-auth-library';
import type { FileStorage, SignedUpload } from './storage';

const UPLOAD_MINUTES = 10;

export interface Clients {
  /** Lee, escribe y borra. */
  data: Storage;
  /** Firma los enlaces de subida. */
  signer: Storage;
}

/**
 * En Cloud Run firma con la cuenta del servicio, sin claves descargadas.
 * Con emulador no se autentica nada y firma con una clave desechable que solo existe en memoria.
 */
export function createStorage(projectId: string, emulatorUrl?: string): Clients {
  if (!emulatorUrl) {
    const storage = new Storage({ projectId });
    return { data: storage, signer: storage };
  }
  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  const local = { projectId, apiEndpoint: emulatorUrl };
  // Un token de mentira: así la biblioteca no intenta iniciar sesión en Google.
  const anonymous = new OAuth2Client();
  anonymous.setCredentials({ access_token: 'local' });
  return {
    data: new Storage({ ...local, authClient: anonymous }),
    signer: new Storage({ ...local, credentials: { client_email: 'local@demo.invalid', private_key: privateKey } }),
  };
}

export class GcsStorage implements FileStorage {
  private readonly bucket: Bucket;
  private readonly signing: Bucket;

  constructor(clients: Clients, bucketName: string) {
    this.bucket = clients.data.bucket(bucketName);
    this.signing = clients.signer.bucket(bucketName);
  }

  async signUpload(path: string, contentType: string, maxBytes: number): Promise<SignedUpload> {
    const expiresAt = new Date(Date.now() + UPLOAD_MINUTES * 60_000);
    const limits = {
      'x-goog-content-length-range': `1,${maxBytes}`,
      // Impide sustituir un archivo ya subido con el mismo enlace.
      'x-goog-if-generation-match': '0',
    };
    const [url] = await this.signing.file(path).getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: expiresAt,
      contentType,
      extensionHeaders: limits,
    });
    return { url, method: 'PUT', headers: { 'content-type': contentType, ...limits }, expiresAt };
  }

  async size(path: string): Promise<number | null> {
    const file = this.bucket.file(path);
    const [found] = await file.exists();
    if (!found) return null;
    const [metadata] = await file.getMetadata();
    return Number(metadata.size);
  }

  async read(path: string): Promise<Buffer> {
    const [content] = await this.bucket.file(path).download();
    return content;
  }

  async write(path: string, content: Buffer, contentType: string): Promise<void> {
    await this.bucket.file(path).save(content, { contentType, resumable: false });
  }

  async remove(path: string): Promise<void> {
    await this.bucket.file(path).delete({ ignoreNotFound: true });
  }
}
