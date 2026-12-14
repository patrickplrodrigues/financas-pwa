import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { exportYearToCsv, exportYearToXlsx } from '../lib/exportExcel';
import { isSupabaseConfigured } from '../lib/supabase';

export const SettingsPage: React.FC = () => {
  const {
    state,
    yearData,
    syncStatus,
    updateYearSettings,
    addCategory,
    deleteCategory,
    importJsonState,
    resetToSeed,
    signOutSupabase,
    pushStateToSupabase,
  } = useFinance();

  const [newCatName, setNewCatName] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      icon: 'Tag',
      color: '#64748b',
    });
    setNewCatName('');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financas_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importJsonState(String(reader.result || ''));
      setAuthMsg(ok ? 'Backup JSON restaurado com sucesso!' : 'Ficheiro JSON inválido.');
    };
    reader.readAsText(file);
  };

  const handlePushCloud = async () => {
    const err = await pushStateToSupabase();
    setAuthMsg(err ? `Erro: ${err}` : 'Dados locais sincronizados para Supabase!');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Definições</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Taxas de subsídio de alimentação, categorias, exportação Excel e sincronização Supabase
        </p>
      </div>

      {/* Meal Card Rates */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-bold text-base">Subsídio de Alimentação ({yearData.year})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Valor diário Patrick / Trick (€/dia)
            </label>
            <input
              type="number"
              step="0.01"
              value={yearData.mealRateTrick}
              onChange={(e) => updateYearSettings({ mealRateTrick: Number(e.target.value) || 0 })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Valor diário Sofia / Fi (€/dia)
            </label>
            <input
              type="number"
              step="0.01"
              value={yearData.mealRateFi}
              onChange={(e) => updateYearSettings({ mealRateFi: Number(e.target.value) || 0 })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-bold tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-bold text-base">Categorias de Despesa ({yearData.year})</h2>
        <div className="flex flex-wrap gap-2">
          {yearData.categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
              {!cat.isExtras && (
                <button
                  onClick={() => deleteCategory(cat.id)}
                  className="text-slate-400 hover:text-rose-500"
                  title="Remover categoria"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={handleAddCat} className="flex gap-2 max-w-sm">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nova categoria..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={!newCatName.trim()}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white px-3.5 py-2 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </form>
      </section>

      {/* Export & Backup */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-bold text-base">Exportar & Cópias de Segurança</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => exportYearToXlsx(state, yearData.year)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-sm font-semibold transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Exportar Excel {yearData.year} (.xlsx)
          </button>

          <button
            onClick={() => exportYearToCsv(state, yearData.year)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Download className="w-4 h-4" />
            Exportar Resumo (.csv)
          </button>

          <button
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Download className="w-4 h-4" />
            Backup JSON
          </button>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer">
            <Upload className="w-4 h-4" />
            Restaurar JSON
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>

          <button
            onClick={() => {
              if (window.confirm('Repor os dados originais migrados de Finanças 2026 + 2027?')) {
                resetToSeed();
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 px-4 py-2.5 text-sm font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
          >
            <RotateCcw className="w-4 h-4" />
            Repor Dados Iniciais
          </button>
        </div>
      </section>

      {/* Supabase Cloud Sync */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isSupabaseConfigured ? (
              <Cloud className="w-5 h-5 text-emerald-500" />
            ) : (
              <CloudOff className="w-5 h-5 text-amber-500" />
            )}
            <h2 className="font-bold text-base">Sincronização Cloud (Supabase)</h2>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">
            {isSupabaseConfigured
              ? syncStatus.userEmail
                ? `Ligado (${syncStatus.userEmail})`
                : 'Configurado · Sem sessão'
              : 'Modo Local (Preview)'}
          </span>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              Como ativar a sincronização em tempo real entre o teu telemóvel e o da Sofia:
            </p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Cria um projeto gratuito em supabase.com.</li>
              <li>
                Executa o ficheiro <code className="font-mono">supabase/schema.sql</code> no SQL
                Editor.
              </li>
              <li>Cria os 2 utilizadores (Patrick & Sofia) em Authentication → Users e associa-os em <code className="font-mono">household_members</code>.</li>
              <li>
                Copia <code className="font-mono">.env.example</code> para{' '}
                <code className="font-mono">.env</code> com o teu{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> e{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
              </li>
            </ol>
          </div>
        ) : syncStatus.userEmail ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handlePushCloud}
              disabled={syncStatus.syncing}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-sm font-semibold"
            >
              {syncStatus.syncing ? 'A sincronizar...' : 'Sincronizar Dados Locais → Cloud'}
            </button>
            <button
              onClick={signOutSupabase}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold"
            >
              Terminar Sessão
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Inicia sessão no ecrã inicial para ativar a sincronização automática.
          </p>
        )}

        {authMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{authMsg}</p>}
        {syncStatus.error && <p className="text-xs text-rose-500">{syncStatus.error}</p>}
      </section>
    </div>
  );
};
