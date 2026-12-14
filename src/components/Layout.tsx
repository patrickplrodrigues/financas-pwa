import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CalendarDays,
  Home,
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
  onOpenQuickAdd: () => void;
  children: React.ReactNode;
}

const PRIMARY_NAV: {
  id: NavTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Início', icon: Home },
  { id: 'monthly', label: 'Mês', icon: CalendarDays },
  { id: 'savings', label: 'Poupança', icon: PiggyBank },
  { id: 'personal', label: 'Pessoal', icon: User },
  { id: 'trips', label: 'Viagens', icon: Plane },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
  children,
}) => {
  const {
    state,
    theme,
    toggleTheme,
    syncStatus,
    setActiveYear,
    createFiscalYear,
    pushStateToSupabase,
  } = useFinance();
  const { showToast } = useToast();

  const availableYears = Object.keys(state.years)
    .map(Number)
    .sort((a, b) => b - a);

  const handleCreateNextYear = () => {
    const nextYear = Math.max(...availableYears) + 1;
    if (!window.confirm(`Criar o ano fiscal ${nextYear}?`)) return;
    createFiscalYear(nextYear);
    showToast({ message: `Ano ${nextYear} criado.`, tone: 'success' });
  };

  const handleRetrySync = async () => {
    const err = await pushStateToSupabase();
    if (err) {
      showToast({ message: `Erro ao sincronizar: ${err}`, tone: 'error' });
    } else {
      showToast({ message: 'Sincronizado.', tone: 'success' });
    }
  };

  const renderSyncDot = (withLabel = false) => {
    if (syncStatus.error) {
      return (
        <button
          type="button"
          role="alert"
          onClick={handleRetrySync}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E53935]"
          title={syncStatus.error}
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{withLabel ? 'Erro · Tentar' : 'Erro'}</span>
        </button>
      );
    }
    if (syncStatus.syncing) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#8E959E]">
          <RefreshCw className="w-3 h-3 animate-spin" />
          {withLabel && <span>A guardar…</span>}
        </span>
      );
    }
    if (syncStatus.mode === 'supabase' && syncStatus.householdId) {
      return (
        <span
          className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#8E959E]"
          title="Sincronizado na cloud"
        >
          <span className="w-2 h-2 rounded-full bg-[#00A86B]" />
          {withLabel && <span>Sincronizado</span>}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row app-canvas text-[#191C1F] dark:text-white">
      {/* Minimalist Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white dark:bg-[#0D0E10] border-r border-black/[0.06] dark:border-white/[0.06] z-30 px-4 py-6">
        <div className="flex items-center justify-between px-2 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#191C1F] dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-bold text-sm">
              €
            </div>
            <span className="font-display font-bold text-base tracking-tight">Finanças</span>
          </div>
          {renderSyncDot(false)}
        </div>

        {/* Year pill */}
        <div className="flex items-center gap-1.5 mb-5">
          <select
            aria-label="Selecionar ano"
            value={state.activeYear}
            onChange={(e) => setActiveYear(Number(e.target.value))}
            className="flex-1 rounded-full bg-[#F2F4F7] dark:bg-[#1C1E21] px-3.5 py-2 text-xs font-semibold tabular-nums"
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
            title="Criar próximo ano"
            aria-label="Criar próximo ano"
            className="pressable w-8 h-8 rounded-full bg-[#F2F4F7] dark:bg-[#1C1E21] flex items-center justify-center text-[#6B7280] dark:text-[#8E959E] hover:text-[#191C1F] dark:hover:text-white"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="pressable rev-btn-primary w-full py-2.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 mb-6"
        >
          <Plus className="w-4 h-4" />
          Adicionar
        </button>

        {/* Core 5 Nav */}
        <nav aria-label="Navegação principal" className="flex-1 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`pressable w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm transition-colors ${
                  active
                    ? 'bg-[#F2F4F7] dark:bg-[#1C1E21] font-semibold text-[#191C1F] dark:text-white'
                    : 'text-[#6B7280] dark:text-[#8E959E] hover:text-[#191C1F] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1">
            <button
              type="button"
              onClick={() => onSelectTab('annual')}
              className={`pressable w-full flex items-center gap-3 px-3.5 py-2 rounded-full text-sm transition-colors ${
                activeTab === 'annual'
                  ? 'bg-[#F2F4F7] dark:bg-[#1C1E21] font-semibold text-[#191C1F] dark:text-white'
                  : 'text-[#6B7280] dark:text-[#8E959E] hover:text-[#191C1F] dark:hover:text-white'
              }`}
            >
              <Table2 className="w-4 h-4 shrink-0" />
              <span>Grelha Anual</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              className={`pressable w-full flex items-center gap-3 px-3.5 py-2 rounded-full text-sm transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#F2F4F7] dark:bg-[#1C1E21] font-semibold text-[#191C1F] dark:text-white'
                  : 'text-[#6B7280] dark:text-[#8E959E] hover:text-[#191C1F] dark:hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Definições</span>
            </button>
          </div>
        </nav>

        {/* Footer */}
        <div className="pt-4 flex items-center justify-between px-2">
          {renderSyncDot(true)}
          <button
            type="button"
            onClick={toggleTheme}
            className="pressable p-2 rounded-full text-[#6B7280] dark:text-[#8E959E] hover:bg-[#F2F4F7] dark:hover:bg-[#1C1E21]"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Ultra-clean Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 chrome-bar">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#191C1F] dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-bold text-xs">
            €
          </div>
          <select
            aria-label="Selecionar ano"
            value={state.activeYear}
            onChange={(e) => setActiveYear(Number(e.target.value))}
            className="rounded-full bg-white dark:bg-[#16181A] px-3 py-1 text-xs font-semibold tabular-nums"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {renderSyncDot(false)}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="pressable p-2 rounded-full text-[#6B7280] dark:text-[#8E959E]"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className={`pressable p-2 rounded-full ${
              activeTab === 'settings'
                ? 'text-[#191C1F] dark:text-white bg-black/5 dark:bg-white/10'
                : 'text-[#6B7280] dark:text-[#8E959E]'
            }`}
            aria-label="Definições"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content — generous bottom clearance so mobile dock & FAB never overlap */}
      <main className="flex-1 lg:pl-60 pb-36 lg:pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8">{children}</div>
      </main>

      {/* Mobile Floating Quick Add (only on non-Home screens where + isn't already hero) */}
      {activeTab !== 'dashboard' && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={APPLE_SPRING_SNAPPY}
          onClick={() => {
            triggerHaptic('light');
            onOpenQuickAdd();
          }}
          aria-label="Adicionar registo"
          className="lg:hidden fixed right-4 bottom-20 z-40 w-12 h-12 rounded-full rev-btn-primary shadow-lg flex items-center justify-center"
        >
          <Plus className="w-5 h-5" />
        </motion.button>
      )}

      {/* Clean Revolut Bottom Navigation */}
      <nav
        aria-label="Navegação móvel"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 chrome-bar border-t pb-safe"
      >
        <div className="grid grid-cols-5 px-2 pt-1.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(item.id);
                }}
                className={`pressable flex flex-col items-center gap-1 py-1.5 transition-colors ${
                  active
                    ? 'text-[#191C1F] dark:text-white font-semibold'
                    : 'text-[#6B7280] dark:text-[#8E959E]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
