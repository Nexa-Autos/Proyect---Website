/**
 * Carga en TEST (o en el emulador) el contenido público de web/content: el catálogo del inventario
 * y los ejemplos. Deja cada colección igual que su archivo. Nunca en LIVE.
 */
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { articleSchema, carSchema, videoSchema } from '@nexa/shared';
import { createFirestore } from '../src/data/firestore';

const { values } = parseArgs({ options: { project: { type: 'string' } } });
const project = values.project ?? process.env.GCP_PROJECT_ID;
if (!project?.endsWith('-test')) {
  console.error('Solo se carga contenido en un proyecto terminado en -test.');
  process.exit(1);
}

const db = createFirestore(project);
const sets = [
  { name: 'cars', schema: carSchema, key: 'code', files: ['cars'] },
  { name: 'articles', schema: articleSchema, key: 'slug', files: ['articles-nexa', 'articles'] },
  { name: 'videos', schema: videoSchema, key: 'id', files: ['videos'] },
] as const;

for (const { name, schema, key, files } of sets) {
  const items: unknown[] = [];
  for (const source of files) {
    const file = new URL(`../../web/content/${source}.json`, import.meta.url);
    items.push(...(JSON.parse(await readFile(file, 'utf8')) as unknown[]));
  }
  const docs = items.map((item) => schema.parse(item) as Record<string, unknown>);
  const ids = new Set(docs.map((data) => String(data[key])));
  for (const data of docs) await db.collection(name).doc(String(data[key])).set(data);
  // Lo que ya no está en el archivo (autos retirados o de ejemplo) se quita.
  const stale = (await db.collection(name).listDocuments()).filter((ref) => !ids.has(ref.id));
  for (const ref of stale) await ref.delete();
  console.log(`${name}: ${docs.length} cargados, ${stale.length} retirados`);
}
