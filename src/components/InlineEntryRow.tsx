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
      ? 'bg-white dark:bg-[#16181A]'
      : 'bg-[#F2F4F7] dark:bg-[#22252A]';

  if (editing) {
    return (
      <div
        className={`px-3 py-2.5 rounded-[14px] ${baseClass} ring-2 ring-[#0075EB]/30 space-y-2`}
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
            className="sm:col-span-6 rounded-[10px] bg-white dark:bg-[#16181A] px-2.5 py-2 text-xs sm:text-sm"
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
              className="pressable rev-btn-primary min-w-9 min-h-9 disabled:opacity-40 flex items-center justify-center"
              title="Guardar (Enter)"
              aria-label="Guardar alterações"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="pressable rev-btn-secondary min-w-9 min-h-9 flex items-center justify-center"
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
      ? 'text-[#00A86B] dark:text-[#22C55E]'
      : 'text-[#E53935]'
    : entry.amount < 0
    ? 'text-[#00A86B] dark:text-[#22C55E]'
    : '';

  const formattedAmount =
    signedAmount && entry.amount > 0 ? `+${formatEUR(entry.amount)}` : formatEUR(entry.amount);

  return (
    <div
      onDoubleClick={startEdit}
      className={`flex items-center justify-between gap-2 pl-3.5 pr-1.5 py-1.5 rounded-[14px] ${baseClass} text-xs sm:text-sm`}
    >
      <div className="min-w-0 py-1">
        <div className="font-medium truncate">{entry.label}</div>
        {entry.expression && (
          <div className="text-[11px] text-[#6B7280] dark:text-[#8E959E] font-mono truncate">
            ={entry.expression}
          </div>
        )}
        {showDate && entry.date && (
          <div className="text-[11px] text-[#6B7280] dark:text-[#8E959E]">{entry.date}</div>
        )}
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        <span className={`font-semibold tabular-nums mr-1.5 ${amountColorClass}`}>
          {formattedAmount}
        </span>
        <button
          type="button"
          onClick={startEdit}
          className="pressable min-w-9 min-h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8E959E] hover:bg-black/5 dark:hover:bg-white/10"
          title="Editar"
          aria-label={`Editar ${entry.label}`}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="pressable min-w-9 min-h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8E959E] hover:bg-[#E53935]/10 hover:text-[#E53935]"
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
