import type { Bucket } from '@google-cloud/storage';
import type { Firestore } from '@google-cloud/firestore';

const COLLECTIONS = ['sellRequests', 'appointments', 'inquiries'] as const;

export async function deleteContactData(
  db: Firestore,
  bucket: Bucket,
  by: { phone: string } | { email: string },
  apply: boolean,
): Promise<Record<(typeof COLLECTIONS)[number], number>> {
  const [field, value] = 'phone' in by ? ['contact.phone', by.phone] : ['contact.email', by.email];
  const found = { sellRequests: 0, appointments: 0, inquiries: 0 };

  for (const collection of COLLECTIONS) {
    const snapshot = await db.collection(collection).where(field, '==', value).get();
    found[collection] = snapshot.size;
    if (!apply) continue;
    for (const doc of snapshot.docs) {
      // Primero las fotos: si algo falla, el registro sigue ahí para reintentar.
      if (collection === 'sellRequests') await bucket.deleteFiles({ prefix: `photos/${doc.id}/` });
      await doc.ref.delete();
    }
  }
  return found;
}
