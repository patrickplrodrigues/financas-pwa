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
      color: '#6B7280',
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
      setAuthMsg(ok ? 'Backup JSON restaurado.' : 'Ficheiro JSON inválido.');
    };
    reader.readAsText(file);
  };

  const handlePushCloud = async () => {
    const err = await pushStateToSupabase();
    setAuthMsg(err ? `Erro: ${err}` : 'Dados sincronizados!');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Definições</h1>
        <p className="text-xs text-[#6B7280] dark:text-[#8E959E]">
          Subsídio de alimentação, categorias, exportação e conta
        </p>
      </div>

      <section className="rev-card p-5 space-y-4">
        <h2 className="font-semibold text-sm">Subsídio de Alimentação ({yearData.year})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
            <label htmlFor="rate-p" className="block text-[11px] text-[#6B7280] dark:text-[#8E959E] mb-1">
              Patrick (€/dia)
            </label>
            <input
              id="rate-p"
              type="number"
              step="0.01"
              value={yearData.mealRateTrick}
              onChange={(e) => updateYearSettings({ mealRateTrick: Number(e.target.value) || 0 })}
              className="w-full bg-transparent text-sm font-bold tabular-nums"
            />
          </div>
          <div className="p-3 rounded-[14px] bg-[#F2F4F7] dark:bg-[#22252A]">
            <label htmlFor="rate-s" className="block text-[11px] text-[#6B7280] dark:text-[#8E959E] mb-1">
              Sofia (€/dia)
            </label>
            <input
              id="rate-s"
              type="number"
              step="0.01"
              value={yearData.mealRateFi}
              onChange={(e) => updateYearSettings({ mealRateFi: Number(e.target.value) || 0 })}
              className="w-full bg-transparent text-sm font-bold tabular-nums"
            />
          </div>
        </div>
      </section>

      <section className="rev-card p-5 space-y-4">
        <h2 className="font-semibold text-sm">Categorias ({yearData.year})</h2>
        <div className="flex flex-wrap gap-2">
          {yearData.categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F2F4F7] dark:bg-[#22252A] text-xs font-medium"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
              {!cat.isExtras && (
                <button
                  type="button"
                  onClick={() => deleteCategory(cat.id)}
                  className="text-[#8E959E] hover:text-[#E53935]"
                  aria-label={`Remover ${cat.name}`}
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
            aria-label="Nova categoria"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nova categoria..."
            className="flex-1 rounded-full bg-[#F2F4F7] dark:bg-[#22252A] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={!newCatName.trim()}
            className="pressable rev-btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar
          </button>
        </form>
      </section>

      <section className="rev-card p-5 space-y-4">
        <h2 className="font-semibold text-sm">Exportar & Backup</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportYearToXlsx(state, yearData.year)}
            className="pressable rev-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel {yearData.year} (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => exportYearToCsv(state, yearData.year)}
            className="pressable rev-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="pressable rev-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Backup JSON
          </button>

          <label className="pressable rev-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            Restaurar JSON
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Repor os dados iniciais?')) resetToSeed();
            }}
            className="pressable px-4 py-2 rounded-full bg-[#E53935]/10 text-[#E53935] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Repor
          </button>
        </div>
      </section>

      <section className="rev-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isSupabaseConfigured ? (
              <Cloud className="w-4 h-4 text-[#00A86B]" />
            ) : (
              <CloudOff className="w-4 h-4 text-[#8E959E]" />
            )}
            <h2 className="font-semibold text-sm">Conta & Sincronização</h2>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-[#F2F4F7] dark:bg-[#22252A] text-[#6B7280] dark:text-[#8E959E]">
            {syncStatus.userEmail || 'Modo local'}
          </span>
        </div>

        {isSupabaseConfigured && syncStatus.userEmail && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePushCloud}
              disabled={syncStatus.syncing}
              className="pressable rev-btn-primary px-4 py-2 text-xs font-semibold"
            >
              {syncStatus.syncing ? 'A guardar...' : 'Forçar sincronização'}
            </button>
            <button
              type="button"
              onClick={signOutSupabase}
              className="pressable rev-btn-secondary px-4 py-2 text-xs font-semibold"
            >
              Terminar sessão
            </button>
          </div>
        )}

        {authMsg && <p className="text-xs font-medium text-[#00A86B]">{authMsg}</p>}
        {syncStatus.error && <p className="text-xs text-[#E53935]">{syncStatus.error}</p>}
      </section>
    </div>
  );
};
