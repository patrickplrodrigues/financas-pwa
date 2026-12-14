import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Landmark,
  Link2,
  Plus,
  Search,
  Wallet,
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

export const MonthlyPage: React.FC<{ onNavigate?: (tab: NavTab) => void }> = () => {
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

  // Clean 2-tab focus: Categorias vs Extras (one list at a time)
  const [activeTab, setActiveTab] = useState<'categories' | 'extras'>('categories');
  const [openPanel, setOpenPanel] = useState<'none' | 'incomes' | 'bank'>('none');

  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [editingEsperado, setEditingEsperado] = useState<string | null>(null);
  const [esperadoDraft, setEsperadoDraft] = useState('');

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
    if (!res.ok) return;
    updateEsperado(mIdx, catId, res.value);
    setEditingEsperado(null);
    showToast({ message: `Previsto atualizado (${formatEUR(res.value)}).`, tone: 'success' });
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
    showToast({ message: `${finalLabel} (${formatEUR(res.value)})`, tone: 'success' });
    setCatLabel('');
    setCatAmount('');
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
    showToast({ message: `${finalLabel} (${formatEUR(res.value)})`, tone: 'success' });
    setExtraLabel('');
    setExtraAmount('');
  };

  const handleCopyEsperado = () => {
    if (
      totals.despesaEsperado > 0 &&
      !window.confirm(`Copiar previstos de ${MONTHS_PT[mIdx - 1]} para ${MONTHS_PT[mIdx]}?`)
    ) {
      return;
    }
    copyEsperadoFromPreviousMonth(mIdx);
    showToast({ message: `Previstos copiados de ${MONTHS_PT[mIdx - 1]}.`, tone: 'success' });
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
      message: `Alimentação: ${formatEUR(mealTotal)}`,
      tone: 'success',
      onUndo: () => updateEsperado(mIdx, 'alimentacao', prevVal),
    });
  };

  const atualOrdem = monthData.atualOrdem;
  const hasAtual = atualOrdem !== undefined;
  const diff = hasAtual ? round2(atualOrdem - totals.poupancaReal) : 0;
  const isMatched = hasAtual && Math.abs(diff) < 0.01;

  return (
    <div className="space-y-5">
      {/* Clean Month Stepper: < Dezembro 2026 > */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={mIdx === 0}
          onClick={() => {
            setActiveMonth(mIdx - 1);
            setExpandedCat(null);
          }}
          aria-label="Mês anterior"
          className="pressable w-10 h-10 rounded-full rev-card flex items-center justify-center disabled:opacity-30"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <select
            aria-label="Escolher mês"
            value={mIdx}
            onChange={(e) => {
              setActiveMonth(Number(e.target.value));
              setExpandedCat(null);
            }}
            className="font-display text-xl sm:text-2xl font-bold bg-transparent text-center cursor-pointer"
          >
            {MONTHS_PT.map((name, idx) => (
              <option key={name} value={idx} className="text-black dark:text-white bg-white dark:bg-[#16181A]">
                {name} {yearData.year}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={mIdx === 11}
          onClick={() => {
            setActiveMonth(mIdx + 1);
            setExpandedCat(null);
          }}
          aria-label="Mês seguinte"
          className="pressable w-10 h-10 rounded-full rev-card flex items-center justify-center disabled:opacity-30"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Single Clean Summary Card (3 numbers + 2 quiet triggers for Entradas & Banco) */}
      <section className="rev-card p-5 space-y-4">
        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Entradas</div>
            <div className="text-base sm:text-lg font-bold mt-0.5">
              {formatEUR(totals.totalEntradas)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Gasto</div>
            <div className="text-base sm:text-lg font-bold mt-0.5">
              {formatEUR(totals.despesaReal)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Sobra</div>
            <div
              className={`text-base sm:text-lg font-bold mt-0.5 ${
                totals.poupancaReal >= 0
                  ? 'text-[#00A86B] dark:text-[#22C55E]'
                  : 'text-[#E53935]'
              }`}
            >
              {formatEUR(totals.poupancaReal)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOpenPanel(openPanel === 'incomes' ? 'none' : 'incomes')}
            className={`pressable px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 ${
              openPanel === 'incomes' ? 'rev-btn-primary' : 'rev-btn-secondary'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Entradas
          </button>

          <button
            type="button"
            onClick={() => setOpenPanel(openPanel === 'bank' ? 'none' : 'bank')}
            className={`pressable px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 ${
              openPanel === 'bank' ? 'rev-btn-primary' : 'rev-btn-secondary'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            {hasAtual
              ? isMatched
                ? 'Banco ✓'
                : `Banco (${diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)})`
              : 'Saldo Banco'}
          </button>

          {mIdx > 0 && (
            <button
              type="button"
              onClick={handleCopyEsperado}
              className="pressable rev-btn-secondary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar {MONTHS_SHORT_PT[mIdx - 1]}
            </button>
          )}
        </div>

        {/* Optional Entradas Panel */}
        {openPanel === 'incomes' && (
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#6B7280] dark:text-[#8E959E]">
                Refeição: Patrick {formatEUR(yearData.mealRateTrick)}/dia · Sofia{' '}
                {formatEUR(yearData.mealRateFi)}/dia
              </span>
              <button
                type="button"
                onClick={handleSyncAlimentacao}
                className="text-xs font-semibold text-[#0075EB] dark:text-[#3B9EFF] inline-flex items-center gap-1"
              >
                <Link2 className="w-3.5 h-3.5" />
                Usar em Alimentação ({formatEUR(getMealCardsTotal(monthData.incomes))})
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
                <label htmlFor="inc-sofia" className="block text-[11px] text-[#6B7280] dark:text-[#8E959E] mb-1">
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
                  className="w-full bg-transparent text-sm font-bold tabular-nums"
                />
              </div>
              <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
                <label htmlFor="inc-patrick" className="block text-[11px] text-[#6B7280] dark:text-[#8E959E] mb-1">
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
                  className="w-full bg-transparent text-sm font-bold tabular-nums"
                />
              </div>
              <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="inc-meal-p" className="text-[11px] text-[#6B7280] dark:text-[#8E959E]">
                    Ref. Patrick
                  </label>
                  <input
                    type="number"
                    aria-label="Dias Patrick"
                    placeholder="dias"
                    value={monthData.incomes.cartaoRefeicaoTrickDays ?? ''}
                    onChange={(e) => handleMealDaysChange('trick', e.target.value)}
                    className="w-11 text-right bg-white dark:bg-[#16181A] rounded px-1 text-[11px] tabular-nums"
                  />
                </div>
                <input
                  id="inc-meal-p"
                  type="number"
                  step="0.01"
                  value={monthData.incomes.cartaoRefeicaoTrick || ''}
                  onChange={(e) =>
                    updateMonthlyIncome(mIdx, {
                      cartaoRefeicaoTrick: Number(e.target.value) || 0,
                      cartaoRefeicaoTrickDays: undefined,
                    })
                  }
                  className="w-full bg-transparent text-sm font-bold tabular-nums"
                />
              </div>
              <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="inc-meal-s" className="text-[11px] text-[#6B7280] dark:text-[#8E959E]">
                    Ref. Sofia
                  </label>
                  <input
                    type="number"
                    aria-label="Dias Sofia"
                    placeholder="dias"
                    value={monthData.incomes.cartaoRefeicaoFiDays ?? ''}
                    onChange={(e) => handleMealDaysChange('fi', e.target.value)}
                    className="w-11 text-right bg-white dark:bg-[#16181A] rounded px-1 text-[11px] tabular-nums"
                  />
                </div>
                <input
                  id="inc-meal-s"
                  type="number"
                  step="0.01"
                  value={monthData.incomes.cartaoRefeicaoFi || ''}
                  onChange={(e) =>
                    updateMonthlyIncome(mIdx, {
                      cartaoRefeicaoFi: Number(e.target.value) || 0,
                      cartaoRefeicaoFiDays: undefined,
                    })
                  }
                  className="w-full bg-transparent text-sm font-bold tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {/* Optional Bank Reconciliation Panel */}
        {openPanel === 'bank' && (
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="atual-ordem" className="text-xs font-medium text-[#6B7280] dark:text-[#8E959E]">
                Atual Ordem (€):
              </label>
              <input
                id="atual-ordem"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={atualOrdem ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') updateAtualOrdem(mIdx, undefined);
                  else {
                    const num = Number(raw);
                    if (Number.isFinite(num)) updateAtualOrdem(mIdx, num);
                  }
                }}
                className="w-28 rounded-full bg-[#F2F4F7] dark:bg-[#22252A] px-3 py-1.5 text-sm font-bold text-right tabular-nums"
              />
              {hasAtual && (
                <button
                  type="button"
                  onClick={() => updateAtualOrdem(mIdx, undefined)}
                  aria-label="Limpar saldo"
                  className="p-1.5 text-[#8E959E]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {hasAtual &&
              (isMatched ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00A86B]">
                  <CheckCircle2 className="w-4 h-4" /> Reconciliado
                </span>
              ) : (
                <span className="text-xs font-semibold tabular-nums text-[#E53935]">
                  Diferença: {diff > 0 ? `+${formatEUR(diff)}` : formatEUR(diff)}
                </span>
              ))}
          </div>
        )}
      </section>

      {/* Revolut 2-Tab Segmented Switcher: Categorias | Extras */}
      <div className="relative grid grid-cols-2 p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
        {(
          [
            ['categories', 'Categorias'],
            ['extras', `Extras (${monthData.extras.length})`],
          ] as const
        ).map(([key, label]) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setActiveTab(key);
              }}
              className={`pressable relative z-10 py-2 text-xs font-semibold rounded-full transition-colors ${
                active ? 'text-[#191C1F] dark:text-white' : 'text-[#6B7280] dark:text-[#8E959E]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="monthly-tab-pill"
                  transition={APPLE_SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 rounded-full bg-white dark:bg-[#22252A] shadow-xs"
                />
              )}
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Categories List */}
      {activeTab === 'categories' ? (
        <section className="rev-card overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.06]">
          {yearData.categories.map((cat) => {
            const esp = monthData.esperado[cat.id] || 0;
            const real = getCategoryReal(monthData, cat.id, cat.isExtras);
            const isOver = real > esp + 0.01 && esp > 0;
            const isExpanded = expandedCat === cat.id;
            const items = cat.isExtras ? monthData.extras : monthData.entries[cat.id] || [];

            return (
              <div key={cat.id}>
                <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      if (cat.isExtras) setActiveTab('extras');
                      else setExpandedCat(isExpanded ? null : cat.id);
                    }}
                    className="flex-1 flex items-center gap-3 min-w-0 text-left"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{cat.name}</div>
                      <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">
                        {items.length} {items.length === 1 ? 'registo' : 'registos'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          isOver ? 'text-[#E53935]' : ''
                        }`}
                      >
                        {formatEUR(real)}
                      </div>
                      {editingEsperado === cat.id ? (
                        <input
                          type="text"
                          autoFocus
                          aria-label={`Previsto ${cat.name}`}
                          value={esperadoDraft}
                          onChange={(e) => setEsperadoDraft(e.target.value)}
                          onBlur={() => handleSaveEsperado(cat.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEsperado(cat.id);
                            if (e.key === 'Escape') setEditingEsperado(null);
                          }}
                          className="w-18 text-right rounded bg-[#F2F4F7] dark:bg-[#22252A] px-1.5 py-0.5 text-xs font-semibold tabular-nums"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEsperado(cat.id);
                            setEsperadoDraft(String(esp).replace('.', ','));
                          }}
                          className="text-[11px] text-[#6B7280] dark:text-[#8E959E] hover:text-[#0075EB] tabular-nums"
                        >
                          de {formatEUR(esp)}
                        </button>
                      )}
                    </div>

                    {cat.isExtras ? (
                      <ChevronRight className="w-4 h-4 text-[#8E959E]" />
                    ) : (
                      <ChevronDown
                        className={`w-4 h-4 text-[#8E959E] transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && !cat.isExtras && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={APPLE_SPRING_SNAPPY}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-2 bg-[#F2F4F7]/60 dark:bg-black/30 space-y-2.5">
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
                                  showToast({ message: 'Atualizado.', tone: 'success' });
                                }}
                                onDelete={() => {
                                  deleteCategoryEntry(mIdx, cat.id, item.id);
                                  showToast({
                                    message: `Apagado: ${item.label}`,
                                    onUndo: () =>
                                      addCategoryEntry(mIdx, cat.id, {
                                        label: item.label,
                                        amount: item.amount,
                                        expression: item.expression,
                                        date: item.date,
                                        createdBy: item.createdBy,
                                      }),
                                  });
                                }}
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
                            placeholder="Descrição..."
                            className="sm:col-span-5 rev-input px-3.5 py-2.5 text-sm"
                          />
                          <AmountInput
                            value={catAmount}
                            onChange={setCatAmount}
                            placeholder="Valor"
                            className="sm:col-span-4"
                            onEnter={() => handleAddCatEntry(cat.id, cat.name)}
                          />
                          <button
                            type="button"
                            onClick={() => handleAddCatEntry(cat.id, cat.name)}
                            disabled={!evaluateMathExpression(catAmount).ok}
                            className="pressable rev-btn-primary sm:col-span-3 h-[42px] text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Plus className="w-4 h-4" />
                            Adicionar
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </section>
      ) : (
        /* Tab 2: Extras List */
        <section className="rev-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Extras de {MONTHS_PT[mIdx]}</span>
            <span className="text-sm font-bold tabular-nums">{formatEUR(extrasTotal)}</span>
          </div>

          <form onSubmit={handleAddExtra} className="space-y-2.5">
            <input
              type="text"
              aria-label="Descrição do extra"
              value={extraLabel}
              onChange={(e) => setExtraLabel(e.target.value)}
              placeholder="Descrição (ex: Café, Farmácia, Prenda...)"
              className="w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] px-3.5 py-2.5 text-sm"
            />
            <div className="flex gap-2 items-start">
              <AmountInput
                value={extraAmount}
                onChange={setExtraAmount}
                placeholder="Valor ou 4,50+2,10"
                className="flex-1"
                onEnter={handleAddExtra}
              />
              <button
                type="submit"
                disabled={!evaluateMathExpression(extraAmount).ok}
                className="pressable rev-btn-primary h-[42px] px-5 text-sm font-semibold disabled:opacity-40 shrink-0"
              >
                Adicionar
              </button>
            </div>
          </form>

          {monthData.extras.length > 5 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8E959E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Pesquisar extras"
                value={extraSearch}
                onChange={(e) => setExtraSearch(e.target.value)}
                placeholder="Pesquisar..."
                className="w-full rounded-full bg-[#F2F4F7] dark:bg-[#22252A] pl-9 pr-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5">
            {filteredExtras.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#6B7280] dark:text-[#8E959E]">
                Sem extras em {MONTHS_PT[mIdx]}.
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
                    showToast({ message: 'Atualizado.', tone: 'success' });
                  }}
                  onDelete={() => {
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
                  }}
                />
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
