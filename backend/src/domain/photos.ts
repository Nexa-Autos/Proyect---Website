import { MAX_PHOTO_BYTES, type PHOTO_TYPES } from '@nexa/shared';
import sharp from 'sharp';

const MAX_PIXELS = 60_000_000;

export type PhotoType = (typeof PHOTO_TYPES)[number];

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff]);

/** Tipo real según los primeros bytes, sin confiar en el nombre ni en lo declarado. */
export function detectType(content: Buffer): PhotoType | null {
  if (content.subarray(0, PNG.length).equals(PNG)) return 'image/png';
  if (content.subarray(0, JPEG.length).equals(JPEG)) return 'image/jpeg';
  return null;
}

/**
 * Vuelve a codificar la imagen: aplica la orientación y descarta todos los metadatos
 * (ubicación incluida). Devuelve null si no es un JPG o PNG válido.
 */
export async function sanitizePhoto(content: Buffer): Promise<{ content: Buffer; type: PhotoType } | null> {
  const type = detectType(content);
  if (!type || content.length > MAX_PHOTO_BYTES) return null;
  try {
    const image = sharp(content, { limitInputPixels: MAX_PIXELS }).autoOrient();
    const output = type === 'image/png' ? image.png() : image.jpeg({ quality: 88 });
    return { content: await output.toBuffer(), type };
  } catch {
    return null;
  }
}
