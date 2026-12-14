import type { AppState, ExpenseCategory } from '../types/finance';

export const DEFAULT_CATEGORIES: ExpenseCategory[] = [
  { id: 'casa', name: 'Prestação casa', icon: 'Home', color: '#3b82f6' },
  { id: 'seguros', name: 'Seguros', icon: 'Shield', color: '#6366f1' },
  { id: 'luz', name: 'Luz', icon: 'Zap', color: '#f59e0b' },
  { id: 'agua', name: 'Água', icon: 'Droplets', color: '#06b6d4' },
  { id: 'telecom', name: 'Telecomunicações', icon: 'Wifi', color: '#8b5cf6' },
  { id: 'gasolina', name: 'Gasolina', icon: 'Fuel', color: '#ef4444' },
  { id: 'via_verde', name: 'Via verde', icon: 'Car', color: '#10b981' },
  {
    id: 'alimentacao',
    name: 'Alimentação',
    icon: 'ShoppingCart',
    color: '#22c55e',
    linkToMealCards: true,
  },
  { id: 'extras', name: 'Extras', icon: 'Sparkles', color: '#ec4899', isExtras: true },
  {
    id: 'particulares',
    name: 'Saída contas particulares',
    icon: 'Wallet',
    color: '#14b8a6',
    isPersonalTransfer: true,
  },
];

export function createEmptyState(year = 2027): AppState {
  const zeroEsperado = Object.fromEntries(DEFAULT_CATEGORIES.map((c) => [c.id, 0]));
  return {
    activeYear: year,
    activeMonth: 0,
    activeUser: 'patrick',
    years: {
      [year]: {
        year,
        poupancaInicial: 0,
        mealRateTrick: 9.6,
        mealRateFi: 8.5,
        categories: DEFAULT_CATEGORIES,
        months: Array.from({ length: 12 }, (_, m) => ({
          month: m,
          incomes: {
            salarioSofia: 0,
            salarioPatrick: 0,
            cartaoRefeicaoTrick: 0,
            cartaoRefeicaoFi: 0,
          },
          esperado: { ...zeroEsperado },
          entries: Object.fromEntries(
            DEFAULT_CATEGORIES.filter((c) => !c.isExtras).map((c) => [c.id, []])
          ),
          extras: [],
        })),
        savingsMovements: [],
        personal: {
          patrick: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
          sofia: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
        },
      },
    },
    sideLedgers: [],
    trips: [],
  };
}
