/** Carga el contenido de ejemplo de web/content en TEST o en el emulador. Nunca en LIVE. */
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { articleSchema, carSchema, videoSchema } from '@nexa/shared';
import { createFirestore } from '../src/data/firestore';

const { values } = parseArgs({ options: { project: { type: 'string' } } });
const project = values.project ?? process.env.GCP_PROJECT_ID;
if (!project?.endsWith('-test')) {
  console.error('Solo se cargan datos de ejemplo en un proyecto terminado en -test.');
  process.exit(1);
}

const db = createFirestore(project);
const sets = [
  { name: 'cars', schema: carSchema, key: 'code' },
  { name: 'articles', schema: articleSchema, key: 'slug' },
  { name: 'videos', schema: videoSchema, key: 'id' },
] as const;

for (const { name, schema, key } of sets) {
  const file = new URL(`../../web/content/${name}.json`, import.meta.url);
  const items = JSON.parse(await readFile(file, 'utf8')) as unknown[];
  let count = 0;
  for (const item of items) {
    const data = schema.parse(item) as Record<string, unknown>;
    if (data.sample !== true) continue;
    await db.collection(name).doc(String(data[key])).set(data);
    count += 1;
  }
  console.log(`${name}: ${count}`);
}
