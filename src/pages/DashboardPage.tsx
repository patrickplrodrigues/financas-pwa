import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  Landmark,
  PiggyBank,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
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
import type { NavTab } from '../components/Layout';

export const DashboardPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { state, yearData, setActiveMonth } = useFinance();

  const summary = useMemo(() => getAnnualSummary(yearData), [yearData]);
  const prevYearData = state.years[yearData.year - 1];
  const prevSummary = useMemo(
    () => (prevYearData ? getAnnualSummary(prevYearData) : null),
    [prevYearData]
  );

  const activeMonthTotals = useMemo(
    () => getMonthTotals(yearData, state.activeMonth),
    [yearData, state.activeMonth]
  );

  const patrickAnnual = useMemo(() => getPersonalAnnualTotals(yearData, 'patrick'), [yearData]);
  const sofiaAnnual = useMemo(() => getPersonalAnnualTotals(yearData, 'sofia'), [yearData]);

  const monthlyChartData = useMemo(
    () =>
      MONTHS_SHORT_PT.map((name, idx) => ({
        name,
        Entradas: summary.monthlySummaries[idx].totalEntradas,
        Despesas: summary.monthlySummaries[idx].despesaReal,
        Poupança: summary.monthlySummaries[idx].poupancaEfetiva,
        ...(prevSummary ? { [`Poupança ${yearData.year - 1}`]: prevSummary.monthlySavings[idx] } : {}),
      })),
    [summary, prevSummary, yearData.year]
  );

  const categoryBarData = useMemo(() => {
    const m = yearData.months[state.activeMonth];
    return yearData.categories.map((cat) => ({
      name: cat.name.length > 12 ? `${cat.name.slice(0, 11)}…` : cat.name,
      fullName: cat.name,
      Esperado: m.esperado[cat.id] || 0,
      Real: getCategoryReal(m, cat.id, cat.isExtras),
    }));
  }, [yearData, state.activeMonth]);

  const [extrasQuery, setExtrasQuery] = useState('');

  const extrasSuggestions = useMemo(
    () => getExtrasKeywordSuggestions(yearData, 8),
    [yearData]
  );

  const extrasEvolution = useMemo(
    () => getExtrasEvolutionByKeyword(yearData, extrasQuery),
    [yearData, extrasQuery]
  );

  const extrasChartData = useMemo(
    () =>
      MONTHS_SHORT_PT.map((name, idx) => ({
        name,
        Extras: extrasEvolution.monthly[idx]?.total || 0,
        movimentos: extrasEvolution.monthly[idx]?.count || 0,
      })),
    [extrasEvolution]
  );

  const activeMonthHasData =
    activeMonthTotals.totalEntradas > 0 || activeMonthTotals.despesaReal > 0;

  return (
    <div className="space-y-6">
      {/* Header — iOS Large Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            Patrick & Sofia · {yearData.year}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Resumo
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visão geral das finanças conjuntas, poupança e contas particulares
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={state.activeMonth}
            onChange={(e) => setActiveMonth(Number(e.target.value))}
            className="rounded-2xl ios-card px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            {MONTHS_PT.map((m, idx) => (
              <option key={m} value={idx}>
                {m}
              </option>
            ))}
          </select>
          <button
            onClick={() => onNavigate('monthly')}
            className="pressable rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2.5 text-sm font-bold shadow-sm hover:opacity-90"
          >
            Abrir Mês
          </button>
        </div>
      </div>

      {/* Apple Wallet Hero Wealth Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          onClick={() => onNavigate('savings')}
          className="pressable lg:col-span-7 cursor-pointer rounded-[28px] hero-wallet text-white p-6 sm:p-7 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">
              Poupança Líquida · {yearData.year}
            </span>
            <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center">
              <PiggyBank className="w-4.5 h-4.5" />
            </div>
          </div>

          <div>
            <div className="font-display text-4xl sm:text-[44px] font-extrabold tabular-nums tracking-tight leading-none">
              {formatEUR(summary.poupancaLiquida)}
            </div>
            <p className="text-xs text-white/75 mt-2">
              Saldo líquido disponível em conta conjunta
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-2xl bg-white/12 backdrop-blur-md px-3.5 py-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/70">Inicial</div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {formatEUR(yearData.poupancaInicial)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 backdrop-blur-md px-3.5 py-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/70">Mensal</div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {formatEUR(summary.somaPoupancaMensal)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white/12 backdrop-blur-md px-3.5 py-2.5">
              <div className="text-[10px] uppercase tracking-wider text-white/70">Entradas Extra</div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                +{formatEUR(summary.entradasExtra)}
              </div>
            </div>
          </div>
        </div>

        <div
          onClick={() => onNavigate('savings')}
          className="pressable lg:col-span-5 cursor-pointer rounded-[28px] hero-obsidian text-white p-6 sm:p-7 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-200/85">
              Património Total
            </span>
            <div className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Landmark className="w-4.5 h-4.5 text-indigo-300" />
            </div>
          </div>

          <div>
            <div className="font-display text-3xl sm:text-[38px] font-extrabold tabular-nums tracking-tight leading-none">
              {formatEUR(summary.patrimonioTotal)}
            </div>
            <p className="text-xs text-slate-300/75 mt-2">
              Inclui investimentos e valores a receber
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-2xl bg-white/8 backdrop-blur-md px-3.5 py-2.5 border border-white/8">
              <div className="text-[10px] uppercase tracking-wider text-indigo-200/70">
                Investimentos
              </div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {formatEUR(summary.investimentos)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/8 backdrop-blur-md px-3.5 py-2.5 border border-white/8">
              <div className="text-[10px] uppercase tracking-wider text-indigo-200/70">
                Empréstimos
              </div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {formatEUR(summary.emprestimos)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Bento KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          onClick={() => onNavigate('monthly')}
          className="pressable cursor-pointer rounded-[24px] ios-card p-5 hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold mb-2">
            <span>Poupança — {MONTHS_PT[state.activeMonth]}</span>
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                activeMonthTotals.variacaoDespesa <= 0
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/12 text-rose-500'
              }`}
            >
              {activeMonthTotals.variacaoDespesa <= 0 ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
            </span>
          </div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
            {formatEUR(activeMonthTotals.poupancaReal)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeMonthHasData ? (
              <>
                Esperado: {formatEUR(activeMonthTotals.poupancaEsperado)} · Despesa:{' '}
                {formatEUR(activeMonthTotals.despesaReal)}
              </>
            ) : (
              'Mês ainda sem movimentos reais'
            )}
          </div>
        </div>

        <div className="rounded-[24px] ios-card p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold mb-2">
            <span>Média Poupança Mensal</span>
            <span className="w-7 h-7 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
            {formatEUR(summary.mediaMensal)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Mediana: {formatEUR(summary.medianaMensal)} · Ano: {formatEUR(summary.somaPoupancaMensal)}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Savings & Cashflow */}
        <div className="rounded-[26px] ios-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base">Evolução Mensal ({yearData.year})</h2>
              <p className="text-xs text-slate-500">
                {prevSummary
                  ? `Poupança mensal vs. ${yearData.year - 1}`
                  : 'Entradas, Despesas Reais e Poupança'}
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="poupGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  formatter={(v: unknown) => formatEUR(Number(v || 0))}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.25)',
                    backgroundColor: 'rgba(15,23,42,0.92)',
                    color: '#f8fafc',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="Poupança"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#poupGrad)"
                />
                {prevSummary ? (
                  <Area
                    type="monotone"
                    dataKey={`Poupança ${yearData.year - 1}`}
                    stroke="#6366f1"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                ) : (
                  <Area
                    type="monotone"
                    dataKey="Despesas"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    fill="none"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Esperado vs Real */}
        <div className="rounded-[26px] ios-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base">
                Esperado vs. Real — {MONTHS_PT[state.activeMonth]}
              </h2>
              <p className="text-xs text-slate-500">Comparação por categoria</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBarData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" interval={0} angle={-20} textAnchor="end" height={46} />
                <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip
                  formatter={(v: unknown) => formatEUR(Number(v || 0))}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.25)',
                    backgroundColor: 'rgba(15,23,42,0.92)',
                    color: '#f8fafc',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Esperado" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Real" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Extras Evolution by Tag / Keyword */}
      <section className="rounded-[26px] ios-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-pink-500/12 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-base">
                Evolução de Extras por Palavra-chave ({yearData.year})
              </h2>
              <p className="text-xs text-slate-500">
                Filtra por uma ou mais palavras separadas por vírgula (ex.: farmácia, café, prenda)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={extrasQuery}
                onChange={(e) => setExtrasQuery(e.target.value)}
                placeholder="Ex: farmácia, restaurante..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-8 pr-8 py-1.5 text-xs sm:text-sm focus:border-pink-500 focus:outline-none"
              />
              {extrasQuery && (
                <button
                  type="button"
                  onClick={() => setExtrasQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Limpar filtro"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Tag Pills + Summary Metrics */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExtrasQuery('')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                extrasQuery.trim() === ''
                  ? 'bg-pink-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Todos os Extras
            </button>
            {extrasSuggestions.map((tag) => {
              const active = extrasQuery.trim().toLowerCase() === tag.display.toLowerCase();
              return (
                <button
                  key={tag.keyword}
                  type="button"
                  onClick={() => setExtrasQuery(active ? '' : tag.display)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition tabular-nums ${
                    active
                      ? 'bg-pink-600 text-white font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-pink-500/15 hover:text-pink-600 dark:hover:text-pink-400'
                  }`}
                >
                  {tag.display}{' '}
                  <span className="opacity-70">({formatEURCompact(tag.total)})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
            <div>
              <span className="text-slate-400">Total: </span>
              <span className="font-extrabold text-pink-600 dark:text-pink-400">
                {formatEUR(extrasEvolution.annualTotal)}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Movimentos: </span>
              <span className="font-bold">{extrasEvolution.annualCount}</span>
            </div>
            <div>
              <span className="text-slate-400">Média/mês ativo: </span>
              <span className="font-bold">{formatEUR(extrasEvolution.activeMonthsAvg)}</span>
            </div>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={extrasChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip
                formatter={(v: unknown) => [
                  formatEUR(Number(v || 0)),
                  extrasQuery.trim() ? `Extras "${extrasQuery.trim()}"` : 'Total Extras',
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid rgba(148,163,184,0.25)',
                  backgroundColor: 'rgba(15,23,42,0.92)',
                  color: '#f8fafc',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="Extras" fill="#ec4899" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Bottom Summary Strip: Personal Sobras + Annual Cashflow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('personal')}
          className="pressable cursor-pointer rounded-[22px] ios-card p-4 flex items-center justify-between hover:border-emerald-500/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Sobra Patrick ({yearData.year})</div>
              <div className="font-display text-lg font-extrabold tabular-nums">
                {formatEUR(patrickAnnual.totalSobra)}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-400">Ver →</span>
        </div>

        <div
          onClick={() => onNavigate('personal')}
          className="pressable cursor-pointer rounded-[22px] ios-card p-4 flex items-center justify-between hover:border-emerald-500/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-pink-500/12 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Sobra Sofia ({yearData.year})</div>
              <div className="font-display text-lg font-extrabold tabular-nums">
                {formatEUR(sofiaAnnual.totalSobra)}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-400">Ver →</span>
        </div>

        <div
          onClick={() => onNavigate('annual')}
          className="pressable cursor-pointer rounded-[22px] ios-card p-4 flex items-center justify-between hover:border-emerald-500/40"
        >
          <div>
            <div className="text-xs text-slate-500">Entradas vs. Saídas ({yearData.year})</div>
            <div className="text-sm font-bold tabular-nums mt-0.5">
              <span className="text-emerald-600 dark:text-emerald-400">
                +{formatEUR(summary.totalEntradasAno)}
              </span>{' '}
              /{' '}
              <span className="text-rose-500">-{formatEUR(summary.totalDespesasAno)}</span>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-400">Grelha →</span>
        </div>
      </div>
    </div>
  );
};
