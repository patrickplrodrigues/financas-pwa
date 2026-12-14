import React, { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import type { LineEntry } from '../types/finance';
import { formatEUR } from '../lib/format';
import { evaluateMathExpression } from '../lib/mathExpr';
import { triggerHaptic } from '../lib/motion';
import { AmountInput } from './AmountInput';

interface InlineEntryRowProps {
  entry: LineEntry;
  onSave: (patch: Partial<LineEntry>) => void;
  onDelete?: () => void;
  /** Visual container variant */
  variant?: 'card' | 'subtle';
  /** Show +/- sign with green/red coloring (e.g. side ledgers) */
  signedAmount?: boolean;
  /** Show entry.date below label when present */
  showDate?: boolean;
  /** Fallback label if user clears description */
  defaultLabel?: string;
}

export const InlineEntryRow: React.FC<InlineEntryRowProps> = ({
  entry,
  onSave,
  onDelete,
  variant = 'subtle',
  signedAmount = false,
  showDate = false,
  defaultLabel = 'Registo',
}) => {
  const [editing, setEditing] = useState(false);
  const [labelDraft, setLabelDraft] = useState('');
  const [amountDraft, setAmountDraft] = useState('');

  const startEdit = () => {
    setLabelDraft(entry.label);
    setAmountDraft(entry.expression || String(entry.amount).replace('.', ','));
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const parsed = evaluateMathExpression(amountDraft);

  const commitEdit = () => {
    const res = evaluateMathExpression(amountDraft);
    if (!res.ok) return;
    onSave({
      label: labelDraft.trim() || defaultLabel,
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
    });
    triggerHaptic('success');
    setEditing(false);
  };

  const baseClass =
    variant === 'card'
      ? 'bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800'
      : 'bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800';

  if (editing) {
    return (
      <div
        className={`px-3 py-2.5 rounded-xl ${baseClass} ring-2 ring-emerald-500/30 border-emerald-500/60 space-y-2`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
          <input
            type="text"
            autoFocus
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitEdit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
              }
            }}
            placeholder="Descrição"
            className="sm:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs sm:text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <AmountInput
            value={amountDraft}
            onChange={setAmountDraft}
            placeholder="Valor ou soma"
            compact
            className="sm:col-span-4"
            onEnter={commitEdit}
            onEscape={cancelEdit}
          />
          <div className="sm:col-span-2 flex items-center justify-end gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={commitEdit}
              disabled={!parsed.ok}
              className="pressable p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white"
              title="Guardar (Enter)"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="pressable p-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
              title="Cancelar (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const amountColorClass = signedAmount
    ? entry.amount >= 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-rose-500'
    : entry.amount < 0
    ? 'text-emerald-500'
    : '';

  const formattedAmount =
    signedAmount && entry.amount > 0 ? `+${formatEUR(entry.amount)}` : formatEUR(entry.amount);

  return (
    <div
      onDoubleClick={startEdit}
      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl ${baseClass} text-xs sm:text-sm`}
    >
      <div className="min-w-0">
        <div className="font-medium truncate">{entry.label}</div>
        {entry.expression && (
          <div className="text-[11px] text-slate-400 font-mono truncate">={entry.expression}</div>
        )}
        {showDate && entry.date && <div className="text-[11px] text-slate-400">{entry.date}</div>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`font-bold tabular-nums mr-0.5 ${amountColorClass}`}>
          {formattedAmount}
        </span>
        <button
          type="button"
          onClick={startEdit}
          className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
          title="Editar"
          aria-label="Editar registo"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="p-1 text-slate-400 hover:text-rose-500 transition"
            title="Apagar"
            aria-label="Apagar registo"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
