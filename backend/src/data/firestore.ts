import { Firestore, Timestamp } from '@google-cloud/firestore';
import type { Doc, PrivateCollection, PublicCollection, Store, UploadRecord } from './store';

const ALREADY_EXISTS = 6;

/** Las fechas de Firestore salen como texto ISO, igual que en el contrato. */
function plain(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
  }
  return value;
}

export function createFirestore(projectId: string): Firestore {
  return new Firestore({ projectId, ignoreUndefinedProperties: true });
}

export class FirestoreStore implements Store {
  constructor(private readonly db: Firestore) {}

  async list(collection: PublicCollection): Promise<Doc[]> {
    const snapshot = await this.db.collection(collection).get();
    return snapshot.docs.map((doc) => plain(doc.data()) as Doc);
  }

  async get(collection: PublicCollection, id: string): Promise<Doc | null> {
    const doc = await this.db.collection(collection).doc(id).get();
    return doc.exists ? (plain(doc.data()) as Doc) : null;
  }

  async exists(collection: PrivateCollection, id: string): Promise<boolean> {
    return (await this.db.collection(collection).doc(id).get()).exists;
  }

  async create(collection: PrivateCollection, id: string, data: Doc): Promise<boolean> {
    try {
      await this.db.collection(collection).doc(id).create(data);
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === ALREADY_EXISTS) return false;
      throw error;
    }
  }

  async createUpload(id: string, record: UploadRecord): Promise<void> {
    await this.db.collection('uploads').doc(id).create({ ...record });
  }

  async claimUpload(id: string, owner: string): Promise<UploadRecord | null> {
    const ref = this.db.collection('uploads').doc(id);
    return this.db.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      if (!doc.exists) return null;
      const record = doc.data() as UploadRecord;
      if (record.claimedBy !== null && record.claimedBy !== owner) return null;
      transaction.update(ref, { claimedBy: owner });
      return { ...record, claimedBy: owner };
    });
  }
}
