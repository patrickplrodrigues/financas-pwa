import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronDown,
  ChevronRight,
  HandCoins,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { useToast } from '../components/ToastProvider';
import { getAnnualSummary, getMovementTotal } from '../lib/calculations';
import { formatEUR, MONTHS_PT } from '../lib/format';
import { evaluateMathExpression } from '../lib/mathExpr';
import { AmountInput } from '../components/AmountInput';
import { InlineEntryRow } from '../components/InlineEntryRow';
import { APPLE_SPRING_SNAPPY, triggerHaptic } from '../lib/motion';
import type { SavingsMovementKind } from '../types/finance';

const KIND_META: Record<
  SavingsMovementKind,
  { label: string; badge: string; icon: React.FC<{ className?: string }> }
> = {
  entrada: {
    label: 'Entradas Extraordinárias',
    badge: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    icon: ArrowUpCircle,
  },
  saida: {
    label: 'Saídas / Projetos & Viagens',
    badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
    icon: ArrowDownCircle,
  },
  investimento: {
    label: 'Investimentos',
    badge: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
    icon: TrendingUp,
  },
  emprestimo: {
    label: 'Empréstimos / A Receber',
    badge: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
    icon: HandCoins,
  },
};

export const SavingsPage: React.FC = () => {
  const {
    yearData,
    updateYearSettings,
    addSavingsMovement,
    addSavingsSubEntry,
    updateSavingsSubEntry,
    deleteSavingsSubEntry,
    deleteSavingsMovement,
  } = useFinance();

  const { showToast } = useToast();
  const summary = useMemo(() => getAnnualSummary(yearData), [yearData]);

  const [activeKind, setActiveKind] = useState<SavingsMovementKind>('saida');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add new movement
  const [newLabel, setNewLabel] = useState('');
  const [newAmount, setNewAmount] = useState('');

  // Add sub-entry to expanded movement
  const [subLabel, setSubLabel] = useState('');
  const [subAmount, setSubAmount] = useState('');

  const filteredMovements = useMemo(
    () => yearData.savingsMovements.filter((m) => m.kind === activeKind),
    [yearData.savingsMovements, activeKind]
  );

  const handleAddMovement = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(newAmount);
    if (!res.ok || !newLabel.trim()) return;
    addSavingsMovement(activeKind, newLabel.trim(), {
      label: newLabel.trim(),
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
    });
    triggerHaptic('success');
    showToast({ message: `Rubrica "${newLabel.trim()}" criada.`, tone: 'success' });
    setNewLabel('');
    setNewAmount('');
  };

  const handleAddSubEntry = (movementId: string, parentLabel: string) => {
    const res = evaluateMathExpression(subAmount);
    if (!res.ok) return;
    const finalLabel = subLabel.trim() || `${parentLabel} (parcela)`;
    addSavingsSubEntry(movementId, {
      label: finalLabel,
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
    });
    triggerHaptic('success');
    showToast({ message: `Parcela adicionada (${formatEUR(res.value)}).`, tone: 'success' });
    setSubLabel('');
    setSubAmount('');
  };

  const handleDeleteMovement = (movId: string, label: string) => {
    if (!window.confirm(`Apagar a rubrica "${label}" e todas as suas parcelas?`)) return;
    deleteSavingsMovement(movId);
    showToast({ message: `Rubrica "${label}" apagada.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Poupança {yearData.year}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cofre anual, subsídios, projetos, investimentos e património total
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
          <span className="text-xs font-medium text-slate-500">Poupança Inicial:</span>
          <input
            type="number"
            step="0.01"
            value={yearData.poupancaInicial}
            onChange={(e) => updateYearSettings({ poupancaInicial: Number(e.target.value) || 0 })}
            className="w-28 text-right bg-slate-50 dark:bg-slate-800 rounded-lg px-2 py-1 text-sm font-bold tabular-nums"
          />
          <span className="text-xs font-bold text-slate-400">€</span>
        </div>
      </div>

      {/* Top Balance Cards — single focal ledger-hero, clean ledger-cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="ledger-hero p-5">
          <div className="text-xs font-semibold text-emerald-200/85">Poupança Líquida</div>
          <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums mt-1">
            {formatEUR(summary.poupancaLiquida)}
          </div>
          <div className="text-[11px] text-emerald-100/75 mt-1">Disponível em conta</div>
        </div>

        <div className="ledger-card p-5">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">
            Património Total
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums mt-1">
            {formatEUR(summary.patrimonioTotal)}
          </div>
          <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
            c/ Investimentos e Empréstimos
          </div>
        </div>

        <div className="ledger-card p-5">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">
            Entradas Extra
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold tabular-nums text-[#14532D] dark:text-emerald-400 mt-1">
            +{formatEUR(summary.entradasExtra)}
          </div>
          <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
            + Mensal: {formatEUR(summary.somaPoupancaMensal)}
          </div>
        </div>

        <div className="ledger-card p-5">
          <div className="text-xs font-medium text-stone-600 dark:text-stone-400">
            Saídas & Investimentos
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400 mt-1">
            -{formatEUR(summary.saidasExtra)}
          </div>
          <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
            Invest: {formatEUR(summary.investimentos)} · Emprést.: {formatEUR(summary.emprestimos)}
          </div>
        </div>
      </div>

      {/* Main Split: Movements (Left) + Monthly Rollup (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 ledger-card overflow-hidden">
          {/* Kind Tabs */}
          <div className="p-3 border-b border-slate-200/70 dark:border-slate-800 flex gap-1.5 overflow-x-auto">
            {(['saida', 'entrada', 'investimento', 'emprestimo'] as SavingsMovementKind[]).map(
              (kind) => {
                const meta = KIND_META[kind];
                const Icon = meta.icon;
                const active = activeKind === kind;
                return (
                  <button
                    key={kind}
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveKind(kind);
                      setExpandedId(null);
                    }}
                    className={`pressable relative z-10 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                      active
                        ? 'text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="savings-kind-tab"
                        transition={APPLE_SPRING_SNAPPY}
                        className="absolute inset-0 -z-10 rounded-xl bg-slate-900 dark:bg-white shadow-xs"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5" />
                    {meta.label}
                  </button>
                );
              }
            )}
          </div>

          {/* Add New Movement Form */}
          <form
            onSubmit={handleAddMovement}
            className="p-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start"
          >
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={`Nova rubrica em ${KIND_META[activeKind].label}...`}
              className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
            />
            <AmountInput
              value={newAmount}
              onChange={setNewAmount}
              placeholder="Valor ou soma (ex: 100+250)"
              className="sm:col-span-5"
              onEnter={handleAddMovement}
            />
            <button
              type="submit"
              disabled={!newLabel.trim() || !evaluateMathExpression(newAmount).ok}
              className="sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-1 transition"
            >
              <Plus className="w-4 h-4" />
              Criar
            </button>
          </form>

          {/* Movements List */}
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {filteredMovements.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Sem movimentos nesta categoria para {yearData.year}.
              </div>
            ) : (
              filteredMovements.map((mov) => {
                const total = getMovementTotal(mov);
                const isExpanded = expandedId === mov.id;
                return (
                  <div key={mov.id}>
                    <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F7F5F0]/60 dark:hover:bg-[#23211E]/50">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId(isExpanded ? null : mov.id)}
                        className="flex-1 flex items-center gap-2.5 min-w-0 text-left py-0.5"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{mov.label}</div>
                          <div className="text-xs text-stone-600 dark:text-stone-400">
                            {mov.entries.length}{' '}
                            {mov.entries.length === 1 ? 'parcela' : 'parcelas'}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-sm tabular-nums">{formatEUR(total)}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteMovement(mov.id, mov.label)}
                          className="pressable min-w-9 min-h-9 rounded-[10px] flex items-center justify-center text-stone-500 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-400"
                          title="Apagar rubrica"
                          aria-label={`Apagar rubrica ${mov.label}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key={`mov-${mov.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={APPLE_SPRING_SNAPPY}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-4 pt-2 bg-slate-50/80 dark:bg-slate-950/50 border-t border-slate-200/60 dark:border-slate-800/60 space-y-2.5">
                            <div className="space-y-1.5">
                              {mov.entries.map((entry) => (
                                <InlineEntryRow
                                  key={entry.id}
                                  entry={entry}
                                  variant="card"
                                  defaultLabel={mov.label}
                                  onSave={(patch) => {
                                    updateSavingsSubEntry(mov.id, entry.id, patch);
                                    showToast({ message: 'Parcela atualizada.', tone: 'success' });
                                  }}
                                  onDelete={
                                    mov.entries.length > 1
                                      ? () => {
                                          deleteSavingsSubEntry(mov.id, entry.id);
                                          showToast({
                                            message: `Parcela apagada: ${entry.label}`,
                                            onUndo: () =>
                                              addSavingsSubEntry(mov.id, {
                                                label: entry.label,
                                                amount: entry.amount,
                                                expression: entry.expression,
                                                date: entry.date,
                                              }),
                                          });
                                        }
                                      : undefined
                                  }
                                />
                              ))}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                              <input
                                type="text"
                                value={subLabel}
                                onChange={(e) => setSubLabel(e.target.value)}
                                placeholder="Adicionar parcela / reembolso..."
                                className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                              />
                              <AmountInput
                                value={subAmount}
                                onChange={setSubAmount}
                                placeholder="Valor (negativo = reembolso)"
                                className="sm:col-span-5"
                                onEnter={() => handleAddSubEntry(mov.id, mov.label)}
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSubEntry(mov.id, mov.label)}
                                disabled={!evaluateMathExpression(subAmount).ok}
                                className="pressable sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs"
                              >
                                + Juntar
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Monthly Savings Rollup */}
        <section className="xl:col-span-4 ledger-card p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Poupança Mensal</h2>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              Mediana: {formatEUR(summary.medianaMensal)}
            </span>
          </div>

          <div className="divide-y divide-slate-200/60 dark:divide-slate-800/60 text-sm tabular-nums">
            {MONTHS_PT.map((mName, idx) => {
              const val = summary.monthlySavings[idx];
              return (
                <div key={mName} className="py-2 flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">{mName}</span>
                  <span
                    className={`font-semibold ${
                      val > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : val < 0
                        ? 'text-rose-500'
                        : 'text-slate-400'
                    }`}
                  >
                    {formatEUR(val)}
                  </span>
                </div>
              );
            })}
            <div className="pt-3 flex items-center justify-between font-extrabold text-base">
              <span>Soma Mensal</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatEUR(summary.somaPoupancaMensal)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
