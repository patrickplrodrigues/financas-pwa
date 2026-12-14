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
  X,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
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

export const MonthlyPage: React.FC = () => {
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

  const mIdx = state.activeMonth;
  const monthData = yearData.months[mIdx];
  const totals = useMemo(() => getMonthTotals(yearData, mIdx), [yearData, mIdx]);

  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [editingEsperado, setEditingEsperado] = useState<string | null>(null);
  const [esperadoDraft, setEsperadoDraft] = useState('');

  // Inline entry form for expanded category
  const [catLabel, setCatLabel] = useState('');
  const [catAmount, setCatAmount] = useState('');

  // Inline entry form for Extras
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
    if (res.ok) {
      updateEsperado(mIdx, catId, res.value);
    }
    setEditingEsperado(null);
  };

  const handleAddCatEntry = (catId: string, defaultLabel: string) => {
    const res = evaluateMathExpression(catAmount);
    if (!res.ok) return;
    addCategoryEntry(mIdx, catId, {
      label: catLabel.trim() || defaultLabel,
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: state.activeUser,
    });
    setCatLabel('');
    setCatAmount('');
  };

  const handleAddExtra = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(extraAmount);
    if (!res.ok) return;
    addExtraEntry(mIdx, {
      label: extraLabel.trim() || 'Extra',
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: state.activeUser,
    });
    setExtraLabel('');
    setExtraAmount('');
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
    updateEsperado(mIdx, 'alimentacao', mealTotal);
  };

  return (
    <div className="space-y-6">
      {/* Header + Month Pills */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {MONTHS_PT[mIdx]} {yearData.year}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Finanças Conjuntas · Entradas, Esperado vs. Real e Extras
            </p>
          </div>
          <div className="flex items-center gap-2">
            {mIdx > 0 && (
              <button
                onClick={() => copyEsperadoFromPreviousMonth(mIdx)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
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
                onClick={() => {
                  triggerHaptic('light');
                  setActiveMonth(idx);
                  setExpandedCat(null);
                }}
                className={`pressable relative z-10 px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                  active
                    ? 'text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-emerald-500/40'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="monthly-month-pill"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-xl bg-emerald-600 shadow-xs"
                  />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Month Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Total Entradas</div>
          <div className="text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatEUR(totals.totalEntradas)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Despesa Esperada</div>
          <div className="text-xl font-extrabold tabular-nums mt-0.5">
            {formatEUR(totals.despesaEsperado)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Despesa Real</div>
          <div
            className={`text-xl font-extrabold tabular-nums mt-0.5 ${
              totals.despesaReal > totals.despesaEsperado ? 'text-rose-500' : ''
            }`}
          >
            {formatEUR(totals.despesaReal)}
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4">
          <div className="text-xs opacity-90">Poupança do Mês (Real)</div>
          <div className="text-xl font-extrabold tabular-nums mt-0.5">
            {formatEUR(totals.poupancaReal)}
          </div>
          <div className="text-[11px] opacity-85 tabular-nums">
            Esperado: {formatEUR(totals.poupancaEsperado)}
          </div>
        </div>
      </div>

      {/* Atual Ordem (Bank Reconciliation) */}
      {(() => {
        const atualOrdem = monthData.atualOrdem;
        const hasAtual = atualOrdem !== undefined;
        const diff = hasAtual ? round2(atualOrdem - totals.poupancaReal) : 0;
        const isMatched = hasAtual && Math.abs(diff) < 0.01;
        return (
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm sm:text-base">Reconciliação — Atual Ordem</h2>
                <p className="text-xs text-slate-500">
                  Compara o saldo real na conta à ordem com a poupança calculada pela app (
                  <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {formatEUR(totals.poupancaReal)}
                  </span>
                  )
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5">
                <label
                  htmlFor="atual-ordem-input"
                  className="text-xs font-medium text-slate-500 whitespace-nowrap"
                >
                  Atual Ordem:
                </label>
                <input
                  id="atual-ordem-input"
                  type="number"
                  step="0.01"
                  placeholder="Saldo real"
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
                  className="w-28 text-right bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-sm font-bold tabular-nums focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-xs font-bold text-slate-400">€</span>
                {hasAtual && (
                  <button
                    type="button"
                    onClick={() => updateAtualOrdem(mIdx, undefined)}
                    className="p-0.5 text-slate-400 hover:text-rose-500 transition"
                    title="Limpar Atual Ordem"
                    aria-label="Limpar Atual Ordem"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {hasAtual ? (
                isMatched ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-xs font-bold tabular-nums">
                    <CheckCircle2 className="w-4 h-4" />
                    Reconciliado (0,00 €)
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums ${
                      diff > 0
                        ? 'bg-sky-500/12 text-sky-700 dark:text-sky-400'
                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    Diferença: {diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)}
                    <span className="font-normal opacity-80">
                      ({diff > 0 ? 'a mais no banco' : 'a menos no banco'})
                    </span>
                  </span>
                )
              ) : (
                <span className="text-xs text-slate-400">Sem saldo inserido</span>
              )}
            </div>
          </section>
        );
      })()}

      {/* Entradas (Incomes + Meal Card Calculator) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-bold text-base">Entradas</h2>
            <p className="text-xs text-slate-500">
              Subs. alimentação: Trick {formatEUR(yearData.mealRateTrick)}/dia · Fi{' '}
              {formatEUR(yearData.mealRateFi)}/dia
            </p>
          </div>
          <button
            onClick={handleSyncAlimentacao}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-500/20 transition"
          >
            <Link2 className="w-3.5 h-3.5" />
            Usar Cartões em Alimentação ({formatEUR(getMealCardsTotal(monthData.incomes))})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Salário Sofia */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <label className="block text-xs font-medium text-slate-500 mb-1">Salário Sofia (€)</label>
            <input
              type="number"
              step="0.01"
              value={monthData.incomes.salarioSofia || ''}
              onChange={(e) =>
                updateMonthlyIncome(mIdx, { salarioSofia: Number(e.target.value) || 0 })
              }
              className="w-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-bold tabular-nums"
            />
          </div>

          {/* Salário Patrick */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <label className="block text-xs font-medium text-slate-500 mb-1">Salário Patrick (€)</label>
            <input
              type="number"
              step="0.01"
              value={monthData.incomes.salarioPatrick || ''}
              onChange={(e) =>
                updateMonthlyIncome(mIdx, { salarioPatrick: Number(e.target.value) || 0 })
              }
              className="w-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-bold tabular-nums"
            />
          </div>

          {/* Cartão Refeição Trick */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-500">Cartão Ref. Trick</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={31}
                  placeholder="Dias"
                  value={monthData.incomes.cartaoRefeicaoTrickDays ?? ''}
                  onChange={(e) => handleMealDaysChange('trick', e.target.value)}
                  className="w-13 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px] tabular-nums text-center"
                />
                <span className="text-[10px] text-slate-400">dias</span>
              </div>
            </div>
            <input
              type="number"
              step="0.01"
              value={monthData.incomes.cartaoRefeicaoTrick || ''}
              onChange={(e) =>
                updateMonthlyIncome(mIdx, {
                  cartaoRefeicaoTrick: Number(e.target.value) || 0,
                  cartaoRefeicaoTrickDays: undefined,
                })
              }
              className="w-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-bold tabular-nums"
            />
          </div>

          {/* Cartão Refeição Fi */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-500">Cartão Ref. Fi</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={31}
                  placeholder="Dias"
                  value={monthData.incomes.cartaoRefeicaoFiDays ?? ''}
                  onChange={(e) => handleMealDaysChange('fi', e.target.value)}
                  className="w-13 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px] tabular-nums text-center"
                />
                <span className="text-[10px] text-slate-400">dias</span>
              </div>
            </div>
            <input
              type="number"
              step="0.01"
              value={monthData.incomes.cartaoRefeicaoFi || ''}
              onChange={(e) =>
                updateMonthlyIncome(mIdx, {
                  cartaoRefeicaoFi: Number(e.target.value) || 0,
                  cartaoRefeicaoFiDays: undefined,
                })
              }
              className="w-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm font-bold tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Main Split: Despesas (Left) + Extras (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Despesas Esperado vs Real */}
        <section className="xl:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base">Despesas — Esperado vs. Real</h2>
              <p className="text-xs text-slate-500">
                Toque numa categoria para ver ou adicionar recibos individuais
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {yearData.categories.map((cat) => {
              const esp = monthData.esperado[cat.id] || 0;
              const real = getCategoryReal(monthData, cat.id, cat.isExtras);
              const diff = round2(real - esp);
              const pct = esp > 0 ? Math.min(100, Math.round((real / esp) * 100)) : real > 0 ? 100 : 0;
              const isOver = real > esp + 0.01 && esp > 0;
              const isExpanded = expandedCat === cat.id;
              const items = cat.isExtras ? monthData.extras : monthData.entries[cat.id] || [];

              return (
                <div key={cat.id} className="transition">
                  <div
                    onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                    className="px-4 sm:px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate flex items-center gap-1.5">
                            {cat.name}
                            <span className="text-[11px] font-normal text-slate-400">
                              ({items.length})
                            </span>
                          </div>
                          {/* Progress Bar */}
                          <div className="w-28 sm:w-40 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOver ? 'bg-rose-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                        {/* Esperado inline editable */}
                        <div
                          className="text-right"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingEsperado(cat.id);
                            setEsperadoDraft(String(esp).replace('.', ','));
                          }}
                        >
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Esperado
                          </div>
                          {editingEsperado === cat.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={esperadoDraft}
                              onChange={(e) => setEsperadoDraft(e.target.value)}
                              onBlur={() => handleSaveEsperado(cat.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEsperado(cat.id);
                                if (e.key === 'Escape') setEditingEsperado(null);
                              }}
                              className="w-20 text-right rounded border border-emerald-500 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-xs font-bold tabular-nums"
                            />
                          ) : (
                            <div className="text-xs sm:text-sm font-medium tabular-nums text-slate-600 dark:text-slate-300 hover:text-emerald-600 underline decoration-dashed underline-offset-2">
                              {formatEUR(esp)}
                            </div>
                          )}
                        </div>

                        {/* Real */}
                        <div className="text-right min-w-[78px]">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Real
                          </div>
                          <div
                            className={`text-sm font-bold tabular-nums ${
                              isOver
                                ? 'text-rose-500'
                                : real > 0
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400'
                            }`}
                          >
                            {formatEUR(real)}
                          </div>
                          {diff !== 0 && (
                            <div
                              className={`text-[10px] tabular-nums ${
                                diff > 0 ? 'text-rose-500' : 'text-emerald-500'
                              }`}
                            >
                              {diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)}
                            </div>
                          )}
                        </div>

                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Itemized Entries Drawer */}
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
                        <div className="px-4 sm:px-5 pb-4 pt-2 bg-slate-50/80 dark:bg-slate-950/50 border-t border-slate-200/60 dark:border-slate-800/60 space-y-3">
                          {cat.isExtras ? (
                            <p className="text-xs text-slate-500">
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
                                      onSave={(patch) => updateCategoryEntry(mIdx, cat.id, item.id, patch)}
                                      onDelete={() => deleteCategoryEntry(mIdx, cat.id, item.id)}
                                    />
                                  ))}
                                </div>
                              )}

                              {/* Quick-add entry for this category */}
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                                <input
                                  type="text"
                                  value={catLabel}
                                  onChange={(e) => setCatLabel(e.target.value)}
                                  placeholder={`Descrição (ex: ${cat.name})`}
                                  className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                                />
                                <AmountInput
                                  value={catAmount}
                                  onChange={setCatAmount}
                                  placeholder="Valor ou 30+10"
                                  className="sm:col-span-5"
                                  onEnter={() => handleAddCatEntry(cat.id, cat.name)}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddCatEntry(cat.id, cat.name)}
                                  disabled={!evaluateMathExpression(catAmount).ok}
                                  className="pressable sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-4 h-4" />
                                  Juntar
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
        <section className="xl:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-pink-500" />
              <div>
                <h2 className="font-bold text-base">Extras — {MONTHS_PT[mIdx]}</h2>
                <p className="text-xs text-slate-500">{monthData.extras.length} movimentos</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Extras</div>
              <div className="text-base font-extrabold tabular-nums text-pink-600 dark:text-pink-400">
                {formatEUR(extrasTotal)}
              </div>
            </div>
          </div>

          {/* Add Extra Form */}
          <form
            onSubmit={handleAddExtra}
            className="p-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/70 dark:border-slate-800 space-y-2.5"
          >
            <input
              type="text"
              value={extraLabel}
              onChange={(e) => setExtraLabel(e.target.value)}
              placeholder="Novo extra (ex: Café, Farmácia, Prenda...)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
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
                className="h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center gap-1 transition shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>

          {/* Search */}
          {monthData.extras.length > 5 && (
            <div className="px-4 pt-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={extraSearch}
                  onChange={(e) => setExtraSearch(e.target.value)}
                  placeholder="Filtrar extras..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {/* Extras List */}
          <div className="p-4 space-y-2 max-h-[540px] overflow-y-auto">
            {filteredExtras.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Sem extras registados em {MONTHS_PT[mIdx]}.
              </div>
            ) : (
              filteredExtras.map((item) => (
                <InlineEntryRow
                  key={item.id}
                  entry={item}
                  variant="subtle"
                  defaultLabel="Extra"
                  onSave={(patch) => updateExtraEntry(mIdx, item.id, patch)}
                  onDelete={() => deleteExtraEntry(mIdx, item.id)}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
