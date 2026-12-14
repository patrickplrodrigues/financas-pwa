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
          className={`w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] ${
            compact ? 'px-3 py-1.5 pr-8 text-xs sm:text-sm' : 'px-3.5 py-2.5 pr-10 text-sm'
          } tabular-nums text-[#191C1F] dark:text-white placeholder:text-[#8E959E] focus:outline-none focus:ring-2 focus:ring-[#0075EB]/30`}
        />
        <Calculator
          className={`${
            compact ? 'w-3.5 h-3.5 right-2.5' : 'w-4 h-4 right-3'
          } text-[#8E959E] absolute pointer-events-none`}
        />
      </div>
      {result && (
        <div className="mt-1 flex items-center justify-between text-xs px-1">
          {result.ok ? (
            <span className="text-[#00A86B] dark:text-[#22C55E] font-medium tabular-nums">
              {result.isExpression ? `= ${formatEUR(result.value)}` : formatEUR(result.value)}
            </span>
          ) : (
            <span className="text-[#E53935]">{result.error}</span>
          )}
          {!compact && <span className="text-[11px] text-[#8E959E]">Aceita +, -, *, /</span>}
        </div>
      )}
    </div>
  );
};
