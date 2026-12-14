import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createEmptyState } from '../data/emptyState';
import type {
  AppState,
  ExpenseCategory,
  FiscalYearData,
  LineEntry,
  MonthlyIncome,
  PartnerId,
  SavingsMovement,
  SavingsMovementKind,
  SideLedger,
  TripItem,
  TripSplitter,
} from '../types/finance';
import { getAnnualSummary } from '../lib/calculations';
import { round2, uid } from '../lib/format';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_KEY = 'financas_patrick_sofia_v1';
const THEME_KEY = 'financas_theme_v1';

export type ThemeMode = 'light' | 'dark';

interface SyncStatus {
  mode: 'local' | 'supabase';
  userEmail: string | null;
  householdId: string | null;
  loadingCloud: boolean;
  syncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

interface FinanceContextValue {
  state: AppState;
  yearData: FiscalYearData;
  theme: ThemeMode;
  toggleTheme: () => void;
  syncStatus: SyncStatus;

  // Navigation / Context
  setActiveYear: (year: number) => void;
  setActiveMonth: (month: number) => void;
  setActiveUser: (user: PartnerId) => void;
  createFiscalYear: (year: number) => void;

  // Monthly Joint Finances
  updateMonthlyIncome: (month: number, patch: Partial<MonthlyIncome>) => void;
  updateAtualOrdem: (month: number, amount: number | undefined) => void;
  updateEsperado: (month: number, categoryId: string, amount: number) => void;
  copyEsperadoFromPreviousMonth: (month: number) => void;
  addCategoryEntry: (month: number, categoryId: string, entry: Omit<LineEntry, 'id'>) => void;
  updateCategoryEntry: (month: number, categoryId: string, entryId: string, patch: Partial<LineEntry>) => void;
  deleteCategoryEntry: (month: number, categoryId: string, entryId: string) => void;

  // Monthly Extras
  addExtraEntry: (month: number, entry: Omit<LineEntry, 'id'>) => void;
  updateExtraEntry: (month: number, entryId: string, patch: Partial<LineEntry>) => void;
  deleteExtraEntry: (month: number, entryId: string) => void;

  // Annual Savings Vault
  updateYearSettings: (patch: Partial<Pick<FiscalYearData, 'poupancaInicial' | 'mealRateTrick' | 'mealRateFi'>>) => void;
  addCategory: (cat: Omit<ExpenseCategory, 'id'>) => void;
  deleteCategory: (categoryId: string) => void;
  addSavingsMovement: (kind: SavingsMovementKind, label: string, firstEntry: Omit<LineEntry, 'id'>, note?: string) => void;
  addSavingsSubEntry: (movementId: string, entry: Omit<LineEntry, 'id'>) => void;
  updateSavingsSubEntry: (movementId: string, entryId: string, patch: Partial<LineEntry>) => void;
  deleteSavingsSubEntry: (movementId: string, entryId: string) => void;
  deleteSavingsMovement: (movementId: string) => void;

  // Personal Finances
  updatePersonalAllowance: (partner: PartnerId, month: number, allowance: number) => void;
  addPersonalEntry: (partner: PartnerId, month: number, entry: Omit<LineEntry, 'id'>) => void;
  updatePersonalEntry: (partner: PartnerId, month: number, entryId: string, patch: Partial<LineEntry>) => void;
  deletePersonalEntry: (partner: PartnerId, month: number, entryId: string) => void;

  // Side Ledgers (Cofres / Contas Terceiros)
  addSideLedger: (name: string, owner: PartnerId | 'shared', description?: string) => void;
  deleteSideLedger: (ledgerId: string) => void;
  addSideLedgerEntry: (ledgerId: string, entry: Omit<LineEntry, 'id'>) => void;
  updateSideLedgerEntry: (ledgerId: string, entryId: string, patch: Partial<LineEntry>) => void;
  deleteSideLedgerEntry: (ledgerId: string, entryId: string) => void;

  // Trip Splitters
  addTrip: (name: string, splitCount: number, year: number) => void;
  updateTripSplitCount: (tripId: string, splitCount: number) => void;
  deleteTrip: (tripId: string) => void;
  addTripItem: (tripId: string, item: Omit<TripItem, 'id'>) => void;
  updateTripItem: (tripId: string, itemId: string, patch: Partial<TripItem>) => void;
  deleteTripItem: (tripId: string, itemId: string) => void;

  // Backup / Reset / Supabase
  importJsonState: (raw: string) => boolean;
  resetToSeed: () => void;
  signInWithGoogle: () => Promise<string | null>;
  signInWithMagicLink: (email: string) => Promise<string | null>;
  signOutSupabase: () => Promise<void>;
  pushStateToSupabase: () => Promise<string | null>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function loadInitialState(): AppState {
  if (isSupabaseConfigured) {
    return createEmptyState(2027);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.years && Object.keys(parsed.years).length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return createEmptyState(2027);
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'dark';
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: isSupabaseConfigured ? 'supabase' : 'local',
    userEmail: null,
    householdId: null,
    loadingCloud: isSupabaseConfigured,
    syncing: false,
    lastSyncedAt: null,
    error: null,
  });
  const skipNextPushRef = useRef(false);

  // Apply dark class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist to localStorage on every state change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Supabase Auth & Realtime bootstrap when configured
  const [cloudHydrated, setCloudHydrated] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function pullCloudData(householdId: string) {
      const [{ data: fyRows }, { data: modRow }] = await Promise.all([
        supabase!.from('fiscal_years').select('year, data').eq('household_id', householdId),
        supabase!
          .from('household_modules')
          .select('side_ledgers, trips')
          .eq('household_id', householdId)
          .maybeSingle(),
      ]);
      if (!active) return;
      if (fyRows && fyRows.length > 0) {
        const cloudYears: Record<number, FiscalYearData> = {};
        for (const row of fyRows) {
          cloudYears[row.year] = row.data as FiscalYearData;
        }
        skipNextPushRef.current = true;
        setState((prev) => ({
          ...prev,
          activeYear: cloudYears[prev.activeYear] ? prev.activeYear : Math.max(...Object.keys(cloudYears).map(Number)),
          years: cloudYears,
          sideLedgers: (modRow?.side_ledgers as SideLedger[]) || [],
          trips: (modRow?.trips as TripSplitter[]) || [],
        }));
        setSyncStatus((s) => ({ ...s, loadingCloud: false, lastSyncedAt: new Date().toISOString() }));
      } else {
        setSyncStatus((s) => ({ ...s, loadingCloud: false }));
      }
      setCloudHydrated(true);
    }

    async function initAuth() {
      const { data } = await supabase!.auth.getSession();
      if (!active) return;
      const user = data.session?.user;
      if (!user) {
        setCloudHydrated(false);
        setSyncStatus((s) => ({ ...s, userEmail: null, householdId: null, loadingCloud: false }));
        return;
      }

      const { data: member } = await supabase!
        .from('household_members')
        .select('household_id, partner_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!active) return;
      if (member) {
        setState((prev) => ({
          ...prev,
          activeUser: (member.partner_id as PartnerId) || prev.activeUser,
        }));
        setSyncStatus((s) => ({
          ...s,
          userEmail: user.email || null,
          householdId: member.household_id,
          error: null,
        }));
        await pullCloudData(member.household_id);

        if (active) {
          if (channel) {
            supabase!.removeChannel(channel);
            channel = null;
          }
          channel = supabase!
            .channel(`household:${member.household_id}:${Date.now()}`)
            .on(
              'postgres_changes',
              {
                event: '*',
                schema: 'public',
                table: 'fiscal_years',
                filter: `household_id=eq.${member.household_id}`,
              },
              () => {
                pullCloudData(member.household_id);
              }
            )
            .on(
              'postgres_changes',
              {
                event: '*',
                schema: 'public',
                table: 'household_modules',
                filter: `household_id=eq.${member.household_id}`,
              },
              () => {
                pullCloudData(member.household_id);
              }
            )
            .subscribe();
        }
      } else {
        setSyncStatus((s) => ({
          ...s,
          userEmail: user.email || null,
          error: 'Conta autenticada, mas ainda não associada a um household_members.',
        }));
      }
    }

    initAuth();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      initAuth();
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      if (channel) supabase!.removeChannel(channel);
    };
  }, []);

  const pushStateToSupabase = useCallback(async (): Promise<string | null> => {
    if (!supabase || !syncStatus.householdId) {
      return 'Supabase não configurado ou sem sessão ativa.';
    }
    setSyncStatus((s) => ({ ...s, syncing: true, error: null }));
    try {
      const yearPayloads = Object.values(state.years).map((y) => ({
        household_id: syncStatus.householdId,
        year: y.year,
        data: y,
        updated_at: new Date().toISOString(),
      }));
      const { error: fyErr } = await supabase
        .from('fiscal_years')
        .upsert(yearPayloads, { onConflict: 'household_id,year' });
      if (fyErr) throw fyErr;

      const { error: modErr } = await supabase.from('household_modules').upsert(
        {
          household_id: syncStatus.householdId,
          side_ledgers: state.sideLedgers,
          trips: state.trips,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'household_id' }
      );
      if (modErr) throw modErr;

      setSyncStatus((s) => ({ ...s, syncing: false, lastSyncedAt: new Date().toISOString() }));
      return null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao sincronizar';
      setSyncStatus((s) => ({ ...s, syncing: false, error: msg }));
      return msg;
    }
  }, [state, syncStatus.householdId]);

  // Auto-save debounced push to Supabase when logged in and cloud hydrated
  useEffect(() => {
    if (!supabase || !syncStatus.householdId || !cloudHydrated) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      pushStateToSupabase();
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.years, state.sideLedgers, state.trips, syncStatus.householdId, cloudHydrated]);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return error ? error.message : null;
  }, []);

  const signInWithMagicLink = useCallback(async (email: string): Promise<string | null> => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    return error ? error.message : null;
  }, []);

  const signOutSupabase = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const updateActiveYearData = useCallback((updater: (y: FiscalYearData) => FiscalYearData) => {
    setState((prev) => {
      const current = prev.years[prev.activeYear];
      if (!current) return prev;
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.activeYear]: updater(current),
        },
      };
    });
  }, []);

  const setActiveYear = useCallback((year: number) => {
    setState((prev) => (prev.years[year] ? { ...prev, activeYear: year } : prev));
  }, []);

  const setActiveMonth = useCallback((month: number) => {
    setState((prev) => ({ ...prev, activeMonth: Math.max(0, Math.min(11, month)) }));
  }, []);

  const setActiveUser = useCallback((user: PartnerId) => {
    setState((prev) => ({ ...prev, activeUser: user }));
  }, []);

  const createFiscalYear = useCallback((year: number) => {
    setState((prev) => {
      if (prev.years[year]) return { ...prev, activeYear: year };
      const prevYear = prev.years[year - 1] || prev.years[prev.activeYear];
      const prevSummary = prevYear ? getAnnualSummary(prevYear) : null;
      const categories = prevYear ? structuredClone(prevYear.categories) : [];
      const baseEsperado = prevYear ? structuredClone(prevYear.months[11].esperado) : {};

      const newYear: FiscalYearData = {
        year,
        poupancaInicial: prevSummary ? prevSummary.poupancaLiquida : 0,
        mealRateTrick: prevYear?.mealRateTrick ?? 9.6,
        mealRateFi: prevYear?.mealRateFi ?? 8.5,
        categories,
        months: Array.from({ length: 12 }, (_, m) => ({
          month: m,
          incomes: { salarioSofia: 0, salarioPatrick: 0, cartaoRefeicaoTrick: 0, cartaoRefeicaoFi: 0 },
          esperado: { ...baseEsperado },
          entries: Object.fromEntries(categories.filter((c) => !c.isExtras).map((c) => [c.id, []])),
          extras: [],
        })),
        savingsMovements: [],
        personal: {
          patrick: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
          sofia: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
        },
      };

      return {
        ...prev,
        activeYear: year,
        activeMonth: 0,
        years: { ...prev.years, [year]: newYear },
      };
    });
  }, []);

  const updateMonthlyIncome = useCallback(
    (month: number, patch: Partial<MonthlyIncome>) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month ? { ...m, incomes: { ...m.incomes, ...patch } } : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const updateAtualOrdem = useCallback(
    (month: number, amount: number | undefined) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month
            ? { ...m, atualOrdem: amount === undefined ? undefined : round2(amount) }
            : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const updateEsperado = useCallback(
    (month: number, categoryId: string, amount: number) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month ? { ...m, esperado: { ...m.esperado, [categoryId]: round2(amount) } } : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const copyEsperadoFromPreviousMonth = useCallback(
    (month: number) => {
      if (month <= 0) return;
      updateActiveYearData((y) => {
        const prevEsperado = y.months[month - 1].esperado;
        const months = y.months.map((m, idx) =>
          idx === month ? { ...m, esperado: { ...prevEsperado } } : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const addCategoryEntry = useCallback(
    (month: number, categoryId: string, entry: Omit<LineEntry, 'id'>) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) => {
          if (idx !== month) return m;
          const list = m.entries[categoryId] || [];
          return {
            ...m,
            entries: {
              ...m.entries,
              [categoryId]: [...list, { ...entry, id: uid('ent'), amount: round2(entry.amount) }],
            },
          };
        });
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const updateCategoryEntry = useCallback(
    (month: number, categoryId: string, entryId: string, patch: Partial<LineEntry>) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) => {
          if (idx !== month) return m;
          const list = (m.entries[categoryId] || []).map((e) =>
            e.id === entryId
              ? { ...e, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : e.amount }
              : e
          );
          return { ...m, entries: { ...m.entries, [categoryId]: list } };
        });
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const deleteCategoryEntry = useCallback(
    (month: number, categoryId: string, entryId: string) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) => {
          if (idx !== month) return m;
          return {
            ...m,
            entries: {
              ...m.entries,
              [categoryId]: (m.entries[categoryId] || []).filter((e) => e.id !== entryId),
            },
          };
        });
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const addExtraEntry = useCallback(
    (month: number, entry: Omit<LineEntry, 'id'>) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month
            ? { ...m, extras: [...m.extras, { ...entry, id: uid('ext'), amount: round2(entry.amount) }] }
            : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const updateExtraEntry = useCallback(
    (month: number, entryId: string, patch: Partial<LineEntry>) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month
            ? {
                ...m,
                extras: m.extras.map((e) =>
                  e.id === entryId
                    ? { ...e, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : e.amount }
                    : e
                ),
              }
            : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const deleteExtraEntry = useCallback(
    (month: number, entryId: string) => {
      updateActiveYearData((y) => {
        const months = y.months.map((m, idx) =>
          idx === month ? { ...m, extras: m.extras.filter((e) => e.id !== entryId) } : m
        );
        return { ...y, months };
      });
    },
    [updateActiveYearData]
  );

  const updateYearSettings = useCallback(
    (patch: Partial<Pick<FiscalYearData, 'poupancaInicial' | 'mealRateTrick' | 'mealRateFi'>>) => {
      updateActiveYearData((y) => ({ ...y, ...patch }));
    },
    [updateActiveYearData]
  );

  const addCategory = useCallback(
    (cat: Omit<ExpenseCategory, 'id'>) => {
      const id = uid('cat');
      updateActiveYearData((y) => ({
        ...y,
        categories: [...y.categories, { ...cat, id }],
        months: y.months.map((m) => ({
          ...m,
          esperado: { ...m.esperado, [id]: 0 },
          entries: { ...m.entries, [id]: [] },
        })),
      }));
    },
    [updateActiveYearData]
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      updateActiveYearData((y) => ({
        ...y,
        categories: y.categories.filter((c) => c.id !== categoryId || c.isExtras),
      }));
    },
    [updateActiveYearData]
  );

  const addSavingsMovement = useCallback(
    (kind: SavingsMovementKind, label: string, firstEntry: Omit<LineEntry, 'id'>, note?: string) => {
      const mov: SavingsMovement = {
        id: uid('sav'),
        kind,
        label,
        note,
        entries: [{ ...firstEntry, id: uid('se'), amount: round2(firstEntry.amount) }],
      };
      updateActiveYearData((y) => ({
        ...y,
        savingsMovements: [...y.savingsMovements, mov],
      }));
    },
    [updateActiveYearData]
  );

  const addSavingsSubEntry = useCallback(
    (movementId: string, entry: Omit<LineEntry, 'id'>) => {
      updateActiveYearData((y) => ({
        ...y,
        savingsMovements: y.savingsMovements.map((m) =>
          m.id === movementId
            ? { ...m, entries: [...m.entries, { ...entry, id: uid('se'), amount: round2(entry.amount) }] }
            : m
        ),
      }));
    },
    [updateActiveYearData]
  );

  const updateSavingsSubEntry = useCallback(
    (movementId: string, entryId: string, patch: Partial<LineEntry>) => {
      updateActiveYearData((y) => ({
        ...y,
        savingsMovements: y.savingsMovements.map((m) =>
          m.id === movementId
            ? {
                ...m,
                entries: m.entries.map((e) =>
                  e.id === entryId
                    ? { ...e, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : e.amount }
                    : e
                ),
              }
            : m
        ),
      }));
    },
    [updateActiveYearData]
  );

  const deleteSavingsSubEntry = useCallback(
    (movementId: string, entryId: string) => {
      updateActiveYearData((y) => ({
        ...y,
        savingsMovements: y.savingsMovements.map((m) =>
          m.id === movementId ? { ...m, entries: m.entries.filter((e) => e.id !== entryId) } : m
        ),
      }));
    },
    [updateActiveYearData]
  );

  const deleteSavingsMovement = useCallback(
    (movementId: string) => {
      updateActiveYearData((y) => ({
        ...y,
        savingsMovements: y.savingsMovements.filter((m) => m.id !== movementId),
      }));
    },
    [updateActiveYearData]
  );

  const updatePersonalAllowance = useCallback(
    (partner: PartnerId, month: number, allowance: number) => {
      updateActiveYearData((y) => ({
        ...y,
        personal: {
          ...y.personal,
          [partner]: y.personal[partner].map((pm, idx) =>
            idx === month ? { ...pm, allowance: round2(allowance) } : pm
          ),
        },
      }));
    },
    [updateActiveYearData]
  );

  const addPersonalEntry = useCallback(
    (partner: PartnerId, month: number, entry: Omit<LineEntry, 'id'>) => {
      updateActiveYearData((y) => ({
        ...y,
        personal: {
          ...y.personal,
          [partner]: y.personal[partner].map((pm, idx) =>
            idx === month
              ? { ...pm, entries: [...pm.entries, { ...entry, id: uid('pe'), amount: round2(entry.amount) }] }
              : pm
          ),
        },
      }));
    },
    [updateActiveYearData]
  );

  const updatePersonalEntry = useCallback(
    (partner: PartnerId, month: number, entryId: string, patch: Partial<LineEntry>) => {
      updateActiveYearData((y) => ({
        ...y,
        personal: {
          ...y.personal,
          [partner]: y.personal[partner].map((pm, idx) =>
            idx === month
              ? {
                  ...pm,
                  entries: pm.entries.map((e) =>
                    e.id === entryId
                      ? { ...e, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : e.amount }
                      : e
                  ),
                }
              : pm
          ),
        },
      }));
    },
    [updateActiveYearData]
  );

  const deletePersonalEntry = useCallback(
    (partner: PartnerId, month: number, entryId: string) => {
      updateActiveYearData((y) => ({
        ...y,
        personal: {
          ...y.personal,
          [partner]: y.personal[partner].map((pm, idx) =>
            idx === month ? { ...pm, entries: pm.entries.filter((e) => e.id !== entryId) } : pm
          ),
        },
      }));
    },
    [updateActiveYearData]
  );

  const addSideLedger = useCallback((name: string, owner: PartnerId | 'shared', description?: string) => {
    setState((prev) => ({
      ...prev,
      sideLedgers: [...prev.sideLedgers, { id: uid('led'), name, owner, description, entries: [] }],
    }));
  }, []);

  const deleteSideLedger = useCallback((ledgerId: string) => {
    setState((prev) => ({
      ...prev,
      sideLedgers: prev.sideLedgers.filter((l) => l.id !== ledgerId),
    }));
  }, []);

  const addSideLedgerEntry = useCallback((ledgerId: string, entry: Omit<LineEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      sideLedgers: prev.sideLedgers.map((l) =>
        l.id === ledgerId
          ? { ...l, entries: [...l.entries, { ...entry, id: uid('le'), amount: round2(entry.amount) }] }
          : l
      ),
    }));
  }, []);

  const updateSideLedgerEntry = useCallback(
    (ledgerId: string, entryId: string, patch: Partial<LineEntry>) => {
      setState((prev) => ({
        ...prev,
        sideLedgers: prev.sideLedgers.map((l) =>
          l.id === ledgerId
            ? {
                ...l,
                entries: l.entries.map((e) =>
                  e.id === entryId
                    ? { ...e, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : e.amount }
                    : e
                ),
              }
            : l
        ),
      }));
    },
    []
  );

  const deleteSideLedgerEntry = useCallback((ledgerId: string, entryId: string) => {
    setState((prev) => ({
      ...prev,
      sideLedgers: prev.sideLedgers.map((l) =>
        l.id === ledgerId ? { ...l, entries: l.entries.filter((e) => e.id !== entryId) } : l
      ),
    }));
  }, []);

  const addTrip = useCallback((name: string, splitCount: number, year: number) => {
    setState((prev) => ({
      ...prev,
      trips: [...prev.trips, { id: uid('trip'), name, splitCount: Math.max(1, splitCount), year, items: [] }],
    }));
  }, []);

  const updateTripSplitCount = useCallback((tripId: string, splitCount: number) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? { ...t, splitCount: Math.max(1, splitCount) } : t)),
    }));
  }, []);

  const deleteTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
    }));
  }, []);

  const addTripItem = useCallback((tripId: string, item: Omit<TripItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? { ...t, items: [...t.items, { ...item, id: uid('ti'), amount: round2(item.amount) }] }
          : t
      ),
    }));
  }, []);

  const updateTripItem = useCallback((tripId: string, itemId: string, patch: Partial<TripItem>) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              items: t.items.map((i) =>
                i.id === itemId
                  ? { ...i, ...patch, amount: patch.amount !== undefined ? round2(patch.amount) : i.amount }
                  : i
              ),
            }
          : t
      ),
    }));
  }, []);

  const deleteTripItem = useCallback((tripId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId ? { ...t, items: t.items.filter((i) => i.id !== itemId) } : t
      ),
    }));
  }, []);

  const importJsonState = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed || !parsed.years) return false;
      setState(parsed);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetToSeed = useCallback(() => {
    setState(createEmptyState(2027));
  }, []);

  const yearData = useMemo(() => {
    return state.years[state.activeYear] || Object.values(state.years)[0];
  }, [state]);

  const value: FinanceContextValue = {
    state,
    yearData,
    theme,
    toggleTheme,
    syncStatus,
    setActiveYear,
    setActiveMonth,
    setActiveUser,
    createFiscalYear,
    updateMonthlyIncome,
    updateAtualOrdem,
    updateEsperado,
    copyEsperadoFromPreviousMonth,
    addCategoryEntry,
    updateCategoryEntry,
    deleteCategoryEntry,
    addExtraEntry,
    updateExtraEntry,
    deleteExtraEntry,
    updateYearSettings,
    addCategory,
    deleteCategory,
    addSavingsMovement,
    addSavingsSubEntry,
    updateSavingsSubEntry,
    deleteSavingsSubEntry,
    deleteSavingsMovement,
    updatePersonalAllowance,
    addPersonalEntry,
    updatePersonalEntry,
    deletePersonalEntry,
    addSideLedger,
    deleteSideLedger,
    addSideLedgerEntry,
    updateSideLedgerEntry,
    deleteSideLedgerEntry,
    addTrip,
    updateTripSplitCount,
    deleteTrip,
    addTripItem,
    updateTripItem,
    deleteTripItem,
    importJsonState,
    resetToSeed,
    signInWithGoogle,
    signInWithMagicLink,
    signOutSupabase,
    pushStateToSupabase,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
