export interface SignedUpload {
  url: string;
  method: 'PUT';
  /** El navegador debe enviar exactamente estos encabezados. */
  headers: Record<string, string>;
  expiresAt: Date;
}

export interface FileStorage {
  signUpload(path: string, contentType: string, maxBytes: number): Promise<SignedUpload>;
  /** null si el archivo no existe. */
  size(path: string): Promise<number | null>;
  read(path: string): Promise<Buffer>;
  write(path: string, content: Buffer, contentType: string): Promise<void>;
  remove(path: string): Promise<void>;
}
