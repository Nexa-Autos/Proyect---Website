import type { PhotoType } from '../domain/photos';

export type Doc = Record<string, unknown>;

export type PublicCollection = 'cars' | 'articles' | 'videos';
export type PrivateCollection = 'sellRequests' | 'appointments' | 'inquiries';

export interface UploadRecord {
  contentType: PhotoType;
  size: number;
  /** id de la solicitud que usa la foto, o null si todavía no la usa ninguna. */
  claimedBy: string | null;
  expireAt: Date;
}

export interface Store {
  list(collection: PublicCollection): Promise<Doc[]>;
  get(collection: PublicCollection, id: string): Promise<Doc | null>;
  exists(collection: PrivateCollection, id: string): Promise<boolean>;
  /** Devuelve false si ya había un documento con ese id. */
  create(collection: PrivateCollection, id: string, data: Doc): Promise<boolean>;
  createUpload(id: string, record: UploadRecord): Promise<void>;
  /** Reserva la foto para una solicitud. null si no existe o ya es de otra. */
  claimUpload(id: string, owner: string): Promise<UploadRecord | null>;
}
