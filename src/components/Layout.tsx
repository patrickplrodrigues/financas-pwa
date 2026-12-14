import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  Cloud,
  CloudOff,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plane,
  Plus,
  Settings,
  Sun,
  Table2,
  User,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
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

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Resumo', shortLabel: 'Resumo', icon: LayoutDashboard },
  { id: 'monthly', label: 'Mensal', shortLabel: 'Mensal', icon: CalendarDays },
  { id: 'annual', label: 'Grelha Anual', shortLabel: 'Anual', icon: Table2 },
  { id: 'savings', label: 'Poupança', shortLabel: 'Poupança', icon: PiggyBank },
  { id: 'personal', label: 'Particulares', shortLabel: 'Pessoal', icon: User },
  { id: 'trips', label: 'Viagens & Eventos', shortLabel: 'Viagens', icon: Plane },
  { id: 'settings', label: 'Definições', shortLabel: 'Definições', icon: Settings },
];

export const Layout: React.FC<LayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const { state, theme, toggleTheme, syncStatus, setActiveYear, setActiveUser, createFiscalYear } =
    useFinance();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const availableYears = Object.keys(state.years)
    .map(Number)
    .sort((a, b) => b - a);

  const handleCreateNextYear = () => {
    const nextYear = Math.max(...availableYears) + 1;
    createFiscalYear(nextYear);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row app-canvas text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:fixed lg:inset-y-0 border-r border-slate-200/70 dark:border-white/[0.06] apple-glass z-30">
        <div className="px-5 py-5 flex items-center gap-3.5 border-b border-slate-200/60 dark:border-white/[0.06]">
          <div className="w-10 h-10 rounded-[14px] hero-wallet flex items-center justify-center text-white font-display font-extrabold text-lg">
            €
          </div>
          <div>
            <div className="font-display font-extrabold text-[17px] leading-tight tracking-tight">
              Finanças
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Patrick & Sofia
            </div>
          </div>
        </div>

        {/* Year + Partner Controls */}
        <div className="p-4 space-y-2.5 border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Selecionar ano"
              value={state.activeYear}
              onChange={(e) => setActiveYear(Number(e.target.value))}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold tabular-nums"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Ano {y}
                </option>
              ))}
            </select>
            <button
              onClick={handleCreateNextYear}
              title="Criar próximo ano"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="relative grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/65 dark:bg-slate-800/90">
            {(['patrick', 'sofia'] as const).map((u) => {
              const active = state.activeUser === u;
              return (
                <button
                  key={u}
                  onClick={() => {
                    setActiveUser(u);
                    triggerHaptic('light');
                  }}
                  className={`pressable relative z-10 py-1.5 text-xs font-semibold rounded-lg transition-colors capitalize ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-user-pill"
                      transition={APPLE_SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                    />
                  )}
                  {u}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`pressable relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-nav-active"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-xl bg-emerald-500/12 dark:bg-emerald-500/15"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-slate-200/60 dark:border-white/[0.06] space-y-3">
          <button
            onClick={() => setQuickAddOpen(true)}
            className="pressable w-full flex items-center justify-center gap-2 rounded-2xl hero-wallet text-white font-semibold py-2.5 text-sm"
          >
            <Plus className="w-4 h-4" />
            Registo Rápido
          </button>

          <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
            <span className="flex items-center gap-1.5">
              {syncStatus.mode === 'supabase' && syncStatus.householdId ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                  <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Cloud Sync
                  </span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                  <span>Modo Local</span>
                </>
              )}
            </span>
            <button
              onClick={toggleTheme}
              className="pressable p-1.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 apple-glass border-b border-slate-200/60 dark:border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[11px] hero-wallet flex items-center justify-center text-white font-display font-extrabold text-sm">
            €
          </div>
          <select
            aria-label="Selecionar ano"
            value={state.activeYear}
            onChange={(e) => setActiveYear(Number(e.target.value))}
            className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.06] px-2.5 py-1 text-sm font-bold tabular-nums"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              triggerHaptic('light');
              setActiveUser(state.activeUser === 'patrick' ? 'sofia' : 'patrick');
            }}
            className="pressable px-3 py-1 rounded-full bg-emerald-500/12 text-xs font-bold capitalize text-emerald-700 dark:text-emerald-400"
          >
            {state.activeUser}
          </button>
          <button
            onClick={toggleTheme}
            className="pressable p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/[0.08]"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onSelectTab('settings')}
            className={`pressable p-2 rounded-full ${
              activeTab === 'settings'
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12'
                : 'text-slate-500 dark:text-slate-400'
            }`}
            aria-label="Definições"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-68 pb-28 lg:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-9 py-6 lg:py-8">{children}</div>
      </main>

      {/* Mobile Floating Quick Add */}
      <motion.button
        whileTap={{ scale: 0.92 }}
        transition={APPLE_SPRING_SNAPPY}
        onClick={() => {
          triggerHaptic('light');
          setQuickAddOpen(true);
        }}
        aria-label="Registo Rápido"
        className="lg:hidden fixed right-4 bottom-24 z-40 w-13 h-13 rounded-full hero-wallet text-white flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </motion.button>

      {/* Mobile Floating Capsule Dock */}
      <nav
        className="lg:hidden fixed inset-x-3 z-30 rounded-[26px] apple-dock px-1.5 py-1.5"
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
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(id);
                }}
                className={`pressable relative flex flex-col items-center gap-0.5 py-1.5 rounded-[20px] transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-active"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-0.5 -z-10 rounded-[18px] bg-emerald-500/12 dark:bg-emerald-400/15"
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
