import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { X, Plus } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { AmountInput } from './AmountInput';
import { evaluateMathExpression } from '../lib/mathExpr';
import { MONTHS_PT } from '../lib/format';
import {
  APPLE_SPRING,
  APPLE_SPRING_MOMENTUM,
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
  const [target, setTarget] = useState<TargetType>('extra');
  const [categoryId, setCategoryId] = useState<string>('gasolina');
  const [partner, setPartner] = useState(state.activeUser);
  const [label, setLabel] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [month, setMonth] = useState(state.activeMonth);

  // Keep month & partner synced whenever sheet opens
  useEffect(() => {
    if (open) {
      setMonth(state.activeMonth);
      setPartner(state.activeUser);
    }
  }, [open, state.activeMonth, state.activeUser]);

  // Escape to dismiss
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const nonExtraCategories = yearData.categories.filter((c) => !c.isExtras);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = evaluateMathExpression(amountRaw);
    if (!res.ok) return;

    const entry = {
      label:
        label.trim() ||
        (target === 'category'
          ? nonExtraCategories.find((c) => c.id === categoryId)?.name || 'Despesa'
          : target === 'personal'
          ? 'Gasto pessoal'
          : 'Extra'),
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
    setLabel('');
    setAmountRaw('');
    onClose();
  };

  // Apple WWDC §6: project resting endpoint from drag offset + release velocity
  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const projectedY = info.offset.y + projectMomentum(info.velocity.y, 0.99);
    if (projectedY > 110 || info.velocity.y > 650) {
      triggerHaptic('light');
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="quick-add-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-md p-0 sm:p-4"
        >
          <motion.div
            key="quick-add-sheet"
            initial={{ y: '100%', opacity: 0.85, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: '100%', opacity: 0.6, scale: 0.98 }}
            transition={APPLE_SPRING}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.12, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl apple-glass-sheet border border-slate-200/80 dark:border-slate-700/70 p-5 pb-safe touch-pan-x"
          >
            {/* Native iOS Grab Handle */}
            <div className="sm:hidden flex justify-center -mt-1.5 mb-3 cursor-grab active:cursor-grabbing">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600/80" />
            </div>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Registo Rápido</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {yearData.year} · {MONTHS_PT[month]}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="pressable p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Apple Sliding Segmented Control */}
              <div className="relative grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90">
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
                      className={`pressable relative z-10 py-2 text-xs font-semibold rounded-lg transition-colors ${
                        active
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="quick-add-segment"
                          transition={APPLE_SPRING_SNAPPY}
                          className="absolute inset-0 -z-10 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                        />
                      )}
                      {title}
                    </button>
                  );
                })}
              </div>

              {/* Month & Target Selector */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Mês</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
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
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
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
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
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
                <AmountInput
                  value={amountRaw}
                  onChange={setAmountRaw}
                  autoFocus
                  onEnter={handleSubmit}
                  onEscape={onClose}
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                transition={APPLE_SPRING_MOMENTUM}
                disabled={!evaluateMathExpression(amountRaw).ok}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold py-3 text-sm transition-colors shadow-sm shadow-emerald-600/20"
              >
                <Plus className="w-4 h-4" />
                Adicionar Registo
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
