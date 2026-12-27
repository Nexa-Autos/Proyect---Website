// Deja una foto lista para la web: orientada, en sRGB, sin metadatos y en WebP de 1400 y 700 px.
import sharp from 'sharp';

const QUALITY = 78;
const LIMIT = 250 * 1024;

/** Color del borde de un rectángulo, para taparlo sin que llame la atención. */
async function surrounding(image, { width, height }, box) {
  const margin = Math.max(4, Math.round(box.height * 0.35));
  const left = Math.max(0, box.left - margin);
  const top = Math.max(0, box.top - margin);
  const area = {
    left,
    top,
    width: Math.min(width - left, box.width + 2 * margin),
    height: Math.min(height - top, box.height + 2 * margin),
  };
  const data = await sharp(image, { raw: { width, height, channels: 3 } }).extract(area).raw().toBuffer();
  const channels = [[], [], []];
  for (let y = 0; y < area.height; y++) {
    for (let x = 0; x < area.width; x++) {
      const inside =
        x + left >= box.left && x + left < box.left + box.width && y + top >= box.top && y + top < box.top + box.height;
      if (!inside) channels.forEach((list, c) => list.push(data[(y * area.width + x) * 3 + c]));
    }
  }
  const [r, g, b] = channels.map((list) => list.sort((a, z) => a - z)[list.length >> 1] ?? 128);
  return { r, g, b };
}

/** cover: rectángulos [x, y, ancho, alto] en fracciones de la foto, para placas o personas. */
export async function convertPhoto(file, cover = []) {
  // sharp pasa a sRGB con el perfil de la foto y no copia metadatos.
  const { data, info } = await sharp(file).rotate().toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const size = { width: info.width, height: info.height };
  const raw = { raw: { ...size, channels: 3 } };
  const patches = [];
  for (const [x, y, w, h] of cover) {
    const box = {
      left: Math.round(x * size.width),
      top: Math.round(y * size.height),
      width: Math.min(Math.round(w * size.width), size.width - Math.round(x * size.width)),
      height: Math.min(Math.round(h * size.height), size.height - Math.round(y * size.height)),
    };
    const background = await surrounding(data, size, box);
    patches.push({
      input: { create: { width: box.width, height: box.height, channels: 3, background } },
      left: box.left,
      top: box.top,
    });
  }
  const clean = patches.length ? await sharp(data, raw).composite(patches).removeAlpha().raw().toBuffer() : data;

  const encode = async (width, quality) =>
    sharp(clean, raw).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer({ resolveWithObject: true });
  let large = await encode(1400, QUALITY);
  for (let quality = QUALITY - 6; large.data.length > LIMIT && quality >= 60; quality -= 6) {
    large = await encode(1400, quality);
  }
  // Con mucho detalle (césped, hojas) bajar la calidad no basta: se reduce el ancho.
  for (let width = 1200; large.data.length > LIMIT && width >= 800; width -= 200) {
    large = await encode(width, 66);
  }
  const small = await encode(700, QUALITY);
  return { large: large.data, small: small.data, width: large.info.width, height: large.info.height };
}
