/**
 * Borrado a pedido del cliente: solicitudes, citas, consultas y fotos de un celular o correo.
 * Sin --apply solo muestra cuántos registros encontraría.
 */
import { parseArgs } from 'node:util';
import { phoneSchema } from '@nexa/shared';
import { createFirestore } from '../src/data/firestore';
import { createStorage } from '../src/files/gcs';
import { deleteContactData } from '../src/domain/deletion';

const { values } = parseArgs({
  options: {
    project: { type: 'string' },
    bucket: { type: 'string' },
    phone: { type: 'string' },
    email: { type: 'string' },
    apply: { type: 'boolean', default: false },
  },
});

const { project, email, apply } = values;
// Mismo formato con el que se guarda: +51XXXXXXXXX.
const phone = values.phone ? phoneSchema.parse(values.phone) : undefined;
if (!project || (!phone && !email)) {
  console.error('Uso: npm run delete-contact -- --project ID (--phone +51XXXXXXXXX | --email correo) [--apply]');
  process.exit(1);
}

const db = createFirestore(project);
const bucket = createStorage(project, process.env.GCS_EMULATOR_URL).data.bucket(values.bucket ?? `${project}-photos`);
const found = await deleteContactData(db, bucket, phone ? { phone } : { email: email! }, apply);

console.log(found);
if (!apply) console.log('No se borró nada. Repite con --apply para borrar.');
