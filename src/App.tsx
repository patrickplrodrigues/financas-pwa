import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { FinanceProvider, useFinance } from './store/FinanceContext';
import { ToastProvider } from './components/ToastProvider';
import { Layout, type NavTab } from './components/Layout';
import { AuthGate } from './components/AuthGate';
import { isSupabaseConfigured } from './lib/supabase';
import { APPLE_SPRING_SNAPPY } from './lib/motion';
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
  const { syncStatus } = useFinance();

  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined' && window.location.hash !== `#${tab}`) {
      window.history.pushState(null, '', `#${tab}`);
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

  if (isSupabaseConfigured && syncStatus.loadingCloud) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center app-canvas gap-3">
        <div className="w-12 h-12 rounded-[14px] bg-[#14532D] text-[#F7F5F0] flex items-center justify-center font-serif font-semibold text-xl animate-pulse">
          €
        </div>
        <p className="text-sm font-medium text-stone-600 dark:text-stone-400">
          A carregar os dados da conta...
        </p>
      </div>
    );
  }

  if (isSupabaseConfigured && !syncStatus.userEmail) {
    return <AuthGate />;
  }

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={APPLE_SPRING_SNAPPY}
        >
          {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === 'monthly' && <MonthlyPage onNavigate={setActiveTab} />}
          {activeTab === 'annual' && <AnnualGridPage onNavigate={setActiveTab} />}
          {activeTab === 'savings' && <SavingsPage />}
          {activeTab === 'personal' && <PersonalPage />}
          {activeTab === 'trips' && <TripsPage />}
          {activeTab === 'settings' && <SettingsPage />}
        </motion.div>
      </AnimatePresence>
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
