import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, RotateCcw, X, AlertCircle } from 'lucide-react';
import { APPLE_SPRING_SNAPPY } from '../lib/motion';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>, durationMs?: number) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const ms = durationMs ?? (toast.onUndo ? 6500 : 3200);
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      const timer = setTimeout(() => dismiss(id), ms);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed z-50 left-4 right-4 sm:left-auto sm:right-6 bottom-24 lg:bottom-6 sm:w-96 flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={APPLE_SPRING_SNAPPY}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex items-center justify-between gap-3 rounded-[14px] px-4 py-3 text-sm font-medium bg-[#181715] text-[#F7F5F0] dark:bg-[#F4F2EC] dark:text-[#181715] border border-white/10 dark:border-black/10 shadow-lg"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {t.tone === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-400 dark:text-rose-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-700 shrink-0" />
                )}
                <span className="truncate">{t.message}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {t.onUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      t.onUndo?.();
                      dismiss(t.id);
                    }}
                    className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 dark:bg-black/10 hover:bg-white/25 dark:hover:bg-black/20 text-xs font-bold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {t.undoLabel || 'Desfazer'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Fechar notificação"
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
