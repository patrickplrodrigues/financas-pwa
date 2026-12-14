import * as XLSX from 'xlsx';
import type { AppState, FiscalYearData } from '../types/finance';
import {
  getAnnualSummary,
  getCategoryReal,
  getMonthTotals,
  getMovementTotal,
  getPersonalAnnualTotals,
  getSideLedgerTotal,
  getTripTotals,
} from './calculations';
import { MONTHS_PT } from './format';

export function buildWorkbookForYear(state: AppState, year: number): XLSX.WorkBook {
  const y: FiscalYearData = state.years[year];
  const wb = XLSX.utils.book_new();
  const summary = getAnnualSummary(y);

  // 1. FINANÇAS CONJUNTAS
  const conjRows: (string | number)[][] = [];
  conjRows.push([`FINANÇAS CONJUNTAS ${year}`]);
  conjRows.push([]);
  conjRows.push(['ENTRADAS', ...MONTHS_PT]);
  conjRows.push(['Salário Sofia', ...y.months.map((m) => m.incomes.salarioSofia)]);
  conjRows.push(['Salário Patrick', ...y.months.map((m) => m.incomes.salarioPatrick)]);
  conjRows.push(['Cartão Refeição Trick', ...y.months.map((m) => m.incomes.cartaoRefeicaoTrick)]);
  conjRows.push(['Cartão Refeição Fi', ...y.months.map((m) => m.incomes.cartaoRefeicaoFi)]);
  conjRows.push(['TOTAL ENTRADAS', ...summary.monthlySummaries.map((m) => m.totalEntradas)]);
  conjRows.push([]);

  const monthHeader: string[] = ['DESPESAS'];
  const subHeader: string[] = [''];
  MONTHS_PT.forEach((mName) => {
    monthHeader.push(mName, '');
    subHeader.push('Esperado', 'Real');
  });
  conjRows.push(monthHeader);
  conjRows.push(subHeader);

  for (const cat of y.categories) {
    const row: (string | number)[] = [cat.name];
    for (let m = 0; m < 12; m++) {
      row.push(y.months[m].esperado[cat.id] || 0);
      row.push(getCategoryReal(y.months[m], cat.id, cat.isExtras));
    }
    conjRows.push(row);
  }

  const totalDespRow: (string | number)[] = ['DESPESA TOTAL'];
  const poupRow: (string | number)[] = ['POUPANÇA'];
  summary.monthlySummaries.forEach((ms) => {
    totalDespRow.push(ms.despesaEsperado, ms.despesaReal);
    poupRow.push(ms.poupancaEsperado, ms.poupancaReal);
  });
  conjRows.push(totalDespRow);
  conjRows.push(poupRow);

  const wsConj = XLSX.utils.aoa_to_sheet(conjRows);
  XLSX.utils.book_append_sheet(wb, wsConj, `Conjuntas ${year}`);

  // 2. POUPANÇA
  const poupRows: (string | number)[][] = [
    [`POUPANÇA ${year}`],
    ['Poupança Inicial', y.poupancaInicial],
    ['Soma Poupança Mensal', summary.somaPoupancaMensal],
    ['Entradas Extraordinárias', summary.entradasExtra],
    ['Saídas Extraordinárias', summary.saidasExtra],
    ['Investimentos', summary.investimentos],
    ['Empréstimos', summary.emprestimos],
    ['POUPANÇA LÍQUIDA', summary.poupancaLiquida],
    ['PATRIMÓNIO TOTAL', summary.patrimonioTotal],
    [],
    ['TIPO', 'DESCRIÇÃO', 'TOTAL (€)'],
    ...y.savingsMovements.map((m) => [m.kind.toUpperCase(), m.label, getMovementTotal(m)]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(poupRows), `Poupança ${year}`);

  // 3. PATRICK & SOFIA
  for (const partner of ['patrick', 'sofia'] as const) {
    const label = partner === 'patrick' ? 'Patrick' : 'Sofia';
    const totals = getPersonalAnnualTotals(y, partner);
    const pRows: (string | number)[][] = [
      [`FINANÇAS ${label.toUpperCase()} ${year}`],
      ['Mês', 'Valor Mensal (€)', 'Gasto Total (€)', 'Sobra (€)'],
      ...totals.monthly.map((pm) => [MONTHS_PT[pm.month], pm.allowance, pm.gastoTotal, pm.valorAtual]),
      ['TOTAL', totals.totalAllowance, totals.totalGasto, totals.totalSobra],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pRows), `${label} ${year}`);
  }

  // 4. COFRES & VIAGENS
  const extrasRows: (string | number)[][] = [['COFRES / CONTAS TERCEIROS']];
  for (const ledger of state.sideLedgers) {
    extrasRows.push([ledger.name, getSideLedgerTotal(ledger)]);
    for (const e of ledger.entries) {
      extrasRows.push(['', e.label, e.date || '', e.amount]);
    }
    extrasRows.push([]);
  }
  extrasRows.push(['VIAGENS & EVENTOS']);
  for (const trip of state.trips) {
    const tt = getTripTotals(trip);
    extrasRows.push([trip.name, `Total: ${tt.total} €`, `÷${tt.splitCount}: ${tt.perPerson} €/pessoa`]);
    for (const item of trip.items) {
      extrasRows.push(['', item.description, item.amount, item.note || '']);
    }
    extrasRows.push([]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(extrasRows), 'Cofres e Viagens');

  return wb;
}

export function exportYearToXlsx(state: AppState, year: number): void {
  const wb = buildWorkbookForYear(state, year);
  XLSX.writeFile(wb, `Financas_${year}_Patrick_Sofia.xlsx`);
}

export function exportYearToCsv(state: AppState, year: number): void {
  const y = state.years[year];
  const lines: string[] = ['Mes,Entradas,Despesa_Esperado,Despesa_Real,Poupanca_Real'];
  for (let m = 0; m < 12; m++) {
    const t = getMonthTotals(y, m);
    lines.push(`${MONTHS_PT[m]},${t.totalEntradas},${t.despesaEsperado},${t.despesaReal},${t.poupancaReal}`);
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Financas_${year}_Resumo.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
