import { useCallback, useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { FinanceProvider, useFinance } from './store/FinanceContext';
import { ToastProvider } from './components/ToastProvider';
import { Layout, type NavTab } from './components/Layout';
import { QuickAddModal } from './components/QuickAddModal';
import { AuthGate } from './components/AuthGate';
import { isSupabaseConfigured } from './lib/supabase';
import { DashboardPage } from './pages/DashboardPage';
import { MonthlyPage } from './pages/MonthlyPage';
import { AnnualGridPage } from './pages/AnnualGridPage';
import { SavingsPage } from './pages/SavingsPage';
import { PersonalPage } from './pages/PersonalPage';
import { TripsPage } from './pages/TripsPage';
import { SettingsPage } from './pages/SettingsPage';

const VALID_TABS: NavTab[] = [
  'dashboard',
  'monthly',
  'annual',
  'savings',
  'personal',
  'trips',
  'settings',
];

function getTabFromHash(): NavTab {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '') as NavTab;
  return VALID_TABS.includes(raw) ? raw : 'dashboard';
}

function AppShell() {
  const [activeTab, setActiveTabState] = useState<NavTab>(getTabFromHash);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const { syncStatus } = useFinance();

  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      if (window.location.hash !== `#${tab}`) {
        window.history.pushState(null, '', `#${tab}`);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setActiveTabState(getTabFromHash());
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onHashChange);
    };
  }, []);

  // Global shortcut "N" to open Quick Add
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

  if (isSupabaseConfigured && syncStatus.loadingCloud) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center app-canvas gap-3">
        <div className="w-11 h-11 rounded-full bg-[#191C1F] dark:bg-white text-white dark:text-black flex items-center justify-center font-display font-bold text-lg animate-pulse">
          €
        </div>
        <p className="text-sm text-[#6B7280] dark:text-[#8E959E]">A carregar...</p>
      </div>
    );
  }

  if (isSupabaseConfigured && !syncStatus.userEmail) {
    return <AuthGate />;
  }

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenQuickAdd={() => setQuickAddOpen(true)}
    >
      <motion.div
        key={activeTab}
        initial={{ opacity: 0.65 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.14 }}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            onNavigate={setActiveTab}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
          />
        )}
        {activeTab === 'monthly' && <MonthlyPage onNavigate={setActiveTab} />}
        {activeTab === 'annual' && <AnnualGridPage onNavigate={setActiveTab} />}
        {activeTab === 'savings' && <SavingsPage />}
        {activeTab === 'personal' && <PersonalPage />}
        {activeTab === 'trips' && <TripsPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </motion.div>
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </Layout>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FinanceProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </FinanceProvider>
    </MotionConfig>
  );
}
