import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lerExif } from '../../src/fotos';
import { RAIZ } from './fixture';

const buf = (n: string) => { const b = readFileSync(resolve(RAIZ, 'tests/fixtures', n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

describe('EXIF', () => {
  it('lê data da captura e GPS (sul e oeste negativos)', () => {
    const e = lerExif(buf('exif.jpg'));
    expect(new Date(e.em!).getHours()).toBe(9);
    expect(e.lat).toBeCloseTo(-23.18912, 4);
    expect(e.lng).toBeCloseTo(-45.88412, 4);
  });
  it('foto sem EXIF não quebra', () => {
    expect(lerExif(buf('f0.jpg'))).toEqual({});
    expect(lerExif(new ArrayBuffer(2))).toEqual({});
  });
});
