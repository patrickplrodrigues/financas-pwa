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
  ChevronDown,
  ChevronRight,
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

  const [extrasOpen, setExtrasOpen] = useState(false);
  const [extrasQuery, setExtrasQuery] = useState('');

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

  const activeMonthHasData =
    activeMonthTotals.totalEntradas > 0 || activeMonthTotals.despesaReal > 0;

  return (
    <div className="space-y-6">
      {/* Header — clean editorial serif title, zero kicker pill */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl tracking-tight">Resumo {yearData.year}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Finanças conjuntas, poupança anual e sobras particulares
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Selecionar mês ativo"
            value={state.activeMonth}
            onChange={(e) => setActiveMonth(Number(e.target.value))}
            className="rounded-[12px] border border-[#E5E0D6] dark:border-[#2C2925] bg-white dark:bg-[#1A1917] px-3.5 py-2 text-sm font-semibold"
          >
            {MONTHS_PT.map((m, idx) => (
              <option key={m} value={idx}>
                {m}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onNavigate('monthly')}
            className="pressable rounded-[12px] bg-[#181715] dark:bg-[#F4F2EC] text-[#F7F5F0] dark:text-[#181715] px-4 py-2 text-sm font-semibold hover:opacity-90"
          >
            Abrir Mês
          </button>
        </div>
      </div>

      {/* Single Focal Hero Ledger Cover (no nested cards, flat horizontal hairline breakdown) */}
      <button
        type="button"
        onClick={() => onNavigate('savings')}
        className="pressable w-full text-left ledger-hero p-6 sm:p-8 block"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-200/80">
              Poupança Líquida · {yearData.year}
            </div>
            <div className="font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight mt-2">
              {formatEUR(summary.poupancaLiquida)}
            </div>
            <p className="text-xs text-emerald-100/75 mt-1.5">
              Saldo líquido disponível em conta conjunta · clica para abrir o cofre anual
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/15 tabular-nums">
            <div>
              <div className="text-[11px] text-emerald-200/75">Património Total</div>
              <div className="text-base font-bold mt-0.5">{formatEUR(summary.patrimonioTotal)}</div>
            </div>
            <div>
              <div className="text-[11px] text-emerald-200/75">Inicial</div>
              <div className="text-base font-bold mt-0.5">{formatEUR(yearData.poupancaInicial)}</div>
            </div>
            <div>
              <div className="text-[11px] text-emerald-200/75">Poupança Mensal</div>
              <div className="text-base font-bold mt-0.5">
                {formatEUR(summary.somaPoupancaMensal)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-emerald-200/75">Investimentos</div>
              <div className="text-base font-bold mt-0.5">{formatEUR(summary.investimentos)}</div>
            </div>
          </div>
        </div>
      </button>

      {/* Secondary KPI Strip (2 clean ledger cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('monthly')}
          className="pressable text-left ledger-card p-5 hover:border-[#14532D]/40 dark:hover:border-emerald-500/40"
        >
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400 text-xs font-semibold mb-1.5">
            <span>Poupança — {MONTHS_PT[state.activeMonth]}</span>
            {activeMonthTotals.variacaoDespesa <= 0 ? (
              <ArrowUpRight className="w-4 h-4 text-[#14532D] dark:text-emerald-400" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-rose-700 dark:text-rose-400" />
            )}
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {formatEUR(activeMonthTotals.poupancaReal)}
          </div>
          <div className="mt-1.5 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
            {activeMonthHasData ? (
              <>
                Esperado: {formatEUR(activeMonthTotals.poupancaEsperado)} · Despesa:{' '}
                {formatEUR(activeMonthTotals.despesaReal)}
              </>
            ) : (
              'Mês ainda sem movimentos reais'
            )}
          </div>
        </button>

        <div className="ledger-card p-5">
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400 text-xs font-semibold mb-1.5">
            <span>Média Poupança Mensal</span>
            <TrendingUp className="w-4 h-4 text-[#14532D] dark:text-emerald-400" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {formatEUR(summary.mediaMensal)}
          </div>
          <div className="mt-1.5 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
            Mediana: {formatEUR(summary.medianaMensal)} · Ano: {formatEUR(summary.somaPoupancaMensal)}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ledger-card p-5">
          <div className="mb-4">
            <h2 className="font-bold text-base">Evolução Mensal ({yearData.year})</h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              {prevSummary
                ? `Poupança mensal comparada com ${yearData.year - 1}`
                : 'Entradas, despesas reais e poupança'}
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="poupGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#15803d" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#15803d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,113,108,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#78716c" />
                <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#78716c" />
                <Tooltip
                  formatter={(v: unknown) => formatEUR(Number(v || 0))}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(120,113,108,0.25)',
                    backgroundColor: '#181715',
                    color: '#f7f5f0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="Poupança"
                  stroke="#15803d"
                  strokeWidth={2.25}
                  fill="url(#poupGrad)"
                />
                {prevSummary ? (
                  <Area
                    type="monotone"
                    dataKey={`Poupança ${yearData.year - 1}`}
                    stroke="#78716c"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                ) : (
                  <Area
                    type="monotone"
                    dataKey="Despesas"
                    stroke="#b91c1c"
                    strokeWidth={1.75}
                    fill="none"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ledger-card p-5">
          <div className="mb-4">
            <h2 className="font-bold text-base">
              Esperado vs. Real — {MONTHS_PT[state.activeMonth]}
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">Comparação por categoria</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBarData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,113,108,0.18)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  stroke="#78716c"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={46}
                />
                <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#78716c" />
                <Tooltip
                  formatter={(v: unknown) => formatEUR(Number(v || 0))}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(120,113,108,0.25)',
                    backgroundColor: '#181715',
                    color: '#f7f5f0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Esperado" fill="#a8a29e" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Real" fill="#15803d" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Collapsible Extras Evolution by Tag (progressive disclosure, F17) */}
      <section className="ledger-card overflow-hidden">
        <button
          type="button"
          aria-expanded={extrasOpen}
          onClick={() => setExtrasOpen((o) => !o)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#F7F5F0]/70 dark:hover:bg-[#23211E]/60 transition-colors"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
            <div>
              <h2 className="font-bold text-sm sm:text-base">
                Analisar Extras por Palavra-chave ({yearData.year})
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Total anual de Extras: {formatEUR(extrasEvolution.annualTotal)} ·{' '}
                {extrasEvolution.annualCount} movimentos
              </p>
            </div>
          </div>
          {extrasOpen ? (
            <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-stone-500 shrink-0" />
          )}
        </button>

        {extrasOpen && (
          <div className="px-5 pb-5 pt-2 border-t border-[#E5E0D6] dark:border-[#2C2925] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setExtrasQuery('')}
                  className={`pressable px-3 py-1 rounded-full text-xs font-semibold ${
                    extrasQuery.trim() === ''
                      ? 'bg-[#181715] text-[#F7F5F0] dark:bg-[#F4F2EC] dark:text-[#181715]'
                      : 'bg-[#F1EEE7] dark:bg-[#23211E] text-stone-700 dark:text-stone-300'
                  }`}
                >
                  Todos
                </button>
                {extrasSuggestions.map((tag) => {
                  const active = extrasQuery.trim().toLowerCase() === tag.display.toLowerCase();
                  return (
                    <button
                      key={tag.keyword}
                      type="button"
                      onClick={() => setExtrasQuery(active ? '' : tag.display)}
                      className={`pressable px-3 py-1 rounded-full text-xs font-medium tabular-nums ${
                        active
                          ? 'bg-[#14532D] text-white dark:bg-emerald-600'
                          : 'bg-[#F1EEE7] dark:bg-[#23211E] text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {tag.display} ({formatEURCompact(tag.total)})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Filtrar extras por palavra-chave"
                  value={extrasQuery}
                  onChange={(e) => setExtrasQuery(e.target.value)}
                  placeholder="Ex: farmácia, café..."
                  className="w-full rounded-[10px] border border-[#E5E0D6] dark:border-[#2C2925] bg-[#F7F5F0] dark:bg-[#23211E] pl-8 pr-8 py-1.5 text-xs sm:text-sm"
                />
                {extrasQuery && (
                  <button
                    type="button"
                    onClick={() => setExtrasQuery('')}
                    aria-label="Limpar filtro de extras"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={extrasChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,113,108,0.18)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#78716c" />
                  <YAxis tickFormatter={formatEURCompact} tick={{ fontSize: 11 }} stroke="#78716c" />
                  <Tooltip
                    formatter={(v: unknown) => [
                      formatEUR(Number(v || 0)),
                      extrasQuery.trim() ? `Extras "${extrasQuery.trim()}"` : 'Total Extras',
                    ]}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid rgba(120,113,108,0.25)',
                      backgroundColor: '#181715',
                      color: '#f7f5f0',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Extras" fill="#b45309" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Summary Strip (semantic buttons, F4) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('personal')}
          className="pressable text-left ledger-card p-4 flex items-center justify-between hover:border-[#14532D]/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-[#F1EEE7] dark:bg-[#23211E] text-stone-700 dark:text-stone-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-stone-600 dark:text-stone-400">
                Sobra Patrick ({yearData.year})
              </div>
              <div className="font-display text-lg font-bold tabular-nums">
                {formatEUR(patrickAnnual.totalSobra)}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">Ver →</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('personal')}
          className="pressable text-left ledger-card p-4 flex items-center justify-between hover:border-[#14532D]/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-[#F1EEE7] dark:bg-[#23211E] text-stone-700 dark:text-stone-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-stone-600 dark:text-stone-400">
                Sobra Sofia ({yearData.year})
              </div>
              <div className="font-display text-lg font-bold tabular-nums">
                {formatEUR(sofiaAnnual.totalSobra)}
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">Ver →</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('annual')}
          className="pressable text-left ledger-card p-4 flex items-center justify-between hover:border-[#14532D]/40"
        >
          <div>
            <div className="text-xs text-stone-600 dark:text-stone-400">
              Entradas vs. Saídas ({yearData.year})
            </div>
            <div className="text-sm font-bold tabular-nums mt-0.5">
              <span className="text-[#14532D] dark:text-emerald-400">
                +{formatEUR(summary.totalEntradasAno)}
              </span>{' '}
              /{' '}
              <span className="text-rose-700 dark:text-rose-400">
                -{formatEUR(summary.totalDespesasAno)}
              </span>
            </div>
          </div>
          <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">Grelha →</span>
        </button>
      </div>
    </div>
  );
};
