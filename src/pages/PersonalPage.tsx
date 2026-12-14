import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FolderHeart, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import {
  getPersonalAnnualTotals,
  getPersonalMonthTotals,
  getSideLedgerTotal,
} from '../lib/calculations';
import { formatEUR, MONTHS_PT, MONTHS_SHORT_PT } from '../lib/format';
import { evaluateMathExpression } from '../lib/mathExpr';
import { AmountInput } from '../components/AmountInput';
import { InlineEntryRow } from '../components/InlineEntryRow';
import { APPLE_SPRING_SNAPPY, triggerHaptic } from '../lib/motion';

export const PersonalPage: React.FC = () => {
  const {
    state,
    yearData,
    setActiveMonth,
    setActiveUser,
    updatePersonalAllowance,
    addPersonalEntry,
    updatePersonalEntry,
    deletePersonalEntry,
    addSideLedger,
    deleteSideLedger,
    addSideLedgerEntry,
    updateSideLedgerEntry,
    deleteSideLedgerEntry,
  } = useFinance();

  const partner = state.activeUser;
  const mIdx = state.activeMonth;

  const personalMonth = yearData.personal[partner][mIdx];
  const monthTotals = useMemo(() => getPersonalMonthTotals(personalMonth), [personalMonth]);
  const annualTotals = useMemo(
    () => getPersonalAnnualTotals(yearData, partner),
    [yearData, partner]
  );

  // Add personal expense
  const [label, setLabel] = useState('');
  const [amountRaw, setAmountRaw] = useState('');

  // Side ledgers
  const [newLedgerName, setNewLedgerName] = useState('');
  const [ledgerInputs, setLedgerInputs] = useState<Record<string, { label: string; amount: string }>>({});

  const handleAddPersonal = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(amountRaw);
    if (!res.ok) return;
    addPersonalEntry(partner, mIdx, {
      label: label.trim() || 'Gasto pessoal',
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: partner,
    });
    setLabel('');
    setAmountRaw('');
  };

  const handleAddLedger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLedgerName.trim()) return;
    addSideLedger(newLedgerName.trim(), partner);
    setNewLedgerName('');
  };

  const handleAddLedgerEntry = (ledgerId: string) => {
    const inp = ledgerInputs[ledgerId];
    if (!inp) return;
    const res = evaluateMathExpression(inp.amount);
    if (!res.ok) return;
    addSideLedgerEntry(ledgerId, {
      label: inp.label.trim() || 'Movimento',
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: partner,
    });
    setLedgerInputs((prev) => ({ ...prev, [ledgerId]: { label: '', amount: '' } }));
  };

  return (
    <div className="space-y-6">
      {/* Header + Partner Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight capitalize">
            Finanças {partner} · {yearData.year}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Mesada mensal, gastos individuais, sobra anual e cofres de terceiros
          </p>
        </div>

        <div className="relative inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start">
          {(['patrick', 'sofia'] as const).map((p) => {
            const active = partner === p;
            return (
              <button
                key={p}
                onClick={() => {
                  triggerHaptic('light');
                  setActiveUser(p);
                }}
                className={`pressable relative z-10 px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="personal-partner-pill"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                  />
                )}
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Month Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {MONTHS_SHORT_PT.map((mLabel, idx) => {
          const active = idx === mIdx;
          return (
            <button
              key={mLabel}
              onClick={() => {
                triggerHaptic('light');
                setActiveMonth(idx);
              }}
              className={`pressable relative z-10 px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                active
                  ? 'text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-emerald-500/40'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="personal-month-pill"
                  transition={APPLE_SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 rounded-xl bg-emerald-600 shadow-xs"
                />
              )}
              {mLabel}
            </button>
          );
        })}
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 mb-1">Valor Mensal ({MONTHS_SHORT_PT[mIdx]})</div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              step="0.01"
              value={personalMonth.allowance}
              onChange={(e) => updatePersonalAllowance(partner, mIdx, Number(e.target.value) || 0)}
              className="w-24 bg-slate-50 dark:bg-slate-800 rounded-lg px-2 py-1 text-lg font-extrabold tabular-nums"
            />
            <span className="text-sm font-bold text-slate-400">€</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Gasto Total ({MONTHS_SHORT_PT[mIdx]})</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">
            {formatEUR(monthTotals.gastoTotal)}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Valor Atual ({MONTHS_SHORT_PT[mIdx]})</div>
          <div
            className={`text-xl font-extrabold tabular-nums mt-1 ${
              monthTotals.valorAtual >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-500'
            }`}
          >
            {formatEUR(monthTotals.valorAtual)}
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4">
          <div className="text-xs opacity-90">Sobra Anual ({yearData.year})</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">
            {formatEUR(annualTotals.totalSobra)}
          </div>
          <div className="text-[11px] opacity-85 tabular-nums">
            Total gasto: {formatEUR(annualTotals.totalGasto)}
          </div>
        </div>
      </div>

      {/* Main Split: Monthly Gastos (Left) + Annual Sobra Table (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800">
            <h2 className="font-bold text-base">
              Gastos — {MONTHS_PT[mIdx]} ({partner === 'patrick' ? 'Patrick' : 'Sofia'})
            </h2>
            <p className="text-xs text-slate-500">
              Use valores negativos para acertos, reembolsos ou sobra transitada
            </p>
          </div>

          <form
            onSubmit={handleAddPersonal}
            className="p-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start"
          >
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Descrição (ex: Unhas, Zara, Cabeleireiro...)"
              className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
            />
            <AmountInput
              value={amountRaw}
              onChange={setAmountRaw}
              placeholder="Valor ou 12+20"
              className="sm:col-span-5"
              onEnter={handleAddPersonal}
            />
            <button
              type="submit"
              disabled={!evaluateMathExpression(amountRaw).ok}
              className="sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-1 transition"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          <div className="p-4 space-y-2">
            {personalMonth.entries.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Sem gastos registados em {MONTHS_PT[mIdx]}.
              </div>
            ) : (
              personalMonth.entries.map((entry) => (
                <InlineEntryRow
                  key={entry.id}
                  entry={entry}
                  variant="subtle"
                  defaultLabel="Gasto pessoal"
                  onSave={(patch) => updatePersonalEntry(partner, mIdx, entry.id, patch)}
                  onDelete={() => deletePersonalEntry(partner, mIdx, entry.id)}
                />
              ))
            )}
          </div>
        </section>

        {/* Annual Sobra Table */}
        <section className="xl:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
          <h2 className="font-bold text-base mb-3">Sobra Mensal ({yearData.year})</h2>
          <div className="divide-y divide-slate-200/60 dark:divide-slate-800/60 text-sm tabular-nums">
            {annualTotals.monthly.map((row) => (
              <div
                key={row.month}
                onClick={() => setActiveMonth(row.month)}
                className={`py-2 px-2 rounded-lg flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  row.month === mIdx ? 'bg-emerald-500/8 font-semibold' : ''
                }`}
              >
                <span>{MONTHS_PT[row.month]}</span>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-slate-400">{formatEUR(row.gastoTotal)}</span>
                  <span
                    className={`font-bold min-w-[72px] text-right ${
                      row.valorAtual >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500'
                    }`}
                  >
                    {formatEUR(row.valorAtual)}
                  </span>
                </div>
              </div>
            ))}
            <div className="pt-3 px-2 flex items-center justify-between font-extrabold text-base">
              <span>TOTAL SOBRA</span>
              <span
                className={
                  annualTotals.totalSobra >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }
              >
                {formatEUR(annualTotals.totalSobra)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Side Ledgers / Cofres Terceiros (e.g., Poupanças mãe) */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderHeart className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-bold text-lg">Cofres & Contas Terceiros</h2>
              <p className="text-xs text-slate-500">
                Ex: Poupanças mãe ou valores guardados para familiares/objetivos
              </p>
            </div>
          </div>

          <form onSubmit={handleAddLedger} className="flex gap-2">
            <input
              type="text"
              value={newLedgerName}
              onChange={(e) => setNewLedgerName(e.target.value)}
              placeholder="Novo cofre..."
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              disabled={!newLedgerName.trim()}
              className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              + Criar Cofre
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {state.sideLedgers.map((ledger) => {
            const total = getSideLedgerTotal(ledger);
            const inp = ledgerInputs[ledger.id] || { label: '', amount: '' };
            return (
              <div
                key={ledger.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-base">{ledger.name}</div>
                    <div className="text-xs text-slate-400 capitalize">
                      Conta: {ledger.owner} · {ledger.entries.length} movimentos
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatEUR(total)}
                    </span>
                    <button
                      onClick={() => deleteSideLedger(ledger.id)}
                      className="p-1 text-slate-400 hover:text-rose-500"
                      title="Apagar cofre"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                  <input
                    type="text"
                    value={inp.label}
                    onChange={(e) =>
                      setLedgerInputs((prev) => ({
                        ...prev,
                        [ledger.id]: { ...inp, label: e.target.value },
                      }))
                    }
                    placeholder="Descrição (ex: Mbway, Dinheiro...)"
                    className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                  />
                  <AmountInput
                    value={inp.amount}
                    onChange={(val) =>
                      setLedgerInputs((prev) => ({
                        ...prev,
                        [ledger.id]: { ...inp, amount: val },
                      }))
                    }
                    placeholder="+200 ou -100"
                    className="sm:col-span-5"
                    onEnter={() => handleAddLedgerEntry(ledger.id)}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddLedgerEntry(ledger.id)}
                    disabled={!evaluateMathExpression(inp.amount).ok}
                    className="sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs"
                  >
                    + Add
                  </button>
                </div>

                <div className="p-4 space-y-1.5 max-h-64 overflow-y-auto">
                  {ledger.entries.map((entry) => (
                    <InlineEntryRow
                      key={entry.id}
                      entry={entry}
                      variant="subtle"
                      signedAmount
                      showDate
                      defaultLabel="Movimento"
                      onSave={(patch) => updateSideLedgerEntry(ledger.id, entry.id, patch)}
                      onDelete={() => deleteSideLedgerEntry(ledger.id, entry.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
