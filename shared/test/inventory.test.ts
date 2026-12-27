import { describe, expect, it } from 'vitest';
import { carFromRow, inventoryStatus, splitExtras, type InventoryRow } from '../src/index.js';

const when = '2026-12-27T00:00:00.000Z';
// Fila inventada: no sale de la hoja real.
const row: InventoryRow = {
  item: '999.0',
  ESTATUS: ' Disponible ',
  MARCA: 'Mercedes Benz',
  MODELO: 'GLA180',
  VERSION: '-',
  KM: '54,075',
  'AÑO FAB.': '2019',
  'AÑO MODELO': '2020',
  CARROCERIA: 'SYV',
  'COLOR EXTERIOR': 'Gris Oscuro Metalico',
  'TRASMISIÓN': 'Automático',
  VELOCIDADES: 'CVT',
  'TRACCIÓN': 'FWD (Delantera)',
  MOTOR: '1.6',
  '# CILINDROS': 'I4',
  INDUCCION: 'TwinTurbo',
  HP: '140',
  COMBUSTIBLE: 'Gasolina/GLP',
  MANTENIMIENTOS: 'Concesionario',
  ADICIONALES: 'Unico dueño, Undercouting, "Selectora 2H, 4H, 4L", "Aros 17""", Camara retroceso',
  'PRECIO PUBLICACION': '26900',
};

describe('inventario', () => {
  it('convierte una fila según las reglas', () => {
    const { car, issues } = carFromRow(row, when);
    expect(issues).toEqual([]);
    expect(car).toMatchObject({
      code: 'NA999',
      slug: 'mercedes-benz-gla-180-2020-na999',
      brand: 'Mercedes-Benz',
      model: 'GLA 180',
      bodyType: 'suv',
      year: 2020,
      yearBuilt: 2019,
      km: 54075,
      priceUsd: 26900,
      gears: 'cvt',
      drivetrain: '4x2',
      drivenWheels: 'fwd',
      fuel: 'lpg_cng',
      engine: '1.6 L I4 biturbo',
      colorExterior: 'Gris oscuro metálico',
      history: ['Único dueño', 'Mantenimientos en concesionario'],
      equipment: ['Undercoating', 'Selectora 2H, 4H, 4L', 'Aros 17', 'Cámara retroceso'],
      sample: false,
    });
    expect(car).not.toHaveProperty('version');
  });

  it('prefiere el precio actualizado', () => {
    expect(carFromRow({ ...row, 'PRECIO ACTUALIZADO': '25,500' }, when).car?.priceUsd).toBe(25500);
  });

  it('omite el auto si falta un dato esencial y el dato si es opcional', () => {
    expect(carFromRow({ ...row, KM: 'por confirmar' }, when).car).toBeNull();
    const partial = carFromRow({ ...row, HP: '?' }, when);
    expect(partial.car).not.toHaveProperty('powerHp');
    expect(partial.issues).toEqual(['HP no se pudo convertir']);
  });

  it('lee las filas de asientos solo si son de 1 a 4', () => {
    expect(carFromRow({ ...row, FILAS: '3' }, when).car?.seatRows).toBe(3);
    expect(carFromRow({ ...row, FILAS: ' 2 Filas ' }, when).car?.seatRows).toBe(2);
    expect(carFromRow({ ...row, FILAS: '1 fila' }, when).car?.seatRows).toBe(1);
    const wrong = carFromRow({ ...row, FILAS: '7' }, when);
    expect(wrong.car).not.toHaveProperty('seatRows');
    expect(wrong.issues).toEqual(['FILAS no se pudo convertir']);
  });

  it('ignora columnas que no están en la lista', () => {
    const extra = { ...row, 'NOMBRE CLIENTE': 'Persona Inventada' } as InventoryRow;
    expect(JSON.stringify(carFromRow(extra, when))).not.toContain('Inventada');
  });

  it('lee el estado', () => {
    expect(inventoryStatus({ ESTATUS: 'RESERVADO ' })).toBe('reserved');
    expect(inventoryStatus({ ESTATUS: 'No disponible' })).toBeNull();
    expect(splitExtras('')).toEqual([]);
  });
});
