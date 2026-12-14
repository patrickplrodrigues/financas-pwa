import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Landmark,
  Link2,
  Plus,
  Search,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { useToast } from '../components/ToastProvider';
import {
  getCategoryReal,
  getMealCardsTotal,
  getMonthTotals,
  sumEntries,
} from '../lib/calculations';
import { formatEUR, MONTHS_PT, MONTHS_SHORT_PT, round2 } from '../lib/format';
import { evaluateMathExpression } from '../lib/mathExpr';
import { AmountInput } from '../components/AmountInput';
import { CategoryIcon } from '../components/CategoryIcon';
import { InlineEntryRow } from '../components/InlineEntryRow';
import { APPLE_SPRING_SNAPPY, triggerHaptic } from '../lib/motion';
import type { NavTab } from '../components/Layout';

export const MonthlyPage: React.FC<{ onNavigate?: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const {
    state,
    yearData,
    setActiveMonth,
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
  } = useFinance();
  const { showToast } = useToast();

  const mIdx = state.activeMonth;
  const monthData = yearData.months[mIdx];
  const totals = useMemo(() => getMonthTotals(yearData, mIdx), [yearData, mIdx]);

  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [editingEsperado, setEditingEsperado] = useState<string | null>(null);
  const [esperadoDraft, setEsperadoDraft] = useState('');
  const [esperadoError, setEsperadoError] = useState<string | null>(null);

  // Collapsible Entradas & Reconciliação so daily Despesas/Extras sit at the top (F17)
  const [incomesOpen, setIncomesOpen] = useState(totals.totalEntradas === 0);
  const [reconcileOpen, setReconcileOpen] = useState(false);

  const [catLabel, setCatLabel] = useState('');
  const [catAmount, setCatAmount] = useState('');

  const [extraLabel, setExtraLabel] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [extraSearch, setExtraSearch] = useState('');

  const filteredExtras = useMemo(() => {
    const q = extraSearch.trim().toLowerCase();
    if (!q) return monthData.extras;
    return monthData.extras.filter((e) => e.label.toLowerCase().includes(q));
  }, [monthData.extras, extraSearch]);

  const extrasTotal = useMemo(() => sumEntries(monthData.extras), [monthData.extras]);

  const handleSaveEsperado = (catId: string) => {
    const res = evaluateMathExpression(esperadoDraft);
    if (!res.ok) {
      setEsperadoError('Valor inválido');
      return;
    }
    setEsperadoError(null);
    updateEsperado(mIdx, catId, res.value);
    setEditingEsperado(null);
    showToast({ message: `Esperado atualizado para ${formatEUR(res.value)}.`, tone: 'success' });
  };

  const handleAddCatEntry = (catId: string, defaultLabel: string) => {
    const res = evaluateMathExpression(catAmount);
    if (!res.ok) return;
    const finalLabel = catLabel.trim() || defaultLabel;
    addCategoryEntry(mIdx, catId, {
      label: finalLabel,
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: state.activeUser,
    });
    triggerHaptic('success');
    showToast({ message: `Adicionado: ${finalLabel} (${formatEUR(res.value)})`, tone: 'success' });
    setCatLabel('');
    setCatAmount('');
  };

  const handleDeleteCatEntry = (catId: string, item: { id: string; label: string; amount: number; expression?: string; date?: string; createdBy?: 'patrick' | 'sofia' }) => {
    deleteCategoryEntry(mIdx, catId, item.id);
    showToast({
      message: `Apagado: ${item.label}`,
      onUndo: () =>
        addCategoryEntry(mIdx, catId, {
          label: item.label,
          amount: item.amount,
          expression: item.expression,
          date: item.date,
          createdBy: item.createdBy,
        }),
    });
  };

  const handleAddExtra = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(extraAmount);
    if (!res.ok) return;
    const finalLabel = extraLabel.trim() || 'Extra';
    addExtraEntry(mIdx, {
      label: finalLabel,
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: state.activeUser,
    });
    triggerHaptic('success');
    showToast({ message: `Adicionado: ${finalLabel} (${formatEUR(res.value)})`, tone: 'success' });
    setExtraLabel('');
    setExtraAmount('');
  };

  const handleDeleteExtra = (item: { id: string; label: string; amount: number; expression?: string; date?: string; createdBy?: 'patrick' | 'sofia' }) => {
    deleteExtraEntry(mIdx, item.id);
    showToast({
      message: `Apagado: ${item.label}`,
      onUndo: () =>
        addExtraEntry(mIdx, {
          label: item.label,
          amount: item.amount,
          expression: item.expression,
          date: item.date,
          createdBy: item.createdBy,
        }),
    });
  };

  const handleCopyEsperado = () => {
    const hasExisting = totals.despesaEsperado > 0;
    if (
      hasExisting &&
      !window.confirm(
        `Substituir os valores Esperados de ${MONTHS_PT[mIdx]} pelos de ${MONTHS_PT[mIdx - 1]}?`
      )
    ) {
      return;
    }
    copyEsperadoFromPreviousMonth(mIdx);
    showToast({
      message: `Esperado copiado de ${MONTHS_PT[mIdx - 1]}.`,
      tone: 'success',
    });
  };

  const handleMealDaysChange = (who: 'trick' | 'fi', daysRaw: string) => {
    const days = Number(daysRaw);
    if (!Number.isFinite(days) || days < 0) return;
    if (who === 'trick') {
      updateMonthlyIncome(mIdx, {
        cartaoRefeicaoTrickDays: days,
        cartaoRefeicaoTrick: round2(days * yearData.mealRateTrick),
      });
    } else {
      updateMonthlyIncome(mIdx, {
        cartaoRefeicaoFiDays: days,
        cartaoRefeicaoFi: round2(days * yearData.mealRateFi),
      });
    }
  };

  const handleSyncAlimentacao = () => {
    const mealTotal = getMealCardsTotal(monthData.incomes);
    const prevVal = monthData.esperado['alimentacao'] || 0;
    updateEsperado(mIdx, 'alimentacao', mealTotal);
    showToast({
      message: `Alimentação atualizada para ${formatEUR(mealTotal)}.`,
      tone: 'success',
      onUndo: () => updateEsperado(mIdx, 'alimentacao', prevVal),
    });
  };

  const atualOrdem = monthData.atualOrdem;
  const hasAtual = atualOrdem !== undefined;
  const diff = hasAtual ? round2(atualOrdem - totals.poupancaReal) : 0;
  const isMatched = hasAtual && Math.abs(diff) < 0.01;

  return (
    <div className="space-y-6">
      {/* Header + Month Switcher */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl tracking-tight">
              {MONTHS_PT[mIdx]} {yearData.year}
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Finanças conjuntas · Entradas, Esperado vs. Real e Extras
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('annual')}
                className="pressable inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-3 py-2 text-xs font-semibold hover:bg-[#F1EEE7] dark:hover:bg-[#23211E]"
              >
                <Table2 className="w-3.5 h-3.5" />
                Grelha Anual
              </button>
            )}
            {mIdx > 0 && (
              <button
                type="button"
                onClick={handleCopyEsperado}
                className="pressable inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-3 py-2 text-xs font-semibold hover:bg-[#F1EEE7] dark:hover:bg-[#23211E]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar Esperado de {MONTHS_SHORT_PT[mIdx - 1]}
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {MONTHS_SHORT_PT.map((label, idx) => {
            const active = idx === mIdx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setActiveMonth(idx);
                  setExpandedCat(null);
                }}
                className={`pressable relative z-10 px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                  active
                    ? 'text-[#F7F5F0] dark:text-[#181715]'
                    : 'bg-white dark:bg-[#1A1917] border border-[#E5E0D6] dark:border-[#2C2925] text-stone-700 dark:text-stone-300'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="monthly-month-pill"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-full bg-[#181715] dark:bg-[#F4F2EC]"
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Month Summary Strip (Single hero highlight on Poupança do Mês) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="ledger-card p-4">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">Total Entradas</div>
          <div className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[#14532D] dark:text-emerald-400 mt-1">
            {formatEUR(totals.totalEntradas)}
          </div>
        </div>
        <div className="ledger-card p-4">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">
            Despesa Esperada
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1">
            {formatEUR(totals.despesaEsperado)}
          </div>
        </div>
        <div className="ledger-card p-4">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">Despesa Real</div>
          <div
            className={`font-display text-xl sm:text-2xl font-bold tabular-nums mt-1 ${
              totals.despesaReal > totals.despesaEsperado ? 'text-rose-700 dark:text-rose-400' : ''
            }`}
          >
            {formatEUR(totals.despesaReal)}
          </div>
        </div>
        <div className="ledger-hero p-4">
          <div className="text-xs font-semibold text-emerald-200/85">Poupança do Mês (Real)</div>
          <div className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1">
            {formatEUR(totals.poupancaReal)}
          </div>
          <div className="text-[11px] text-emerald-100/75 tabular-nums mt-0.5">
            Esperado: {formatEUR(totals.poupancaEsperado)}
          </div>
        </div>
      </div>

      {/* Collapsible Bar: Entradas + Atual Ordem (keeps daily Despesas & Extras high on screen, F17) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Entradas Accordion */}
        <section className="ledger-card overflow-hidden">
          <button
            type="button"
            aria-expanded={incomesOpen}
            onClick={() => setIncomesOpen((o) => !o)}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-[#F7F5F0]/70 dark:hover:bg-[#23211E]/60 transition-colors"
          >
            <div className="text-left">
              <div className="font-bold text-sm">Entradas & Cartões Refeição</div>
              <div className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                Total: {formatEUR(totals.totalEntradas)} · Refeição:{' '}
                {formatEUR(getMealCardsTotal(monthData.incomes))}
              </div>
            </div>
            {incomesOpen ? (
              <ChevronDown className="w-4 h-4 text-stone-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-stone-500" />
            )}
          </button>

          {incomesOpen && (
            <div className="px-5 pb-5 pt-3 border-t border-[#E5E0D6] dark:border-[#2C2925] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Subs. alimentação: Patrick {formatEUR(yearData.mealRateTrick)}/dia · Sofia{' '}
                  {formatEUR(yearData.mealRateFi)}/dia
                </p>
                <button
                  type="button"
                  onClick={handleSyncAlimentacao}
                  className="pressable inline-flex items-center gap-1.5 rounded-full bg-[#14532D]/10 dark:bg-emerald-500/15 text-[#14532D] dark:text-emerald-400 px-3 py-1 text-xs font-semibold"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Usar em Alimentação ({formatEUR(getMealCardsTotal(monthData.incomes))})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-[12px] bg-[#F7F5F0] dark:bg-[#23211E] border border-[#E5E0D6] dark:border-[#2C2925]">
                  <label
                    htmlFor="inc-sofia"
                    className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                  >
                    Salário Sofia (€)
                  </label>
                  <input
                    id="inc-sofia"
                    type="number"
                    step="0.01"
                    value={monthData.incomes.salarioSofia || ''}
                    onChange={(e) =>
                      updateMonthlyIncome(mIdx, { salarioSofia: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-white dark:bg-[#1A1917] rounded-[8px] border border-[#E5E0D6] dark:border-[#2C2925] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                  />
                </div>

                <div className="p-3 rounded-[12px] bg-[#F7F5F0] dark:bg-[#23211E] border border-[#E5E0D6] dark:border-[#2C2925]">
                  <label
                    htmlFor="inc-patrick"
                    className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                  >
                    Salário Patrick (€)
                  </label>
                  <input
                    id="inc-patrick"
                    type="number"
                    step="0.01"
                    value={monthData.incomes.salarioPatrick || ''}
                    onChange={(e) =>
                      updateMonthlyIncome(mIdx, { salarioPatrick: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-white dark:bg-[#1A1917] rounded-[8px] border border-[#E5E0D6] dark:border-[#2C2925] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                  />
                </div>

                <div className="p-3 rounded-[12px] bg-[#F7F5F0] dark:bg-[#23211E] border border-[#E5E0D6] dark:border-[#2C2925]">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="inc-meal-patrick"
                      className="text-xs font-semibold text-stone-600 dark:text-stone-400"
                    >
                      Cartão Ref. Patrick
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        aria-label="Dias úteis cartão refeição Patrick"
                        min={0}
                        max={31}
                        placeholder="Dias"
                        value={monthData.incomes.cartaoRefeicaoTrickDays ?? ''}
                        onChange={(e) => handleMealDaysChange('trick', e.target.value)}
                        className="w-13 rounded border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-1.5 py-0.5 text-[11px] tabular-nums text-center"
                      />
                      <span className="text-[11px] text-stone-600 dark:text-stone-400">dias</span>
                    </div>
                  </div>
                  <input
                    id="inc-meal-patrick"
                    type="number"
                    step="0.01"
                    value={monthData.incomes.cartaoRefeicaoTrick || ''}
                    onChange={(e) =>
                      updateMonthlyIncome(mIdx, {
                        cartaoRefeicaoTrick: Number(e.target.value) || 0,
                        cartaoRefeicaoTrickDays: undefined,
                      })
                    }
                    className="w-full bg-white dark:bg-[#1A1917] rounded-[8px] border border-[#E5E0D6] dark:border-[#2C2925] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                  />
                </div>

                <div className="p-3 rounded-[12px] bg-[#F7F5F0] dark:bg-[#23211E] border border-[#E5E0D6] dark:border-[#2C2925]">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="inc-meal-sofia"
                      className="text-xs font-semibold text-stone-600 dark:text-stone-400"
                    >
                      Cartão Ref. Sofia
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        aria-label="Dias úteis cartão refeição Sofia"
                        min={0}
                        max={31}
                        placeholder="Dias"
                        value={monthData.incomes.cartaoRefeicaoFiDays ?? ''}
                        onChange={(e) => handleMealDaysChange('fi', e.target.value)}
                        className="w-13 rounded border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-1.5 py-0.5 text-[11px] tabular-nums text-center"
                      />
                      <span className="text-[11px] text-stone-600 dark:text-stone-400">dias</span>
                    </div>
                  </div>
                  <input
                    id="inc-meal-sofia"
                    type="number"
                    step="0.01"
                    value={monthData.incomes.cartaoRefeicaoFi || ''}
                    onChange={(e) =>
                      updateMonthlyIncome(mIdx, {
                        cartaoRefeicaoFi: Number(e.target.value) || 0,
                        cartaoRefeicaoFiDays: undefined,
                      })
                    }
                    className="w-full bg-white dark:bg-[#1A1917] rounded-[8px] border border-[#E5E0D6] dark:border-[#2C2925] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Atual Ordem Reconciliation Accordion */}
        <section className="ledger-card overflow-hidden">
          <button
            type="button"
            aria-expanded={reconcileOpen}
            onClick={() => setReconcileOpen((o) => !o)}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-[#F7F5F0]/70 dark:hover:bg-[#23211E]/60 transition-colors"
          >
            <div className="flex items-center gap-2.5 text-left">
              <Landmark className="w-4 h-4 text-stone-600 dark:text-stone-400 shrink-0" />
              <div>
                <div className="font-bold text-sm">Reconciliação — Atual Ordem</div>
                <div className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                  {hasAtual
                    ? isMatched
                      ? `Reconciliado (${formatEUR(atualOrdem!)})`
                      : `Diferença: ${diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)}`
                    : 'Compara o saldo real do banco com a app'}
                </div>
              </div>
            </div>
            {reconcileOpen ? (
              <ChevronDown className="w-4 h-4 text-stone-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-stone-500" />
            )}
          </button>

          {reconcileOpen && (
            <div className="px-5 pb-4 pt-3 border-t border-[#E5E0D6] dark:border-[#2C2925] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="atual-ordem-input"
                  className="text-xs font-semibold text-stone-600 dark:text-stone-400"
                >
                  Saldo no banco (€):
                </label>
                <input
                  id="atual-ordem-input"
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  value={atualOrdem ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      updateAtualOrdem(mIdx, undefined);
                    } else {
                      const num = Number(raw);
                      if (Number.isFinite(num)) updateAtualOrdem(mIdx, num);
                    }
                  }}
                  className="w-28 text-right bg-[#F7F5F0] dark:bg-[#23211E] rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] px-2.5 py-1.5 text-sm font-bold tabular-nums"
                />
                {hasAtual && (
                  <button
                    type="button"
                    onClick={() => updateAtualOrdem(mIdx, undefined)}
                    className="pressable p-2 text-stone-600 hover:text-rose-700"
                    aria-label="Limpar saldo Atual Ordem"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {hasAtual &&
                (isMatched ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#14532D]/10 dark:bg-emerald-500/15 text-[#14532D] dark:text-emerald-400 text-xs font-bold tabular-nums">
                    <CheckCircle2 className="w-4 h-4" />
                    Reconciliado (0,00 €)
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tabular-nums ${
                      diff > 0
                        ? 'bg-sky-500/12 text-sky-800 dark:text-sky-300'
                        : 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)} (
                    {diff > 0 ? 'a mais no banco' : 'a menos no banco'})
                  </span>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* Main Split: Despesas (Left) + Extras (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 ledger-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E0D6] dark:border-[#2C2925]">
            <h2 className="font-bold text-base">Despesas — Esperado vs. Real</h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Clica numa categoria para ver, editar ou adicionar recibos individuais
            </p>
          </div>

          <div className="divide-y divide-[#E5E0D6]/80 dark:divide-[#2C2925]">
            {yearData.categories.map((cat) => {
              const esp = monthData.esperado[cat.id] || 0;
              const real = getCategoryReal(monthData, cat.id, cat.isExtras);
              const diffCat = round2(real - esp);
              const pct = esp > 0 ? Math.min(100, Math.round((real / esp) * 100)) : real > 0 ? 100 : 0;
              const isOver = real > esp + 0.01 && esp > 0;
              const isExpanded = expandedCat === cat.id;
              const items = cat.isExtras ? monthData.extras : monthData.entries[cat.id] || [];

              return (
                <div key={cat.id}>
                  <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F7F5F0]/60 dark:hover:bg-[#23211E]/50">
                    {/* Expand trigger — semantic button (F4) */}
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                      className="flex-1 flex items-center gap-3 min-w-0 text-left py-0.5"
                    >
                      <div
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm truncate flex items-center gap-1.5">
                          {cat.name}
                          <span className="text-xs font-normal text-stone-600 dark:text-stone-400">
                            ({items.length})
                          </span>
                        </div>
                        <div className="w-28 sm:w-40 h-1.5 rounded-full bg-[#E5E0D6] dark:bg-[#2C2925] mt-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOver ? 'bg-rose-600' : 'bg-[#15803D] dark:bg-emerald-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                      {/* Esperado inline button (separated from accordion button, F4) */}
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-stone-600 dark:text-stone-400">
                          Esperado
                        </div>
                        {editingEsperado === cat.id ? (
                          <div className="flex flex-col items-end">
                            <input
                              type="text"
                              autoFocus
                              aria-label={`Valor esperado de ${cat.name}`}
                              value={esperadoDraft}
                              onChange={(e) => {
                                setEsperadoDraft(e.target.value);
                                setEsperadoError(null);
                              }}
                              onBlur={() => handleSaveEsperado(cat.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEsperado(cat.id);
                                if (e.key === 'Escape') {
                                  setEditingEsperado(null);
                                  setEsperadoError(null);
                                }
                              }}
                              className="w-20 text-right rounded border border-[#14532D] bg-white dark:bg-[#1A1917] px-1.5 py-0.5 text-xs font-bold tabular-nums"
                            />
                            {esperadoError && (
                              <span className="text-[10px] text-rose-700 dark:text-rose-400">
                                {esperadoError}
                              </span>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEsperado(cat.id);
                              setEsperadoDraft(String(esp).replace('.', ','));
                              setEsperadoError(null);
                            }}
                            className="text-xs sm:text-sm font-medium tabular-nums text-stone-700 dark:text-stone-300 hover:text-[#14532D] dark:hover:text-emerald-400 underline decoration-dashed underline-offset-2"
                          >
                            {formatEUR(esp)}
                          </button>
                        )}
                      </div>

                      {/* Real */}
                      <div className="text-right min-w-[78px]">
                        <div className="text-[10px] uppercase tracking-wider text-stone-600 dark:text-stone-400">
                          Real
                        </div>
                        <div
                          className={`text-sm font-bold tabular-nums ${
                            isOver
                              ? 'text-rose-700 dark:text-rose-400'
                              : real > 0
                              ? ''
                              : 'text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          {formatEUR(real)}
                        </div>
                        {diffCat !== 0 && (
                          <div
                            className={`text-[11px] tabular-nums ${
                              diffCat > 0
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-[#14532D] dark:text-emerald-400'
                            }`}
                          >
                            {diffCat > 0 ? `+${formatEUR(diffCat)}` : formatEUR(diffCat)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label={isExpanded ? `Fechar ${cat.name}` : `Abrir ${cat.name}`}
                        onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                        className="p-1 text-stone-500"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Drawer */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key={`drawer-${cat.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={APPLE_SPRING_SNAPPY}
                        className="overflow-hidden"
                      >
                        <div className="px-4 sm:px-5 pb-4 pt-3 bg-[#F7F5F0]/80 dark:bg-[#111110]/60 border-t border-[#E5E0D6] dark:border-[#2C2925] space-y-3">
                          {cat.isExtras ? (
                            <p className="text-xs text-stone-600 dark:text-stone-400">
                              O valor Real de <strong>Extras</strong> é calculado automaticamente a
                              partir da lista de Extras ao lado ({monthData.extras.length} itens).
                            </p>
                          ) : (
                            <>
                              {items.length > 0 && (
                                <div className="space-y-1.5">
                                  {items.map((item) => (
                                    <InlineEntryRow
                                      key={item.id}
                                      entry={item}
                                      variant="card"
                                      defaultLabel={cat.name}
                                      onSave={(patch) => {
                                        updateCategoryEntry(mIdx, cat.id, item.id, patch);
                                        showToast({ message: 'Registo atualizado.', tone: 'success' });
                                      }}
                                      onDelete={() => handleDeleteCatEntry(cat.id, item)}
                                    />
                                  ))}
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                                <input
                                  type="text"
                                  aria-label={`Descrição em ${cat.name}`}
                                  value={catLabel}
                                  onChange={(e) => setCatLabel(e.target.value)}
                                  placeholder={`Descrição (ex: ${cat.name})`}
                                  className="sm:col-span-5 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-3 py-2 text-sm"
                                />
                                <AmountInput
                                  value={catAmount}
                                  onChange={setCatAmount}
                                  placeholder="Valor ou 30+10"
                                  className="sm:col-span-4"
                                  onEnter={() => handleAddCatEntry(cat.id, cat.name)}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddCatEntry(cat.id, cat.name)}
                                  disabled={!evaluateMathExpression(catAmount).ok}
                                  className="pressable sm:col-span-3 h-[42px] rounded-[10px] bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-4 h-4" />
                                  Adicionar
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Monthly Extras List */}
        <section className="xl:col-span-5 ledger-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E0D6] dark:border-[#2C2925] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
              <div>
                <h2 className="font-bold text-base">Extras — {MONTHS_PT[mIdx]}</h2>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {monthData.extras.length} movimentos
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-stone-600 dark:text-stone-400">
                Total Extras
              </div>
              <div className="text-base font-bold tabular-nums text-[#B45309] dark:text-amber-400">
                {formatEUR(extrasTotal)}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAddExtra}
            className="p-4 bg-[#F7F5F0]/70 dark:bg-[#111110]/50 border-b border-[#E5E0D6] dark:border-[#2C2925] space-y-2.5"
          >
            <input
              type="text"
              aria-label="Descrição do novo extra"
              value={extraLabel}
              onChange={(e) => setExtraLabel(e.target.value)}
              placeholder="Novo extra (ex: Café, Farmácia, Prenda...)"
              className="w-full rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-3.5 py-2 text-sm"
            />
            <div className="flex gap-2 items-start">
              <AmountInput
                value={extraAmount}
                onChange={setExtraAmount}
                placeholder="Ex: 4,50+2,10 ou -15"
                className="flex-1"
                onEnter={handleAddExtra}
              />
              <button
                type="submit"
                disabled={!evaluateMathExpression(extraAmount).ok}
                className="pressable h-[42px] px-4 rounded-[10px] bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 disabled:opacity-40 text-white font-semibold text-sm flex items-center gap-1 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Adicionar
              </button>
            </div>
          </form>

          {monthData.extras.length > 5 && (
            <div className="px-4 pt-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Filtrar extras do mês"
                  value={extraSearch}
                  onChange={(e) => setExtraSearch(e.target.value)}
                  placeholder="Filtrar extras..."
                  className="w-full rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          <div className="p-4 space-y-2 max-h-[540px] overflow-y-auto">
            {filteredExtras.length === 0 ? (
              <div className="text-center py-8 text-xs text-stone-600 dark:text-stone-400">
                Sem extras registados em {MONTHS_PT[mIdx]}.
              </div>
            ) : (
              filteredExtras.map((item) => (
                <InlineEntryRow
                  key={item.id}
                  entry={item}
                  variant="subtle"
                  defaultLabel="Extra"
                  onSave={(patch) => {
                    updateExtraEntry(mIdx, item.id, patch);
                    showToast({ message: 'Extra atualizado.', tone: 'success' });
                  }}
                  onDelete={() => handleDeleteExtra(item)}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
