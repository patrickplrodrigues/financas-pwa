import { useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { FinanceProvider, useFinance } from './store/FinanceContext';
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

function AppShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const { syncStatus } = useFinance();

  if (isSupabaseConfigured && syncStatus.loadingCloud) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-display font-extrabold text-xl animate-pulse shadow-lg shadow-emerald-600/25">
          €
        </div>
        <p className="text-sm font-medium text-slate-500">A sincronizar com o Supabase...</p>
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
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={APPLE_SPRING_SNAPPY}
        >
          {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === 'monthly' && <MonthlyPage />}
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
        <AppShell />
      </FinanceProvider>
    </MotionConfig>
  );
}
