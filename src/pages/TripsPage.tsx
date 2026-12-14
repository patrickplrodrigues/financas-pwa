import React, { useState } from 'react';
import { Check, Pencil, Plane, Plus, Trash2, Users, X } from 'lucide-react';
import { useFinance } from '../store/FinanceContext';
import { useToast } from '../components/ToastProvider';
import { getTripTotals } from '../lib/calculations';
import { formatEUR } from '../lib/format';
import { evaluateMathExpression } from '../lib/mathExpr';
import { AmountInput } from '../components/AmountInput';

export const TripsPage: React.FC = () => {
  const {
    state,
    addTrip,
    updateTripSplitCount,
    deleteTrip,
    addTripItem,
    updateTripItem,
    deleteTripItem,
  } = useFinance();

  const { showToast } = useToast();
  const [selectedTripId, setSelectedTripId] = useState<string>(state.trips[0]?.id || '');
  const [newTripName, setNewTripName] = useState('');
  const [newTripSplit, setNewTripSplit] = useState('2');

  const [itemDesc, setItemDesc] = useState('');
  const [itemAmount, setItemAmount] = useState('');
  const [itemNote, setItemNote] = useState('');

  // Inline editing state for a trip item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  const startEditItem = (item: { id: string; description: string; amount: number; expression?: string; note?: string }) => {
    setEditingItemId(item.id);
    setEditDesc(item.description);
    setEditAmount(item.expression || String(item.amount).replace('.', ','));
    setEditNote(item.note || '');
  };

  const commitEditItem = (tripId: string, itemId: string) => {
    const res = evaluateMathExpression(editAmount);
    if (!res.ok || !editDesc.trim()) return;
    updateTripItem(tripId, itemId, {
      description: editDesc.trim(),
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      note: editNote.trim() || undefined,
    });
    setEditingItemId(null);
  };

  const selectedTrip =
    state.trips.find((t) => t.id === selectedTripId) || state.trips[0] || null;

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTripName.trim()) return;
    addTrip(newTripName.trim(), Number(newTripSplit) || 2, state.activeYear);
    showToast({ message: `Viagem "${newTripName.trim()}" criada.`, tone: 'success' });
    setNewTripName('');
  };

  const handleDeleteTrip = (tripId: string, name: string) => {
    if (!window.confirm(`Apagar a viagem "${name}" e todas as suas despesas?`)) return;
    deleteTrip(tripId);
    showToast({ message: `Viagem "${name}" apagada.` });
  };

  const handleAddItem = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedTrip) return;
    const res = evaluateMathExpression(itemAmount);
    if (!res.ok || !itemDesc.trim()) return;
    addTripItem(selectedTrip.id, {
      description: itemDesc.trim(),
      amount: res.value,
      expression: res.isExpression ? res.normalized : undefined,
      note: itemNote.trim() || undefined,
    });
    showToast({
      message: `Adicionado: ${itemDesc.trim()} (${formatEUR(res.value)})`,
      tone: 'success',
    });
    setItemDesc('');
    setItemAmount('');
    setItemNote('');
  };

  const handleDeleteTripItem = (
    tripId: string,
    item: { id: string; description: string; amount: number; expression?: string; note?: string }
  ) => {
    deleteTripItem(tripId, item.id);
    showToast({
      message: `Apagado: ${item.description}`,
      onUndo: () =>
        addTripItem(tripId, {
          description: item.description,
          amount: item.amount,
          expression: item.expression,
          note: item.note,
        }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Viagens & Eventos
          </h1>
          <p className="text-sm text-[#6B7280] dark:text-[#8E959E]">
            Divisão automática de despesas por pessoa e controlo de quem deve
          </p>
        </div>

        <form onSubmit={handleCreateTrip} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Nome da nova viagem"
            value={newTripName}
            onChange={(e) => setNewTripName(e.target.value)}
            placeholder="Nova viagem (ex: Berlim 2027)"
            className="rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#16181A] px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-1.5 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#16181A] px-2.5 py-1">
            <label htmlFor="new-trip-split" className="text-xs font-medium text-[#6B7280] dark:text-[#8E959E]">
              Pessoas:
            </label>
            <input
              id="new-trip-split"
              type="number"
              min={1}
              max={20}
              value={newTripSplit}
              onChange={(e) => setNewTripSplit(e.target.value)}
              className="w-11 bg-transparent py-1 text-sm font-bold text-center tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={!newTripName.trim()}
            className="pressable rounded-[10px] bg-[#191C1F] hover:bg-[#2D3136] dark:bg-emerald-600 disabled:opacity-40 text-white px-3.5 py-2 text-sm font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Criar
          </button>
        </form>
      </div>

      {/* Trip Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {state.trips.map((trip) => {
          const active = selectedTrip?.id === trip.id;
          return (
            <button
              key={trip.id}
              onClick={() => setSelectedTripId(trip.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold shrink-0 transition ${
                active
                  ? 'bg-[#16181A] dark:bg-white text-white dark:text-[#191C1F]'
                  : 'bg-white dark:bg-[#16181A] border border-black/[0.06] dark:border-white/[0.08] text-[#6B7280] dark:text-[#8E959E]'
              }`}
            >
              <Plane className="w-4 h-4" />
              {trip.name} ({trip.year})
            </button>
          );
        })}
      </div>

      {selectedTrip ? (
        (() => {
          const totals = getTripTotals(selectedTrip);
          return (
            <div className="space-y-5">
              {/* Trip Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rev-card p-5">
                  <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">Total da Viagem</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums mt-1">
                    {formatEUR(totals.total)}
                  </div>
                </div>

                <div className="rev-card p-5">
                  <div className="text-xs text-[#6B7280] dark:text-[#8E959E]">
                    Valor por Pessoa
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#0075EB] dark:text-[#3B9EFF] mt-1">
                    {formatEUR(totals.perPerson)}
                  </div>
                </div>

                <div className="rev-card p-5 flex items-center justify-between">
                  <div>
                    <label
                      htmlFor="trip-split-count"
                      className="text-xs font-medium text-[#6B7280] dark:text-[#8E959E] flex items-center gap-1"
                    >
                      <Users className="w-3.5 h-3.5" /> Dividir por
                    </label>
                    <div className="flex items-center gap-2 mt-1.5">
                      <input
                        id="trip-split-count"
                        type="number"
                        min={1}
                        max={30}
                        value={selectedTrip.splitCount}
                        onChange={(e) =>
                          updateTripSplitCount(selectedTrip.id, Number(e.target.value) || 1)
                        }
                        className="w-16 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F2F4F7] dark:bg-[#22252A] px-2 py-1 text-lg font-bold text-center tabular-nums"
                      />
                      <span className="text-sm text-[#6B7280] dark:text-[#8E959E]">pessoas</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTrip(selectedTrip.id, selectedTrip.name)}
                    className="pressable min-w-10 min-h-10 rounded-[10px] flex items-center justify-center text-[#6B7280] hover:text-rose-700 hover:bg-rose-500/10"
                    title="Apagar viagem"
                    aria-label={`Apagar viagem ${selectedTrip.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Add Expense Form + Table */}
              <div className="rev-card overflow-hidden">
                <form
                  onSubmit={handleAddItem}
                  className="p-4 bg-[#F2F4F7]/70 dark:bg-black/30 border-b border-black/[0.06] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start"
                >
                  <input
                    type="text"
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Rubrica (ex: Voos, Hotel, Seguro...)"
                    className="sm:col-span-4 rounded-xl border border-black/[0.06] dark:border-white/[0.1] bg-white dark:bg-[#16181A] px-3 py-2.5 text-sm"
                  />
                  <AmountInput
                    value={itemAmount}
                    onChange={setItemAmount}
                    placeholder="Valor ou soma"
                    className="sm:col-span-3"
                    onEnter={handleAddItem}
                  />
                  <input
                    type="text"
                    value={itemNote}
                    onChange={(e) => setItemNote(e.target.value)}
                    placeholder="Nota (ex: mãe deve este valor)"
                    className="sm:col-span-3 rounded-xl border border-black/[0.06] dark:border-white/[0.1] bg-white dark:bg-[#16181A] px-3 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!itemDesc.trim() || !evaluateMathExpression(itemAmount).ok}
                    className="sm:col-span-2 h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-sm"
                  >
                    + Adicionar
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-xs text-[#6B7280]">
                        <th className="text-left px-5 py-3 font-semibold">Descrição</th>
                        <th className="text-right px-4 py-3 font-semibold">Total</th>
                        <th className="text-right px-4 py-3 font-semibold">
                          Por Pessoa (÷{totals.splitCount})
                        </th>
                        <th className="text-left px-4 py-3 font-semibold">Notas</th>
                        <th className="w-20 px-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] tabular-nums">
                      {selectedTrip.items.map((item) => {
                        const isEditing = editingItemId === item.id;
                        if (isEditing) {
                          const parsedEdit = evaluateMathExpression(editAmount);
                          return (
                            <tr key={item.id} className="bg-emerald-500/5">
                              <td className="px-4 py-2.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editDesc}
                                  onChange={(e) => setEditDesc(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') commitEditItem(selectedTrip.id, item.id);
                                    if (e.key === 'Escape') setEditingItemId(null);
                                  }}
                                  className="w-full rounded-lg border border-black/[0.06] dark:border-white/[0.1] bg-white dark:bg-[#16181A] px-2.5 py-1.5 text-xs sm:text-sm font-semibold focus:border-emerald-500 focus:outline-none"
                                />
                              </td>
                              <td className="px-3 py-2.5 align-top">
                                <AmountInput
                                  value={editAmount}
                                  onChange={setEditAmount}
                                  compact
                                  placeholder="Valor"
                                  className="min-w-[120px]"
                                  onEnter={() => commitEditItem(selectedTrip.id, item.id)}
                                  onEscape={() => setEditingItemId(null)}
                                />
                              </td>
                              <td className="px-4 py-2.5 text-right text-indigo-600 dark:text-indigo-400 font-semibold">
                                {parsedEdit.ok ? formatEUR(parsedEdit.value / totals.splitCount) : '—'}
                              </td>
                              <td className="px-3 py-2.5">
                                <input
                                  type="text"
                                  value={editNote}
                                  onChange={(e) => setEditNote(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') commitEditItem(selectedTrip.id, item.id);
                                    if (e.key === 'Escape') setEditingItemId(null);
                                  }}
                                  placeholder="Nota..."
                                  className="w-full rounded-lg border border-black/[0.06] dark:border-white/[0.1] bg-white dark:bg-[#16181A] px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                                />
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => commitEditItem(selectedTrip.id, item.id)}
                                    disabled={!editDesc.trim() || !parsedEdit.ok}
                                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white transition"
                                    title="Guardar (Enter)"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingItemId(null)}
                                    className="p-1.5 rounded-lg bg-[#EBEDF0] dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition"
                                    title="Cancelar (Esc)"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        }
                        return (
                          <tr
                            key={item.id}
                            onDoubleClick={() => startEditItem(item)}
                            className="hover:bg-[#F2F4F7] dark:hover:bg-white/[0.04]"
                          >
                            <td className="px-5 py-3">
                              <div className="font-semibold">{item.description}</div>
                              {item.expression && (
                                <div className="text-[11px] text-[#8E959E] font-mono">
                                  ={item.expression}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-bold">
                              {formatEUR(item.amount)}
                            </td>
                            <td className="px-4 py-3 text-right text-indigo-600 dark:text-indigo-400 font-semibold">
                              {formatEUR(item.amount / totals.splitCount)}
                            </td>
                            <td className="px-4 py-3 text-xs text-amber-600 dark:text-amber-400">
                              {item.note || '—'}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditItem(item)}
                                  className="pressable min-w-9 min-h-9 rounded-[10px] flex items-center justify-center text-[#6B7280] dark:text-[#8E959E] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-[#00A86B] dark:hover:text-emerald-400"
                                  title="Editar"
                                  aria-label={`Editar ${item.description}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTripItem(selectedTrip.id, item)}
                                  className="pressable min-w-9 min-h-9 rounded-[10px] flex items-center justify-center text-[#6B7280] dark:text-[#8E959E] hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-400"
                                  title="Apagar"
                                  aria-label={`Apagar ${item.description}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#16181A] border border-black/[0.06] dark:border-white/[0.08] p-10 text-center text-sm text-[#8E959E]">
          Ainda não existem viagens. Crie a primeira acima!
        </div>
      )}
    </div>
  );
};
