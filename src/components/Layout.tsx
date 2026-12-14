import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CalendarDays,
  Cloud,
  CloudOff,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plane,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Table2,
  User,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { useToast } from './ToastProvider';
import { APPLE_SPRING_SNAPPY, triggerHaptic } from '../lib/motion';
import { QuickAddModal } from './QuickAddModal';

export type NavTab =
  | 'dashboard'
  | 'monthly'
  | 'annual'
  | 'savings'
  | 'personal'
  | 'trips'
  | 'settings';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Resumo', shortLabel: 'Resumo', icon: LayoutDashboard },
  { id: 'monthly', label: 'Mensal', shortLabel: 'Mensal', icon: CalendarDays },
  { id: 'annual', label: 'Grelha Anual', shortLabel: 'Anual', icon: Table2 },
  { id: 'savings', label: 'Poupança', shortLabel: 'Poupança', icon: PiggyBank },
  { id: 'personal', label: 'Particulares', shortLabel: 'Pessoal', icon: User },
  { id: 'trips', label: 'Viagens & Eventos', shortLabel: 'Viagens', icon: Plane },
  { id: 'settings', label: 'Definições', shortLabel: 'Definições', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const {
    state,
    theme,
    toggleTheme,
    syncStatus,
    setActiveYear,
    setActiveUser,
    createFiscalYear,
    pushStateToSupabase,
  } = useFinance();
  const { showToast } = useToast();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // Global keyboard shortcut "N" to open Quick Add when not typing in an input (F21)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const availableYears = Object.keys(state.years)
    .map(Number)
    .sort((a, b) => b - a);

  const handleCreateNextYear = () => {
    const nextYear = Math.max(...availableYears) + 1;
    if (!window.confirm(`Criar o ano fiscal ${nextYear} com base nas categorias atuais?`)) {
      return;
    }
    createFiscalYear(nextYear);
    showToast({ message: `Ano ${nextYear} criado com sucesso.`, tone: 'success' });
  };

  const handleRetrySync = async () => {
    const err = await pushStateToSupabase();
    if (err) {
      showToast({ message: `Falha ao sincronizar: ${err}`, tone: 'error' });
    } else {
      showToast({ message: 'Dados sincronizados com sucesso.', tone: 'success' });
    }
  };

  const renderSyncBadge = (compact = false) => {
    if (syncStatus.error) {
      return (
        <button
          type="button"
          role="alert"
          onClick={handleRetrySync}
          className="pressable inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline"
          title={syncStatus.error}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{compact ? 'Erro sync' : 'Erro · Tentar novamente'}</span>
        </button>
      );
    }
    if (syncStatus.syncing) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          {!compact && <span>A sincronizar…</span>}
        </span>
      );
    }
    if (syncStatus.mode === 'supabase' && syncStatus.householdId) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] dark:bg-emerald-400" />
          <Cloud className="w-3.5 h-3.5 shrink-0" />
          {!compact && <span>Sincronizado</span>}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400">
        <CloudOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        {!compact && <span>Modo local</span>}
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row app-canvas text-[#181715] dark:text-[#F4F2EC]">
      {/* Desktop Sidebar — calm editorial ledger navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E5E0D6] dark:border-[#2C2925] bg-[#FFFFFF] dark:bg-[#1A1917] z-30">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-[#E5E0D6] dark:border-[#2C2925]">
          <div className="w-9 h-9 rounded-[11px] bg-[#143326] text-[#F7F5F0] flex items-center justify-center font-serif font-semibold text-lg">
            €
          </div>
          <div>
            <div className="font-serif font-semibold text-lg leading-tight tracking-tight">
              Finanças
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-400">Patrick & Sofia</div>
          </div>
        </div>

        {/* Year + Partner Controls */}
        <div className="p-4 space-y-2.5 border-b border-[#E5E0D6] dark:border-[#2C2925]">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Selecionar ano fiscal"
              value={state.activeYear}
              onChange={(e) => setActiveYear(Number(e.target.value))}
              className="flex-1 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] px-3 py-2 text-sm font-semibold tabular-nums"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Ano {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCreateNextYear}
              title="Criar próximo ano fiscal"
              aria-label="Criar próximo ano fiscal"
              className="pressable p-2 rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] hover:bg-[#F1EEE7] dark:hover:bg-[#23211E] text-stone-700 dark:text-stone-300"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div
            className="relative grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[#F1EEE7] dark:bg-[#23211E]"
            title="Define quem regista novos movimentos e a conta aberta em Particulares"
          >
            {(['patrick', 'sofia'] as const).map((u) => {
              const active = state.activeUser === u;
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    setActiveUser(u);
                    triggerHaptic('light');
                  }}
                  className={`pressable relative z-10 py-1.5 text-xs font-semibold rounded-[8px] transition-colors capitalize ${
                    active
                      ? 'text-[#14532D] dark:text-emerald-400'
                      : 'text-stone-600 dark:text-stone-400 hover:text-[#181715] dark:hover:text-[#F4F2EC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-user-pill"
                      transition={APPLE_SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-[8px] bg-white dark:bg-[#1A1917] border border-[#E5E0D6] dark:border-[#2C2925]"
                    />
                  )}
                  {u}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Navegação principal" className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`pressable relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
                  active
                    ? 'text-[#14532D] dark:text-emerald-400 font-semibold'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-[#F1EEE7] dark:hover:bg-[#23211E] hover:text-[#181715] dark:hover:text-[#F4F2EC]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-nav-active"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-[10px] bg-[#14532D]/10 dark:bg-emerald-400/12"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-[#E5E0D6] dark:border-[#2C2925] space-y-3">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="pressable w-full flex items-center justify-between px-4 rounded-[12px] bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold py-2.5 text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Registo Rápido
            </span>
            <kbd className="text-[11px] font-mono opacity-75 px-1.5 py-0.5 rounded bg-white/15">
              N
            </kbd>
          </button>

          <div className="flex items-center justify-between px-0.5">
            {renderSyncBadge(false)}
            <button
              type="button"
              onClick={toggleTheme}
              className="pressable p-2 rounded-[10px] hover:bg-[#F1EEE7] dark:hover:bg-[#23211E] text-stone-600 dark:text-stone-400"
              title="Alternar tema claro/escuro"
              aria-label="Alternar tema claro ou escuro"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 chrome-bar border-b">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-[10px] bg-[#143326] text-[#F7F5F0] flex items-center justify-center font-serif font-semibold text-base">
            €
          </div>
          <select
            aria-label="Selecionar ano fiscal"
            value={state.activeYear}
            onChange={(e) => setActiveYear(Number(e.target.value))}
            className="rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-2.5 py-1 text-sm font-bold tabular-nums"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {renderSyncBadge(true)}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectTab('annual')}
            className={`pressable px-2.5 py-1.5 rounded-full text-xs font-semibold ${
              activeTab === 'annual'
                ? 'bg-[#14532D] text-white dark:bg-emerald-600'
                : 'text-stone-600 dark:text-stone-300 hover:bg-[#EAE6DC] dark:hover:bg-[#23211E]'
            }`}
          >
            Anual
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="pressable p-2 rounded-full text-stone-600 dark:text-stone-400"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className={`pressable p-2 rounded-full ${
              activeTab === 'settings'
                ? 'text-[#14532D] dark:text-emerald-400 bg-[#14532D]/10'
                : 'text-stone-600 dark:text-stone-400'
            }`}
            aria-label="Definições"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-28 lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9">{children}</div>
      </main>

      {/* Mobile Floating Quick Add */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.93 }}
        transition={APPLE_SPRING_SNAPPY}
        onClick={() => {
          triggerHaptic('light');
          setQuickAddOpen(true);
        }}
        aria-label="Novo registo rápido"
        className="lg:hidden fixed right-4 bottom-24 z-40 w-13 h-13 rounded-full bg-[#14532D] dark:bg-emerald-600 text-white shadow-lg flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </motion.button>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed inset-x-3 z-30 rounded-[20px] chrome-bar border px-1.5 py-1.5 shadow-sm"
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="grid grid-cols-5 gap-0.5">
          {(['dashboard', 'monthly', 'savings', 'personal', 'trips'] as NavTab[]).map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(id);
                }}
                className={`pressable relative flex flex-col items-center gap-0.5 py-1.5 rounded-[14px] transition-colors ${
                  active
                    ? 'text-[#14532D] dark:text-emerald-400 font-bold'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-active"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0.5 -z-10 rounded-[12px] bg-[#14532D]/10 dark:bg-emerald-400/14"
                  />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-wide">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
};
