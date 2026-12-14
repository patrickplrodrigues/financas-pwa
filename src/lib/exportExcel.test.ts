import { describe, expect, it } from 'vitest';
import seedData from '../data/seedData.json';
import type { AppState } from '../types/finance';
import { buildWorkbookForYear } from './exportExcel';

const seed = seedData as unknown as AppState;

describe('buildWorkbookForYear', () => {
  it('generates all expected worksheet tabs for 2026', () => {
    const wb = buildWorkbookForYear(seed, 2026);
    expect(wb.SheetNames).toEqual([
      'Conjuntas 2026',
      'Poupança 2026',
      'Patrick 2026',
      'Sofia 2026',
      'Cofres e Viagens',
    ]);
  });
});
