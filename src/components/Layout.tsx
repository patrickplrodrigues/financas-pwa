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
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200/70 dark:border-slate-800/80 apple-glass z-30">
        <div className="p-5 flex items-center gap-3 border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-display font-extrabold shadow-sm">
            €
          </div>
          <div>
            <div className="font-display font-bold text-base leading-tight">Finanças</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Patrick & Sofia</div>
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
        <div className="p-4 border-t border-slate-200/70 dark:border-slate-800/70 space-y-3">
          <button
            onClick={() => setQuickAddOpen(true)}
            className="pressable w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 text-sm shadow-sm shadow-emerald-600/20"
          >
            <Plus className="w-4 h-4" />
            Registo Rápido
          </button>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              {syncStatus.mode === 'supabase' && syncStatus.householdId ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Cloud Sync</span>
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
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 apple-glass border-b border-slate-200/60 dark:border-slate-800/70">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-display font-extrabold text-sm">
            €
          </div>
          <select
            aria-label="Selecionar ano"
            value={state.activeYear}
            onChange={(e) => setActiveYear(Number(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-sm font-bold tabular-nums"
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
            onClick={() => setActiveUser(state.activeUser === 'patrick' ? 'sofia' : 'patrick')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold capitalize text-emerald-600 dark:text-emerald-400"
          >
            {state.activeUser}
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onSelectTab('settings')}
            className={`p-2 rounded-lg ${
              activeTab === 'settings'
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                : 'text-slate-500 dark:text-slate-400'
            }`}
            aria-label="Definições"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7">{children}</div>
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
        className="lg:hidden fixed right-4 bottom-20 z-40 w-13 h-13 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </motion.button>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 apple-dock border-t border-slate-200/60 dark:border-slate-800/70 pb-safe">
        <div className="grid grid-cols-5 px-1.5 pt-1.5">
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
                className={`pressable relative flex flex-col items-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  active ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-active"
                    transition={APPLE_SPRING_SNAPPY}
                    className="absolute inset-x-2 inset-y-0.5 -z-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15"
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
