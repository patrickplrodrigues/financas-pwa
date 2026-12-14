export type PartnerId = 'patrick' | 'sofia';

export interface LineEntry {
  id: string;
  label: string;
  amount: number;
  expression?: string;
  date?: string;
  note?: string;
  createdBy?: PartnerId;
}

export interface MonthlyIncome {
  salarioSofia: number;
  salarioPatrick: number;
  cartaoRefeicaoTrick: number;
  cartaoRefeicaoTrickDays?: number;
  cartaoRefeicaoFi: number;
  cartaoRefeicaoFiDays?: number;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  isExtras?: boolean;
  isPersonalTransfer?: boolean;
  linkToMealCards?: boolean;
}

export interface MonthBudgetData {
  month: number; // 0..11
  incomes: MonthlyIncome;
  esperado: Record<string, number>;
  entries: Record<string, LineEntry[]>;
  extras: LineEntry[];
  /** Optional override when a month's savings rollup uses Esperado (e.g. open/forecast month) */
  useEsperadoInAnnualSavings?: boolean;
  /** Optional real checking account balance ("Atual Ordem") for monthly bank reconciliation */
  atualOrdem?: number;
}

export type SavingsMovementKind = 'entrada' | 'saida' | 'investimento' | 'emprestimo';

export interface SavingsMovement {
  id: string;
  kind: SavingsMovementKind;
  label: string;
  entries: LineEntry[];
  linkedTripId?: string;
  note?: string;
}

export interface PersonalMonthData {
  month: number; // 0..11
  allowance: number;
  entries: LineEntry[];
}

export interface SideLedger {
  id: string;
  owner: PartnerId | 'shared';
  name: string;
  description?: string;
  entries: LineEntry[];
}

export interface TripItem {
  id: string;
  description: string;
  amount: number;
  expression?: string;
  note?: string;
}

export interface TripSplitter {
  id: string;
  name: string;
  year: number;
  splitCount: number;
  items: TripItem[];
  linkedSavingsMovementId?: string;
}

export interface FiscalYearData {
  year: number;
  poupancaInicial: number;
  mealRateTrick: number;
  mealRateFi: number;
  categories: ExpenseCategory[];
  months: MonthBudgetData[];
  savingsMovements: SavingsMovement[];
  personal: Record<PartnerId, PersonalMonthData[]>;
}

export interface AppState {
  activeYear: number;
  activeMonth: number;
  activeUser: PartnerId;
  years: Record<number, FiscalYearData>;
  sideLedgers: SideLedger[];
  trips: TripSplitter[];
}
