import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { X, Plus } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { useToast } from './ToastProvider';
import { AmountInput } from './AmountInput';
import { evaluateMathExpression } from '../lib/mathExpr';
import { MONTHS_PT, formatEUR } from '../lib/format';
import {
  APPLE_SPRING,
  APPLE_SPRING_SNAPPY,
  projectMomentum,
  triggerHaptic,
} from '../lib/motion';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
}

type TargetType = 'category' | 'extra' | 'personal';

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ open, onClose }) => {
  const { state, yearData, addCategoryEntry, addExtraEntry, addPersonalEntry } = useFinance();
  const { showToast } = useToast();
  const [target, setTarget] = useState<TargetType>('extra');
  const [categoryId, setCategoryId] = useState<string>('gasolina');
  const [partner, setPartner] = useState(state.activeUser);
  const [label, setLabel] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [month, setMonth] = useState(state.activeMonth);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setMonth(state.activeMonth);
      setPartner(state.activeUser);
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [open, state.activeMonth, state.activeUser]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const nonExtraCategories = yearData.categories.filter((c) => !c.isExtras);

  const commitEntry = (keepOpen: boolean) => {
    const res = evaluateMathExpression(amountRaw);
    if (!res.ok) return;

    const finalLabel =
      label.trim() ||
      (target === 'category'
        ? nonExtraCategories.find((c) => c.id === categoryId)?.name || 'Despesa'
        : target === 'personal'
        ? 'Gasto pessoal'
        : 'Extra');

    const entry = {
      label: finalLabel,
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

    triggerHaptic('success');
    showToast({
      message: `${finalLabel} (${formatEUR(res.value)})`,
      tone: 'success',
    });
    setLabel('');
    setAmountRaw('');
    if (!keepOpen) onClose();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    commitEntry(false);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const projectedY = info.offset.y + projectMomentum(info.velocity.y, 0.99);
    if (projectedY > 110 || info.velocity.y > 650) {
      triggerHaptic('light');
      onClose();
    }
  };

  const isAmountValid = evaluateMathExpression(amountRaw).ok;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="quick-add-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
        >
          <motion.div
            key="quick-add-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-add-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={APPLE_SPRING}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.12, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] sheet-surface p-5 sm:p-6 pb-safe touch-pan-x"
          >
            <div className="sm:hidden flex justify-center -mt-1.5 mb-3">
              <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20" />
            </div>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 id="quick-add-title" className="font-display text-lg font-bold">
                  Novo registo
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#8E959E]">
                  {yearData.year} · {MONTHS_PT[month]}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="pressable w-9 h-9 rounded-full bg-[#F2F4F7] dark:bg-[#22252A] flex items-center justify-center text-[#6B7280] dark:text-[#8E959E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F2F4F7] dark:bg-[#22252A]">
                {(
                  [
                    ['extra', 'Extras'],
                    ['category', 'Categoria'],
                    ['personal', 'Pessoal'],
                  ] as const
                ).map(([key, title]) => {
                  const active = target === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setTarget(key);
                        triggerHaptic('light');
                      }}
                      className={`pressable relative z-10 py-2 text-xs font-semibold rounded-full transition-colors ${
                        active ? 'text-[#191C1F] dark:text-white' : 'text-[#6B7280] dark:text-[#8E959E]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="quick-add-segment"
                          transition={APPLE_SPRING_SNAPPY}
                          className="absolute inset-0 -z-10 rounded-full bg-white dark:bg-[#16181A] shadow-xs"
                        />
                      )}
                      {title}
                    </button>
                  );
                })}
              </div>

              <div>
                <label htmlFor="qa-amount" className="block text-xs font-medium text-[#6B7280] dark:text-[#8E959E] mb-1">
                  Valor (€)
                </label>
                <AmountInput
                  value={amountRaw}
                  onChange={setAmountRaw}
                  autoFocus
                  onEnter={handleSubmit}
                  onEscape={onClose}
                />
              </div>

              <div>
                <label htmlFor="qa-label" className="block text-xs font-medium text-[#6B7280] dark:text-[#8E959E] mb-1">
                  Descrição
                </label>
                <input
                  id="qa-label"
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
                  className="w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] px-3.5 py-2.5 text-sm placeholder:text-[#8E959E]"
                />
              </div>

              <div className={`grid gap-3 ${target === 'extra' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label htmlFor="qa-month" className="block text-xs font-medium text-[#6B7280] dark:text-[#8E959E] mb-1">
                    Mês
                  </label>
                  <select
                    id="qa-month"
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] px-3 py-2.5 text-sm"
                  >
                    {MONTHS_PT.map((mName, idx) => (
                      <option key={mName} value={idx} className="bg-white dark:bg-[#16181A]">
                        {mName}
                      </option>
                    ))}
                  </select>
                </div>

                {target === 'category' && (
                  <div>
                    <label htmlFor="qa-category" className="block text-xs font-medium text-[#6B7280] dark:text-[#8E959E] mb-1">
                      Categoria
                    </label>
                    <select
                      id="qa-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] px-3 py-2.5 text-sm"
                    >
                      {nonExtraCategories.map((c) => (
                        <option key={c.id} value={c.id} className="bg-white dark:bg-[#16181A]">
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {target === 'personal' && (
                  <div>
                    <label htmlFor="qa-partner" className="block text-xs font-medium text-[#6B7280] dark:text-[#8E959E] mb-1">
                      Conta
                    </label>
                    <select
                      id="qa-partner"
                      value={partner}
                      onChange={(e) => setPartner(e.target.value as 'patrick' | 'sofia')}
                      className="w-full rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A] px-3 py-2.5 text-sm"
                    >
                      <option value="patrick" className="bg-white dark:bg-[#16181A]">Patrick</option>
                      <option value="sofia" className="bg-white dark:bg-[#16181A]">Sofia</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-12 gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!isAmountValid}
                  className="pressable rev-btn-primary col-span-8 flex items-center justify-center gap-2 font-semibold py-3 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar
                </button>
                <button
                  type="button"
                  disabled={!isAmountValid}
                  onClick={() => commitEntry(true)}
                  className="pressable rev-btn-secondary col-span-4 text-xs font-semibold py-3"
                >
                  Guardar +1
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
