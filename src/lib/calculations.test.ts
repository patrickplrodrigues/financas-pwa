import { describe, expect, it } from 'vitest';
import seedData from '../data/seedData.json';
import type { AppState } from '../types/finance';
import {
  getAnnualSummary,
  getExtrasEvolutionByKeyword,
  getExtrasKeywordSuggestions,
  getPersonalAnnualTotals,
  getSideLedgerTotal,
  getTripTotals,
} from './calculations';

const seed = seedData as unknown as AppState;

describe('2026 Google Sheet Reconciliation', () => {
  it('matches FINANÇAS CONJUNTAS 2026 annual totals to the exact cent', () => {
    const summary = getAnnualSummary(seed.years[2026]);
    expect(summary.somaPoupancaMensal).toBe(10773.33);
    expect(summary.entradasExtra).toBe(8462.75);
    expect(summary.saidasExtra).toBe(11925.46);
    expect(summary.investimentos).toBe(7300);
    expect(summary.emprestimos).toBe(700);
    expect(summary.poupancaLiquida).toBe(15426.3);
    expect(summary.patrimonioTotal).toBe(23426.3);
  });

  it('matches Sofia 2026 personal sobra and Poupanças mãe ledger', () => {
    const sofia = getPersonalAnnualTotals(seed.years[2026], 'sofia');
    expect(sofia.totalSobra).toBe(8.26);
    const maeLedger = seed.sideLedgers.find((l) => l.id === 'ledger_poupancas_mae')!;
    expect(getSideLedgerTotal(maeLedger)).toBe(700.76);
  });

  it('matches Patrick 2026 personal sobra (Jan-Nov closed months)', () => {
    const patrick = getPersonalAnnualTotals(seed.years[2026], 'patrick');
    // Jan..Nov sum matches 1.57€
    const janToNov = Math.round(
      patrick.monthly.slice(0, 11).reduce((a, m) => a + m.valorAtual, 0) * 100
    ) / 100;
    expect(janToNov).toBe(1.57);
  });

  it('matches NY trip splitter totals', () => {
    const ny = seed.trips.find((t) => t.id === 'trip_ny_2026')!;
    const totals = getTripTotals(ny);
    expect(totals.splitCount).toBe(3);
    expect(totals.total).toBe(3659.76);
    expect(totals.perPerson).toBe(1219.92);
  });

  it('extracts Extras keyword suggestions and filters accent-insensitively across 12 months', () => {
    const suggestions = getExtrasKeywordSuggestions(seed.years[2026], 6);
    expect(suggestions.length).toBeGreaterThan(0);

    const allExtras = getExtrasEvolutionByKeyword(seed.years[2026], '');
    expect(allExtras.monthly).toHaveLength(12);
    expect(allExtras.annualCount).toBeGreaterThan(0);

    const firstTag = suggestions[0];
    const filtered = getExtrasEvolutionByKeyword(seed.years[2026], firstTag.display);
    expect(filtered.annualTotal).toBeGreaterThan(0);
    expect(filtered.annualCount).toBeGreaterThanOrEqual(firstTag.count);
  });
});
