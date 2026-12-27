// Une LIVE (raíz) y TEST (/test/) en un solo sitio de GitHub Pages.
// Uso: node assemble-pages.mjs --test <dist TEST> --out <carpeta> --base </Repo/> [--live <dist LIVE>]
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    test: { type: 'string' },
    live: { type: 'string' },
    out: { type: 'string' },
    base: { type: 'string' },
  },
});
if (!values.test || !values.out || !values.base) throw new Error('Faltan --test, --out o --base');
if (!/^\/(?:[\w.-]+\/)*$/.test(values.base)) throw new Error('--base debe ser una ruta como /Repo/');

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(values.out);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

if (values.live) {
  await cp(values.live, out, { recursive: true });
} else {
  // main aún no tiene web: página neutra.
  const page = await readFile(path.join(web, 'placeholder/index.html'), 'utf8');
  const html = page.replaceAll('{{BASE}}', values.base);
  await writeFile(path.join(out, 'index.html'), html);
  await writeFile(path.join(out, '404.html'), html);
  await cp(path.join(web, 'placeholder/preparacion.css'), path.join(out, 'preparacion.css'));
  await cp(path.join(web, 'src/assets/nexa-logo-blanco.png'), path.join(out, 'logo.png'));
}
await cp(values.test, path.join(out, 'test'), { recursive: true });

// Pages usa un único 404 para todo el sitio: las rutas desconocidas de TEST vuelven a TEST.
const testBase = `${values.base}test/`;
await writeFile(
  path.join(out, 'ruta-test.js'),
  `(function(){var b=${JSON.stringify(testBase)};if(location.pathname.indexOf(b)===0){location.replace(b+'?ruta='+encodeURIComponent(location.pathname.slice(b.length)))}})();\n`,
);
const notFound = await readFile(path.join(out, '404.html'), 'utf8');
await writeFile(
  path.join(out, '404.html'),
  notFound.replace('</title>', `</title>\n    <script src="${values.base}ruta-test.js"></script>`),
);
