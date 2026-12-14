import React, { useMemo, useState } from 'react';
import { useFinance } from '../store/FinanceContext';
import { getAnnualSummary, getCategoryReal } from '../lib/calculations';
import { formatEUR, MONTHS_SHORT_PT, round2 } from '../lib/format';
import type { NavTab } from '../components/Layout';

type GridMode = 'real' | 'esperado' | 'diff';

export const AnnualGridPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { yearData, setActiveMonth } = useFinance();
  const [mode, setMode] = useState<GridMode>('real');

  const summary = useMemo(() => getAnnualSummary(yearData), [yearData]);

  const jumpToMonth = (m: number) => {
    setActiveMonth(m);
    onNavigate('monthly');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Grelha Anual {yearData.year}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visão completa de 12 meses estilo Excel · clique num mês para editar
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start">
          {(
            [
              ['real', 'Real'],
              ['esperado', 'Esperado'],
              ['diff', 'Diferença'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === id
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable 12-Month Matrix */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                <th className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-800 text-left px-4 py-3 font-bold min-w-[170px]">
                  Rubrica
                </th>
                {MONTHS_SHORT_PT.map((mName, idx) => (
                  <th
                    key={mName}
                    onClick={() => jumpToMonth(idx)}
                    className="px-3 py-3 text-right font-bold cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 min-w-[88px]"
                  >
                    {mName}
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-extrabold bg-slate-100/80 dark:bg-slate-800 min-w-[105px]">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60 tabular-nums">
              {/* ENTRADAS */}
              <tr className="bg-emerald-500/5 font-semibold">
                <td className="sticky left-0 z-10 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-emerald-700 dark:text-emerald-400">
                  Total Entradas
                </td>
                {summary.monthlySummaries.map((ms, idx) => (
                  <td
                    key={idx}
                    onClick={() => jumpToMonth(idx)}
                    className="px-3 py-2.5 text-right text-emerald-700 dark:text-emerald-400 cursor-pointer"
                  >
                    {formatEUR(ms.totalEntradas)}
                  </td>
                ))}
                <td className="px-4 py-2.5 text-right font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10">
                  {formatEUR(summary.totalEntradasAno)}
                </td>
              </tr>

              {/* DESPESAS BY CATEGORY */}
              {yearData.categories.map((cat) => {
                const rowValues = yearData.months.map((m) => {
                  const esp = m.esperado[cat.id] || 0;
                  const real = getCategoryReal(m, cat.id, cat.isExtras);
                  if (mode === 'esperado') return esp;
                  if (mode === 'diff') return round2(real - esp);
                  return real;
                });
                const rowTotal = round2(rowValues.reduce((a, b) => a + b, 0));

                return (
                  <tr
                    key={cat.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 px-4 py-2.5 font-medium">
                      {cat.name}
                    </td>
                    {rowValues.map((val, idx) => (
                      <td
                        key={idx}
                        onClick={() => jumpToMonth(idx)}
                        className={`px-3 py-2.5 text-right cursor-pointer ${
                          mode === 'diff'
                            ? val > 0
                              ? 'text-rose-500 font-medium'
                              : val < 0
                              ? 'text-emerald-500 font-medium'
                              : 'text-slate-400'
                            : val === 0
                            ? 'text-slate-400'
                            : ''
                        }`}
                      >
                        {mode === 'diff' && val > 0 ? `+${formatEUR(val)}` : formatEUR(val)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right font-bold bg-slate-50/70 dark:bg-slate-800/40">
                      {formatEUR(rowTotal)}
                    </td>
                  </tr>
                );
              })}

              {/* DESPESA TOTAL */}
              <tr className="bg-slate-100/70 dark:bg-slate-800/60 font-bold">
                <td className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-800 px-4 py-3">
                  Despesa Total
                </td>
                {summary.monthlySummaries.map((ms, idx) => {
                  const val =
                    mode === 'esperado'
                      ? ms.despesaEsperado
                      : mode === 'diff'
                      ? ms.variacaoDespesa
                      : ms.despesaReal;
                  return (
                    <td key={idx} className="px-3 py-3 text-right">
                      {formatEUR(val)}
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-right font-extrabold">
                  {formatEUR(
                    mode === 'esperado'
                      ? round2(summary.monthlySummaries.reduce((a, m) => a + m.despesaEsperado, 0))
                      : mode === 'diff'
                      ? round2(summary.monthlySummaries.reduce((a, m) => a + m.variacaoDespesa, 0))
                      : summary.totalDespesasAno
                  )}
                </td>
              </tr>

              {/* POUPANÇA */}
              <tr className="bg-emerald-600 text-white font-extrabold">
                <td className="sticky left-0 z-10 bg-emerald-600 px-4 py-3">Poupança Mensal</td>
                {summary.monthlySummaries.map((ms, idx) => (
                  <td key={idx} className="px-3 py-3 text-right">
                    {formatEUR(mode === 'esperado' ? ms.poupancaEsperado : ms.poupancaEfetiva)}
                  </td>
                ))}
                <td className="px-4 py-3 text-right bg-emerald-700">
                  {formatEUR(
                    mode === 'esperado'
                      ? round2(summary.monthlySummaries.reduce((a, m) => a + m.poupancaEsperado, 0))
                      : summary.somaPoupancaMensal
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
