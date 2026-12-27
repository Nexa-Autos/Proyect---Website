import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { detectType, sanitizePhoto } from '../src/domain/photos';
import { TestModeCalendar, TestModeNotifier } from '../src/notify/test-mode';

describe('fotos', () => {
  const base = () => sharp({ create: { width: 40, height: 20, channels: 3, background: '#0a3a7a' } });

  it('quita los metadatos (ubicación incluida) y aplica la orientación', async () => {
    const original = await base()
      .withExif({ IFD0: { Make: 'Camara' }, IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '12/1 2/1 0/1' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const clean = await sanitizePhoto(original);
    const metadata = await sharp(clean!.content).metadata();
    expect(clean!.type).toBe('image/jpeg');
    expect(metadata.exif).toBeUndefined();
    expect(metadata.orientation).toBeUndefined();
    expect([metadata.width, metadata.height]).toEqual([20, 40]);
  });

  it('mira el contenido, no el nombre', async () => {
    expect(detectType(await base().png().toBuffer())).toBe('image/png');
    expect(await sanitizePhoto(await base().webp().toBuffer())).toBeNull();
    expect(await sanitizePhoto(Buffer.from('<svg onload="alert(1)"/>'))).toBeNull();
    expect(await sanitizePhoto(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01]))).toBeNull();
  });
});

describe('avisos en TEST', () => {
  it('van a la casilla de prueba, nunca al cliente, y marcados', async () => {
    const sent: unknown[] = [];
    await new TestModeNotifier({ send: async (m) => void sent.push(m) }, 'pruebas@example.com').send({
      to: 'cliente@example.com',
      subject: 'Cita',
      body: 'x',
    });
    await new TestModeCalendar({ createTentative: async (e) => void sent.push(e) }).createTentative({
      title: 'Cita',
      date: '2027-01-04',
      slot: 'morning',
      guests: ['cliente@example.com'],
    });
    expect(sent).toEqual([
      { to: 'pruebas@example.com', subject: '[TEST] Cita', body: 'x' },
      { title: '[TEST] Cita', date: '2027-01-04', slot: 'morning', guests: [] },
    ]);
  });
});
