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
  variant?: 'card' | 'subtle';
  signedAmount?: boolean;
  showDate?: boolean;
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
      ? 'bg-white dark:bg-[#1A1917] border border-[#E5E0D6] dark:border-[#2C2925]'
      : 'bg-[#F7F5F0] dark:bg-[#23211E] border border-[#E5E0D6]/80 dark:border-[#2C2925]';

  if (editing) {
    return (
      <div
        className={`px-3 py-2.5 rounded-[12px] ${baseClass} ring-2 ring-[#14532D]/25 dark:ring-emerald-400/25 border-[#14532D] dark:border-emerald-500 space-y-2`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
          <input
            type="text"
            autoFocus
            aria-label="Editar descrição"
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
            className="sm:col-span-6 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-2.5 py-2 text-xs sm:text-sm"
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
              className="pressable min-w-9 min-h-9 rounded-[10px] bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 disabled:opacity-40 text-white flex items-center justify-center"
              title="Guardar (Enter)"
              aria-label="Guardar alterações"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="pressable min-w-9 min-h-9 rounded-[10px] bg-[#E5E0D6] dark:bg-[#2C2925] text-[#181715] dark:text-[#F4F2EC] flex items-center justify-center"
              title="Cancelar (Esc)"
              aria-label="Cancelar edição"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const amountColorClass = signedAmount
    ? entry.amount >= 0
      ? 'text-[#14532D] dark:text-emerald-400'
      : 'text-rose-700 dark:text-rose-400'
    : entry.amount < 0
    ? 'text-[#14532D] dark:text-emerald-400'
    : '';

  const formattedAmount =
    signedAmount && entry.amount > 0 ? `+${formatEUR(entry.amount)}` : formatEUR(entry.amount);

  return (
    <div
      onDoubleClick={startEdit}
      className={`flex items-center justify-between gap-2 pl-3.5 pr-1.5 py-1.5 rounded-[12px] ${baseClass} text-xs sm:text-sm`}
    >
      <div className="min-w-0 py-1">
        <div className="font-medium truncate">{entry.label}</div>
        {entry.expression && (
          <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono truncate">
            ={entry.expression}
          </div>
        )}
        {showDate && entry.date && (
          <div className="text-[11px] text-stone-600 dark:text-stone-400">{entry.date}</div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className={`font-bold tabular-nums mr-1.5 ${amountColorClass}`}>
          {formattedAmount}
        </span>
        <button
          type="button"
          onClick={startEdit}
          className="pressable min-w-9 min-h-9 rounded-[10px] flex items-center justify-center text-stone-600 dark:text-stone-400 hover:bg-[#EAE6DC] dark:hover:bg-[#2C2925] hover:text-[#14532D] dark:hover:text-emerald-400"
          title="Editar"
          aria-label={`Editar ${entry.label}`}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="pressable min-w-9 min-h-9 rounded-[10px] flex items-center justify-center text-stone-500 dark:text-stone-400 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-400"
            title="Apagar"
            aria-label={`Apagar ${entry.label}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
