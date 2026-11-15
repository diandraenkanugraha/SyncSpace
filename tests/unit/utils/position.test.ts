/**
 * Unit test fungsi murni posisi (M4).
 * computePlacement, renumberPositions, positionAtEnd.
 */

import { describe, it, expect } from 'vitest';
import { positionAtEnd, computePlacement, renumberPositions } from '@/lib/utils/position';

describe('positionAtEnd', () => {
  it('kolom kosong -> 1000', () => {
    expect(positionAtEnd([])).toBe(1000);
  });

  it('maksimum + 1000', () => {
    expect(positionAtEnd([1000, 3000, 2000])).toBe(4000);
    expect(positionAtEnd([500, 1500])).toBe(2500);
  });

  it('tidak memutasi input', () => {
    const arr = [1000, 2000];
    positionAtEnd(arr);
    expect(arr).toEqual([1000, 2000]);
  });
});

describe('computePlacement', () => {
  const POSITION_STEP = 1000;
  const MIN_POSITION_GAP = 0.001;

  it('kolom kosong -> 1000, renumber=false', () => {
    const r = computePlacement([], 0);
    expect(r.position).toBe(POSITION_STEP);
    expect(r.renumber).toBe(false);
  });

  it('kolom kosong, index berlebih -> tetap 1000', () => {
    const r = computePlacement([], 5);
    expect(r.position).toBe(POSITION_STEP);
    expect(r.renumber).toBe(false);
  });

  it('index negatif dijepit ke 0', () => {
    const r = computePlacement([2000, 3000], -1);
    expect(r.position).toBe(1000); // 2000/2
    expect(r.renumber).toBe(false);
  });

  it('index berlebih dijepit ke panjang array', () => {
    const r = computePlacement([2000, 3000], 10);
    expect(r.position).toBe(4000); // 3000 + 1000
    expect(r.renumber).toBe(false);
  });

  it('index 0 di atas elemen pertama', () => {
    const r = computePlacement([2000, 3000], 0);
    expect(r.position).toBe(1000); // 2000/2
    expect(r.renumber).toBe(false);
  });

  it('index 0 dengan elemen pertama sangat kecil -> renumber=true', () => {
    const r = computePlacement([0.0005, 2000], 0);
    expect(r.position).toBe(0.00025);
    expect(r.renumber).toBe(true);
  });

  it('index di ujung (panjang array)', () => {
    const r = computePlacement([1000, 2000, 3000], 3);
    expect(r.position).toBe(4000); // 3000 + 1000
    expect(r.renumber).toBe(false);
  });

  it('index tengah: (a+b)/2', () => {
    const r = computePlacement([1000, 3000], 1);
    expect(r.position).toBe(2000);
    expect(r.renumber).toBe(false);
  });

  it('index tengah dengan celah sangat kecil -> renumber=true', () => {
    const r = computePlacement([1000, 1000.0005], 1);
    expect(r.position).toBe(1000.00025);
    expect(r.renumber).toBe(true);
  });

  it('posisi pecahan dipertahankan', () => {
    const r = computePlacement([1000.5, 2000.75], 1);
    expect(r.position).toBe(1500.625);
    expect(r.renumber).toBe(false);
  });

  it('tidak memutasi input array', () => {
    const arr = [2000, 3000];
    computePlacement(arr, 1);
    expect(arr).toEqual([2000, 3000]);
  });

  it('index 0 dengan a=0 (anggap a=0): b < MIN_POSITION_GAP -> renumber=true', () => {
    // b = 0.0005 < 0.001 -> renumber=true
    const r = computePlacement([0.0005, 2000], 0);
    expect(r.position).toBe(0.00025);
    expect(r.renumber).toBe(true);
  });

  it('index 0 dengan b >= MIN_POSITION_GAP -> renumber=false', () => {
    // b = 0.001 === MIN_POSITION_GAP -> renumber=false (karena < bukan <=)
    const r = computePlacement([0.001, 2000], 0);
    expect(r.position).toBe(0.0005);
    expect(r.renumber).toBe(false);
  });

  it('celah persis MIN_POSITION_GAP -> renumber=false (floating point safe)', () => {
    // Gunakan nilai yang pasti 0.001 di JS: 1000 + 0.001 = 1000.001 tapi floating point
    // Lebih aman: gunakan integer * MIN_POSITION_GAP
    const a = 1000;
    const b = a + MIN_POSITION_GAP; // 1000.001 tapi pasti presisi
    const r = computePlacement([a, b], 1);
    expect(r.renumber).toBe(false);
  });

  it('celah sedikit di bawah MIN_POSITION_GAP -> renumber=true', () => {
    const a = 1000;
    const b = a + MIN_POSITION_GAP / 2; // 1000.0005
    const r = computePlacement([a, b], 1);
    expect(r.renumber).toBe(true);
  });
});

describe('renumberPositions', () => {
  it('hasil berurutan naik: 1000, 2000, 3000...', () => {
    const result = renumberPositions(['a', 'b', 'c']);
    expect(result).toEqual([
      { id: 'a', position: 1000 },
      { id: 'b', position: 2000 },
      { id: 'c', position: 3000 },
    ]);
  });

  it('array kosong -> array kosong', () => {
    expect(renumberPositions([])).toEqual([]);
  });

  it('satu elemen -> 1000', () => {
    expect(renumberPositions(['x'])).toEqual([{ id: 'x', position: 1000 }]);
  });

  it('tidak memutasi input array', () => {
    const arr = ['a', 'b'];
    renumberPositions(arr);
    expect(arr).toEqual(['a', 'b']);
  });

  it('mengembalikan array baru (bukan referensi sama)', () => {
    const arr = ['a', 'b'];
    const result = renumberPositions(arr);
    expect(result).not.toBe(arr);
  });
});