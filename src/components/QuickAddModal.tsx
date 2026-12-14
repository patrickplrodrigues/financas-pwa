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
      message: `Adicionado: ${finalLabel} (${formatEUR(res.value)})`,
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
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#181715]/55 backdrop-blur-xs p-0 sm:p-4"
        >
          <motion.div
            key="quick-add-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-add-title"
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={APPLE_SPRING}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.12, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[20px] sheet-surface p-5 sm:p-6 pb-safe touch-pan-x"
          >
            {/* Mobile Grab Handle */}
            <div className="sm:hidden flex justify-center -mt-1.5 mb-3 cursor-grab active:cursor-grabbing">
              <div className="w-10 h-1.5 rounded-full bg-stone-300 dark:bg-stone-600" />
            </div>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2
                  id="quick-add-title"
                  className="font-serif text-xl font-semibold text-[#181715] dark:text-[#F4F2EC]"
                >
                  Registo Rápido
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {yearData.year} · {MONTHS_PT[month]}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela de registo rápido"
                className="pressable p-2 rounded-full text-stone-600 dark:text-stone-400 hover:bg-[#F1EEE7] dark:hover:bg-[#23211E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Type Segmented Control */}
              <div className="relative grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F1EEE7] dark:bg-[#23211E]">
                {(
                  [
                    ['extra', 'Extras'],
                    ['category', 'Categoria'],
                    ['personal', 'Particular'],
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
                      className={`pressable relative z-10 py-2 text-xs font-semibold rounded-[9px] transition-colors ${
                        active
                          ? 'text-[#14532D] dark:text-emerald-400'
                          : 'text-stone-600 dark:text-stone-400 hover:text-[#181715] dark:hover:text-[#F4F2EC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="quick-add-segment"
                          transition={APPLE_SPRING_SNAPPY}
                          className="absolute inset-0 -z-10 rounded-[9px] bg-white dark:bg-[#1A1917] border border-[#E5E0D6] dark:border-[#2C2925]"
                        />
                      )}
                      {title}
                    </button>
                  );
                })}
              </div>

              {/* Amount first (natural finance entry flow, F22) */}
              <div>
                <label
                  htmlFor="qa-amount"
                  className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                >
                  Valor (€) — usa negativo para reembolso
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
                <label
                  htmlFor="qa-label"
                  className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                >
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
                  className="w-full rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Month & Target Selector */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="qa-month"
                    className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                  >
                    Mês
                  </label>
                  <select
                    id="qa-month"
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="w-full rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] px-3 py-2.5 text-sm"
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
                    <label
                      htmlFor="qa-category"
                      className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                    >
                      Categoria
                    </label>
                    <select
                      id="qa-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] px-3 py-2.5 text-sm"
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
                    <label
                      htmlFor="qa-partner"
                      className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1"
                    >
                      Conta
                    </label>
                    <select
                      id="qa-partner"
                      value={partner}
                      onChange={(e) => setPartner(e.target.value as 'patrick' | 'sofia')}
                      className="w-full rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] px-3 py-2.5 text-sm"
                    >
                      <option value="patrick">Patrick</option>
                      <option value="sofia">Sofia</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-12 gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!isAmountValid}
                  className="pressable col-span-8 flex items-center justify-center gap-2 rounded-[12px] bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold py-3 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar
                </button>
                <button
                  type="button"
                  disabled={!isAmountValid}
                  onClick={() => commitEntry(true)}
                  className="pressable col-span-4 rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] hover:bg-[#EAE6DC] dark:hover:bg-[#2C2925] disabled:opacity-40 text-xs font-bold py-3"
                  title="Guardar e manter aberto para o próximo talão"
                >
                  Guardar e +1
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
