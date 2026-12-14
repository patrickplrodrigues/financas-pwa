import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  Plus,
  Search,
  Table2,
  X,
} from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import {
  getAnnualSummary,
  getCategoryReal,
  getExtrasEvolutionByKeyword,
  getExtrasKeywordSuggestions,
  getMonthTotals,
  getPersonalAnnualTotals,
} from '../lib/calculations';
import { formatEUR, formatEURCompact, MONTHS_PT, MONTHS_SHORT_PT } from '../lib/format';
import { CategoryIcon } from '../components/CategoryIcon';
import type { NavTab } from '../components/Layout';

export const DashboardPage: React.FC<{
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
}> = ({ onNavigate, onOpenQuickAdd }) => {
  const { state, yearData } = useFinance();

  const summary = useMemo(() => getAnnualSummary(yearData), [yearData]);
  const activeMonthTotals = useMemo(
    () => getMonthTotals(yearData, state.activeMonth),
    [yearData, state.activeMonth]
  );
  const patrickAnnual = useMemo(() => getPersonalAnnualTotals(yearData, 'patrick'), [yearData]);
  const sofiaAnnual = useMemo(() => getPersonalAnnualTotals(yearData, 'sofia'), [yearData]);

  const monthData = yearData.months[state.activeMonth];

  const topCategories = useMemo(() => {
    const list = yearData.categories.map((cat) => ({
      cat,
      real: getCategoryReal(monthData, cat.id, cat.isExtras),
      esp: monthData.esperado[cat.id] || 0,
    }));
    const withReal = list.filter((x) => x.real > 0).sort((a, b) => b.real - a.real);
    return (withReal.length > 0 ? withReal : list).slice(0, 5);
  }, [yearData.categories, monthData]);

  const [showCharts, setShowCharts] = useState(false);
  const [extrasQuery, setExtrasQuery] = useState('');

  const monthlyChartData = useMemo(
    () =>
      MONTHS_SHORT_PT.map((name, idx) => ({
        name,
        Poupança: summary.monthlySummaries[idx].poupancaEfetiva,
      })),
    [summary]
  );

  const extrasSuggestions = useMemo(() => getExtrasKeywordSuggestions(yearData, 4), [yearData]);
  const extrasEvolution = useMemo(
    () => getExtrasEvolutionByKeyword(yearData, extrasQuery),
    [yearData, extrasQuery]
  );
  const extrasChartData = useMemo(
    () =>
      MONTHS_SHORT_PT.map((name, idx) => ({
        name,
        Extras: extrasEvolution.monthly[idx]?.total || 0,
      })),
    [extrasEvolution]
  );

  const spentPct =
    activeMonthTotals.despesaEsperado > 0
      ? Math.min(
          100,
          Math.round((activeMonthTotals.despesaReal / activeMonthTotals.despesaEsperado) * 100)
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Revolut-style Hero Balance directly on canvas */}
      <section className="pt-2 pb-1 text-center space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E959E]">
            Poupança Líquida · {yearData.year}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight">
            {formatEUR(summary.poupancaLiquida)}
          </h1>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className="pressable inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-xs font-medium text-[#6B7280] dark:text-[#A1A7B0] hover:text-[#191C1F] dark:hover:text-white"
            >
              Património total {formatEUR(summary.patrimonioTotal)}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3 Clean Action Pills */}
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="pressable rev-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
          <button
            type="button"
            onClick={() => onNavigate('monthly')}
            className="pressable rev-btn-secondary px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <CalendarDays className="w-4 h-4" />
            {MONTHS_SHORT_PT[state.activeMonth]}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('annual')}
            className="pressable rev-btn-secondary px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Table2 className="w-4 h-4" />
            Grelha
          </button>
        </div>
      </section>

      {/* Card 1: Current Month Summary (3 clean numbers) */}
      <button
        type="button"
        onClick={() => onNavigate('monthly')}
        className="pressable w-full text-left rev-card p-5 space-y-4 block"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{MONTHS_PT[state.activeMonth]}</span>
          <span className="text-xs font-medium text-[#0075EB] dark:text-[#3B9EFF] inline-flex items-center gap-0.5">
            Abrir mês <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 tabular-nums">
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Entradas</div>
            <div className="text-base sm:text-lg font-bold mt-0.5">
              {formatEUR(activeMonthTotals.totalEntradas)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Gasto</div>
            <div className="text-base sm:text-lg font-bold mt-0.5">
              {formatEUR(activeMonthTotals.despesaReal)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Sobra</div>
            <div
              className={`text-base sm:text-lg font-bold mt-0.5 ${
                activeMonthTotals.poupancaReal >= 0
                  ? 'text-[#00A86B] dark:text-[#22C55E]'
                  : 'text-[#E53935]'
              }`}
            >
              {formatEUR(activeMonthTotals.poupancaReal)}
            </div>
          </div>
        </div>

        {activeMonthTotals.despesaEsperado > 0 && (
          <div className="space-y-1.5">
            <div className="w-full h-1.5 rounded-full bg-[#EBEDF0] dark:bg-[#22252A] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  activeMonthTotals.despesaReal > activeMonthTotals.despesaEsperado
                    ? 'bg-[#E53935]'
                    : 'bg-[#191C1F] dark:bg-white'
                }`}
                style={{ width: `${spentPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#6B7280] dark:text-[#8E959E] tabular-nums">
              <span>{spentPct}% do orçamento</span>
              <span>Previsto {formatEUR(activeMonthTotals.despesaEsperado)}</span>
            </div>
          </div>
        )}
      </button>

      {/* Card 2: Top Categories this Month (Revolut list style) */}
      <section className="rev-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Despesas de {MONTHS_PT[state.activeMonth]}</h2>
          <button
            type="button"
            onClick={() => onNavigate('monthly')}
            className="text-xs font-medium text-[#0075EB] dark:text-[#3B9EFF]"
          >
            Ver tudo
          </button>
        </div>

        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
          {topCategories.map(({ cat, real, esp }) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('monthly')}
              className="w-full py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{cat.name}</div>
                  <div className="text-xs text-[#6B7280] dark:text-[#8E959E] tabular-nums">
                    Previsto {formatEUR(esp)}
                  </div>
                </div>
              </div>
              <div
                className={`text-sm font-semibold tabular-nums shrink-0 ${
                  esp > 0 && real > esp ? 'text-[#E53935]' : ''
                }`}
              >
                {formatEUR(real)}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Card 3: Personal Accounts (2 crisp rows) */}
      <section className="rev-card p-5 space-y-2">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold">Contas Particulares · {yearData.year}</h2>
          <button
            type="button"
            onClick={() => onNavigate('personal')}
            className="text-xs font-medium text-[#0075EB] dark:text-[#3B9EFF]"
          >
            Abrir
          </button>
        </div>

        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
          <button
            type="button"
            onClick={() => onNavigate('personal')}
            className="w-full py-2.5 flex items-center justify-between text-sm"
          >
            <span className="font-medium">Patrick</span>
            <span className="font-semibold tabular-nums">
              {formatEUR(patrickAnnual.totalSobra)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('personal')}
            className="w-full py-2.5 flex items-center justify-between text-sm"
          >
            <span className="font-medium">Sofia</span>
            <span className="font-semibold tabular-nums">{formatEUR(sofiaAnnual.totalSobra)}</span>
          </button>
        </div>
      </section>

      {/* Optional Analytics Toggle (hidden by default so Home stays calm & clean) */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => setShowCharts((s) => !s)}
          className="pressable rev-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          {showCharts ? 'Esconder gráficos' : 'Ver gráficos anuais'}
        </button>
      </div>

      {showCharts && (
        <div className="space-y-4">
          <section className="rev-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Poupança Mensal ({yearData.year})</h2>
              <span className="text-xs text-[#6B7280] dark:text-[#8E959E] tabular-nums">
                Média {formatEUR(summary.mediaMensal)}
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0075EB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0075EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,149,158,0.16)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#8E959E" />
                  <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#8E959E" />
                  <Tooltip
                    formatter={(v: unknown) => formatEUR(Number(v || 0))}
                    contentStyle={{
                      borderRadius: 14,
                      border: 'none',
                      backgroundColor: '#191C1F',
                      color: '#fff',
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Poupança"
                    stroke="#0075EB"
                    strokeWidth={2}
                    fill="url(#revGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rev-card p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Extras por palavra-chave</h2>
              <div className="relative w-full sm:w-52">
                <Search className="w-3.5 h-3.5 text-[#8E959E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Filtrar extras por palavra-chave"
                  value={extrasQuery}
                  onChange={(e) => setExtrasQuery(e.target.value)}
                  placeholder="Ex: farmácia, café..."
                  className="w-full rounded-full bg-[#F2F4F7] dark:bg-[#22252A] pl-8 pr-7 py-1.5 text-xs"
                />
                {extrasQuery && (
                  <button
                    type="button"
                    onClick={() => setExtrasQuery('')}
                    aria-label="Limpar filtro"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E959E]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setExtrasQuery('')}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  extrasQuery === '' ? 'rev-btn-primary' : 'rev-btn-secondary'
                }`}
              >
                Todos ({formatEURCompact(extrasEvolution.annualTotal)})
              </button>
              {extrasSuggestions.map((tag) => {
                const active = extrasQuery.trim().toLowerCase() === tag.display.toLowerCase();
                return (
                  <button
                    key={tag.keyword}
                    type="button"
                    onClick={() => setExtrasQuery(active ? '' : tag.display)}
                    className={`px-3 py-1 rounded-full text-xs font-medium tabular-nums ${
                      active ? 'rev-btn-primary' : 'rev-btn-secondary'
                    }`}
                  >
                    {tag.display} · {formatEURCompact(tag.total)}
                  </button>
                );
              })}
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={extrasChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,149,158,0.16)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#8E959E" />
                  <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#8E959E" />
                  <Tooltip
                    formatter={(v: unknown) => formatEUR(Number(v || 0))}
                    contentStyle={{
                      borderRadius: 14,
                      border: 'none',
                      backgroundColor: '#191C1F',
                      color: '#fff',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Extras" fill="#0075EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
