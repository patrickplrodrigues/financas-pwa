import React from 'react';
import { Calculator } from 'lucide-react';
import { evaluateMathExpression } from '../lib/mathExpr';
import { formatEUR } from '../lib/format';

interface AmountInputProps {
  value: string;
  onChange: (raw: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  compact?: boolean;
  onEnter?: () => void;
  onEscape?: () => void;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  value,
  onChange,
  placeholder = 'Ex: 30+10,50 ou -15',
  autoFocus,
  className = '',
  compact = false,
  onEnter,
  onEscape,
}) => {
  const result = value.trim() ? evaluateMathExpression(value) : null;

  return (
    <div className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="text"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault();
              onEnter();
            } else if (e.key === 'Escape' && onEscape) {
              e.preventDefault();
              onEscape();
            }
          }}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 ${
            compact ? 'px-2.5 py-1.5 pr-8 text-xs sm:text-sm' : 'px-3.5 py-2.5 pr-10 text-sm'
          } tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20`}
        />
        <Calculator
          className={`${
            compact ? 'w-3.5 h-3.5 right-2.5' : 'w-4 h-4 right-3'
          } text-slate-400 absolute pointer-events-none`}
        />
      </div>
      {result && (
        <div className="mt-1 flex items-center justify-between text-xs px-1">
          {result.ok ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
              {result.isExpression ? `= ${formatEUR(result.value)}` : formatEUR(result.value)}
            </span>
          ) : (
            <span className="text-rose-500">{result.error}</span>
          )}
          {!compact && <span className="text-[11px] text-slate-400">Aceita somas (+, -, *, /)</span>}
        </div>
      )}
    </div>
  );
};
