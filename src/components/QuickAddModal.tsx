import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { AmountInput } from './AmountInput';
import { evaluateMathExpression } from '../lib/mathExpr';
import { MONTHS_PT } from '../lib/format';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
}

type TargetType = 'category' | 'extra' | 'personal';

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ open, onClose }) => {
  const { state, yearData, addCategoryEntry, addExtraEntry, addPersonalEntry } = useFinance();
  const [target, setTarget] = useState<TargetType>('extra');
  const [categoryId, setCategoryId] = useState<string>('gasolina');
  const [partner, setPartner] = useState(state.activeUser);
  const [label, setLabel] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [month, setMonth] = useState(state.activeMonth);

  if (!open) return null;

  const nonExtraCategories = yearData.categories.filter((c) => !c.isExtras);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(amountRaw);
    if (!res.ok) return;

    const entry = {
      label: label.trim() || (target === 'category' ? nonExtraCategories.find((c) => c.id === categoryId)?.name || 'Despesa' : 'Extra'),
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      date: new Date().toISOString().slice(0, 10),
      createdBy: state.activeUser,
    };

    if (target === 'extra') {
      addExtraEntry(month, entry);
    } else if (target === 'category') {
      addCategoryEntry(month, categoryId, entry);
    } else {
      addPersonalEntry(partner, month, entry);
    }

    setLabel('');
    setAmountRaw('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 animate-in fade-in slide-in-from-bottom-4 duration-150">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Registo Rápido</h2>
            <p className="text-xs text-slate-500">
              {yearData.year} · {MONTHS_PT[month]}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            {(
              [
                ['extra', 'Extras'],
                ['category', 'Categoria'],
                ['personal', 'Particular'],
              ] as const
            ).map(([key, title]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTarget(key)}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  target === key
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {title}
              </button>
            ))}
          </div>

          {/* Month & Target Selector */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Mês</label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
              >
                {MONTHS_PT.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
            </div>

            {target === 'category' && (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Categoria</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
                >
                  {nonExtraCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {target === 'personal' && (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Conta</label>
                <select
                  value={partner}
                  onChange={(e) => setPartner(e.target.value as 'patrick' | 'sofia')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
                >
                  <option value="patrick">Patrick</option>
                  <option value="sofia">Sofia</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Descrição</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={
                target === 'extra'
                  ? 'Ex: Café, Farmácia, Prenda...'
                  : target === 'category'
                  ? 'Ex: Galp, Continente, Portagem...'
                  : 'Ex: Cabeleireiro, Unhas, Zara...'
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Valor (€) — negativo para reembolso
            </label>
            <AmountInput value={amountRaw} onChange={setAmountRaw} autoFocus onEnter={handleSubmit} />
          </div>

          <button
            type="submit"
            disabled={!evaluateMathExpression(amountRaw).ok}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold py-3 text-sm transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Adicionar Registo
          </button>
        </form>
      </div>
    </div>
  );
};
