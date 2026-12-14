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
          <h1 className="text-2xl font-bold tracking-tight">Grelha {yearData.year}</h1>
          <p className="text-xs text-[#6B7280] dark:text-[#8E959E]">
            12 meses estilo Excel · toca num mês para abrir
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] self-start">
          {(
            [
              ['real', 'Real'],
              ['esperado', 'Previsto'],
              ['diff', 'Diferença'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                mode === id
                  ? 'bg-white dark:bg-[#22252A] text-[#191C1F] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-[#8E959E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rev-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#F2F4F7] dark:bg-[#22252A]">
                <th className="sticky left-0 z-10 bg-[#F2F4F7] dark:bg-[#22252A] text-left px-4 py-3 font-semibold min-w-[160px]">
                  Rubrica
                </th>
                {MONTHS_SHORT_PT.map((mName, idx) => (
                  <th
                    key={mName}
                    onClick={() => jumpToMonth(idx)}
                    className="px-3 py-3 text-right font-semibold cursor-pointer hover:text-[#0075EB] min-w-[84px]"
                  >
                    {mName}
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-bold min-w-[100px]">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] tabular-nums">
              <tr className="font-semibold">
                <td className="sticky left-0 z-10 bg-white dark:bg-[#16181A] px-4 py-2.5 text-[#00A86B] dark:text-[#22C55E]">
                  Entradas
                </td>
                {summary.monthlySummaries.map((ms, idx) => (
                  <td
                    key={idx}
                    onClick={() => jumpToMonth(idx)}
                    className="px-3 py-2.5 text-right text-[#00A86B] dark:text-[#22C55E] cursor-pointer"
                  >
                    {formatEUR(ms.totalEntradas)}
                  </td>
                ))}
                <td className="px-4 py-2.5 text-right font-bold text-[#00A86B] dark:text-[#22C55E]">
                  {formatEUR(summary.totalEntradasAno)}
                </td>
              </tr>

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
                  <tr key={cat.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="sticky left-0 z-10 bg-white dark:bg-[#16181A] px-4 py-2.5 font-medium">
                      {cat.name}
                    </td>
                    {rowValues.map((val, idx) => (
                      <td
                        key={idx}
                        onClick={() => jumpToMonth(idx)}
                        className={`px-3 py-2.5 text-right cursor-pointer ${
                          mode === 'diff'
                            ? val > 0
                              ? 'text-[#E53935] font-medium'
                              : val < 0
                              ? 'text-[#00A86B] dark:text-[#22C55E] font-medium'
                              : 'text-[#8E959E]'
                            : val === 0
                            ? 'text-[#8E959E]'
                            : ''
                        }`}
                      >
                        {mode === 'diff' && val > 0 ? `+${formatEUR(val)}` : formatEUR(val)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right font-semibold">{formatEUR(rowTotal)}</td>
                  </tr>
                );
              })}

              <tr className="bg-[#F2F4F7]/70 dark:bg-[#22252A]/60 font-semibold">
                <td className="sticky left-0 z-10 bg-[#F2F4F7] dark:bg-[#22252A] px-4 py-3">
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
                <td className="px-4 py-3 text-right font-bold">
                  {formatEUR(
                    mode === 'esperado'
                      ? round2(summary.monthlySummaries.reduce((a, m) => a + m.despesaEsperado, 0))
                      : mode === 'diff'
                      ? round2(summary.monthlySummaries.reduce((a, m) => a + m.variacaoDespesa, 0))
                      : summary.totalDespesasAno
                  )}
                </td>
              </tr>

              <tr className="bg-[#191C1F] text-white dark:bg-[#22252A] dark:text-[#22C55E] font-bold">
                <td className="sticky left-0 z-10 bg-[#191C1F] dark:bg-[#22252A] px-4 py-3">
                  Poupança
                </td>
                {summary.monthlySummaries.map((ms, idx) => (
                  <td key={idx} className="px-3 py-3 text-right">
                    {formatEUR(mode === 'esperado' ? ms.poupancaEsperado : ms.poupancaEfetiva)}
                  </td>
                ))}
                <td className="px-4 py-3 text-right">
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
