import type {
  FiscalYearData,
  LineEntry,
  MonthBudgetData,
  MonthlyIncome,
  PartnerId,
  PersonalMonthData,
  SavingsMovement,
  SideLedger,
  TripSplitter,
} from '../types/finance';
import { round2 } from './format';

export function sumEntries(entries: LineEntry[] | undefined): number {
  if (!entries || entries.length === 0) return 0;
  return round2(entries.reduce((acc, item) => acc + (Number(item.amount) || 0), 0));
}

export function getTotalIncome(inc: MonthlyIncome): number {
  return round2(
    (inc.salarioSofia || 0) +
      (inc.salarioPatrick || 0) +
      (inc.cartaoRefeicaoTrick || 0) +
      (inc.cartaoRefeicaoFi || 0)
  );
}

export function getMealCardsTotal(inc: MonthlyIncome): number {
  return round2((inc.cartaoRefeicaoTrick || 0) + (inc.cartaoRefeicaoFi || 0));
}

export function getCategoryReal(monthData: MonthBudgetData, categoryId: string, isExtras?: boolean): number {
  if (isExtras || categoryId === 'extras') {
    return sumEntries(monthData.extras);
  }
  return sumEntries(monthData.entries[categoryId]);
}

export function getMonthTotals(yearData: FiscalYearData, monthIndex: number) {
  const m = yearData.months[monthIndex];
  const totalEntradas = getTotalIncome(m.incomes);
  let despesaEsperado = 0;
  let despesaReal = 0;

  for (const cat of yearData.categories) {
    const esp = m.esperado[cat.id] || 0;
    const real = getCategoryReal(m, cat.id, cat.isExtras);
    despesaEsperado += esp;
    despesaReal += real;
  }

  despesaEsperado = round2(despesaEsperado);
  despesaReal = round2(despesaReal);

  const poupancaEsperado = round2(totalEntradas - despesaEsperado);
  const poupancaReal = round2(totalEntradas - despesaReal);
  const poupancaEfetiva = m.useEsperadoInAnnualSavings ? poupancaEsperado : poupancaReal;

  return {
    totalEntradas,
    despesaEsperado,
    despesaReal,
    poupancaEsperado,
    poupancaReal,
    poupancaEfetiva,
    variacaoDespesa: round2(despesaReal - despesaEsperado),
  };
}

export function getMovementTotal(mov: SavingsMovement): number {
  return sumEntries(mov.entries);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return round2((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return round2(sorted[mid]);
}

export function getAnnualSummary(yearData: FiscalYearData) {
  const monthlySummaries = yearData.months.map((_, idx) => getMonthTotals(yearData, idx));
  const monthlySavings = monthlySummaries.map((m) => m.poupancaEfetiva);
  const activeMonthlySavings = monthlySavings.filter((_, idx) => {
    const m = yearData.months[idx];
    return getTotalIncome(m.incomes) > 0 || monthlySummaries[idx].despesaReal > 0;
  });

  const somaPoupancaMensal = round2(monthlySavings.reduce((a, b) => a + b, 0));
  const mediaMensal =
    activeMonthlySavings.length > 0
      ? round2(activeMonthlySavings.reduce((a, b) => a + b, 0) / activeMonthlySavings.length)
      : 0;
  const medianaMensal = median(activeMonthlySavings);

  const entradasExtra = round2(
    yearData.savingsMovements
      .filter((m) => m.kind === 'entrada')
      .reduce((acc, m) => acc + getMovementTotal(m), 0)
  );
  const saidasExtra = round2(
    yearData.savingsMovements
      .filter((m) => m.kind === 'saida')
      .reduce((acc, m) => acc + getMovementTotal(m), 0)
  );
  const investimentos = round2(
    yearData.savingsMovements
      .filter((m) => m.kind === 'investimento')
      .reduce((acc, m) => acc + getMovementTotal(m), 0)
  );
  const emprestimos = round2(
    yearData.savingsMovements
      .filter((m) => m.kind === 'emprestimo')
      .reduce((acc, m) => acc + getMovementTotal(m), 0)
  );

  // Exact formula from FINANÇAS CONJUNTAS 2026:
  // TOTAL = SUM(monthlySavings) + poupancaInicial - saidasExtra + entradasExtra - investimentos
  const poupancaLiquida = round2(
    yearData.poupancaInicial + somaPoupancaMensal + entradasExtra - saidasExtra - investimentos
  );

  // TOTAL c/ Mãe e Investimentos = poupancaLiquida + emprestimos + investimentos
  const patrimonioTotal = round2(poupancaLiquida + emprestimos + investimentos);

  const totalEntradasAno = round2(monthlySummaries.reduce((a, m) => a + m.totalEntradas, 0));
  const totalDespesasAno = round2(monthlySummaries.reduce((a, m) => a + m.despesaReal, 0));

  return {
    monthlySummaries,
    monthlySavings,
    somaPoupancaMensal,
    mediaMensal,
    medianaMensal,
    entradasExtra,
    saidasExtra,
    investimentos,
    emprestimos,
    poupancaLiquida,
    patrimonioTotal,
    totalEntradasAno,
    totalDespesasAno,
  };
}

export function getPersonalMonthTotals(pm: PersonalMonthData) {
  const gastoTotal = sumEntries(pm.entries);
  const valorAtual = round2((pm.allowance || 0) - gastoTotal);
  return { gastoTotal, valorAtual };
}

export function getPersonalAnnualTotals(yearData: FiscalYearData, partner: PartnerId) {
  const months = yearData.personal[partner];
  const monthly = months.map((pm) => {
    const { gastoTotal, valorAtual } = getPersonalMonthTotals(pm);
    // If allowance is 0 and no entries, treat sobra as 0
    return {
      month: pm.month,
      allowance: pm.allowance,
      gastoTotal,
      valorAtual,
    };
  });
  const totalAllowance = round2(monthly.reduce((a, m) => a + m.allowance, 0));
  const totalGasto = round2(monthly.reduce((a, m) => a + m.gastoTotal, 0));
  const totalSobra = round2(monthly.reduce((a, m) => a + m.valorAtual, 0));
  return { monthly, totalAllowance, totalGasto, totalSobra };
}

export function getSideLedgerTotal(ledger: SideLedger): number {
  return sumEntries(ledger.entries);
}

export function getTripTotals(trip: TripSplitter) {
  const total = round2(trip.items.reduce((acc, item) => acc + (Number(item.amount) || 0), 0));
  const splitCount = Math.max(1, trip.splitCount || 1);
  const perPerson = round2(total / splitCount);
  return { total, perPerson, splitCount };
}

const EXTRAS_STOP_WORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'para',
  'com',
  'por',
  'um',
  'uma',
  'uns',
  'umas',
  'ao',
  'aos',
  'extra',
  'extras',
]);

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export interface ExtrasKeywordSuggestion {
  keyword: string;
  display: string;
  total: number;
  count: number;
}

export function getExtrasKeywordSuggestions(
  yearData: FiscalYearData,
  limit = 8
): ExtrasKeywordSuggestion[] {
  const buckets = new Map<string, { display: string; total: number; count: number }>();

  for (const month of yearData.months) {
    for (const entry of month.extras) {
      const tokens = entry.label
        .split(/[\s,;/\-()+]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 3);
      const seenInEntry = new Set<string>();
      for (const rawToken of tokens) {
        const norm = normalizeText(rawToken);
        if (norm.length < 3 || EXTRAS_STOP_WORDS.has(norm) || /^\d+$/.test(norm)) continue;
        if (seenInEntry.has(norm)) continue;
        seenInEntry.add(norm);
        const existing = buckets.get(norm);
        if (existing) {
          existing.total = round2(existing.total + (Number(entry.amount) || 0));
          existing.count += 1;
        } else {
          const display = rawToken.charAt(0).toUpperCase() + rawToken.slice(1).toLowerCase();
          buckets.set(norm, {
            display,
            total: round2(Number(entry.amount) || 0),
            count: 1,
          });
        }
      }
    }
  }

  return Array.from(buckets.entries())
    .filter(([, b]) => b.total > 0)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, limit)
    .map(([keyword, b]) => ({
      keyword,
      display: b.display,
      total: b.total,
      count: b.count,
    }));
}

export interface ExtrasEvolutionResult {
  monthly: { month: number; total: number; count: number }[];
  annualTotal: number;
  annualCount: number;
  activeMonthsAvg: number;
}

export function getExtrasEvolutionByKeyword(
  yearData: FiscalYearData,
  query: string
): ExtrasEvolutionResult {
  const terms = query
    .split(',')
    .map((t) => normalizeText(t))
    .filter(Boolean);

  const monthly = yearData.months.map((m, idx) => {
    const matched =
      terms.length === 0
        ? m.extras
        : m.extras.filter((e) => {
            const normLabel = normalizeText(e.label);
            return terms.some((term) => normLabel.includes(term));
          });
    return {
      month: idx,
      total: sumEntries(matched),
      count: matched.length,
    };
  });

  const annualTotal = round2(monthly.reduce((acc, m) => acc + m.total, 0));
  const annualCount = monthly.reduce((acc, m) => acc + m.count, 0);
  const activeMonths = monthly.filter((m) => m.count > 0);
  const activeMonthsAvg =
    activeMonths.length > 0 ? round2(annualTotal / activeMonths.length) : 0;

  return { monthly, annualTotal, annualCount, activeMonthsAvg };
}
