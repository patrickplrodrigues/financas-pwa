import fs from 'node:fs';
import path from 'node:path';

const SCRATCH_DIR =
  'C:\\Users\\Trick\\.gemini\\antigravity\\brain\\f4e4009f-7e76-4efc-ace8-bcb56398f387\\scratch';
const OUT_FILE = path.resolve('src/data/seedData.json');

function readJson(filename) {
  const raw = fs.readFileSync(path.join(SCRATCH_DIR, filename), 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

function parseNum(v) {
  if (typeof v === 'number') return Math.round((v + Number.EPSILON) * 100) / 100;
  if (typeof v !== 'string') return 0;
  const cleaned = v
    .replace(/\u00a0/g, '')
    .replace(/\s+/g, '')
    .replace(/€/g, '')
    .replace(/\./g, '')
    .replace(/,/g, '.');
  if (!cleaned || cleaned === '-') return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
}

function cleanFormula(f) {
  if (typeof f !== 'string') return undefined;
  const t = f.trim();
  if (!t.startsWith('=')) return undefined;
  return t.slice(1).trim();
}

/**
 * Splits a purely numeric +/- expression (no cell refs, no * or /) into individual entries
 * if and only if the split terms sum to the exact evaluated value.
 */
function splitPureSumFormula(formulaStr, evaluatedValue, baseLabel, idPrefix) {
  const expr = cleanFormula(formulaStr);
  if (!expr) return null;
  if (/[A-Za-z*/()]/.test(expr)) return null;
  const parts = expr.match(/[+-]?\s*\d+(?:[.,]\d+)?/g);
  if (!parts || parts.length <= 1) return null;
  const nums = parts.map((p) => parseNum(p.replace(/\s+/g, '')));
  const sum = Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
  if (Math.abs(sum - evaluatedValue) > 0.01) return null;
  return nums.map((amount, idx) => ({
    id: `${idPrefix}_${idx + 1}`,
    label: amount < 0 ? `${baseLabel} (reembolso/acerto)` : `${baseLabel} #${idx + 1}`,
    amount,
  }));
}

const DEFAULT_CATEGORIES = [
  { id: 'casa', name: 'Prestação casa', icon: 'Home', color: '#3b82f6' },
  { id: 'seguros', name: 'Seguros', icon: 'Shield', color: '#6366f1' },
  { id: 'luz', name: 'Luz', icon: 'Zap', color: '#f59e0b' },
  { id: 'agua', name: 'Água', icon: 'Droplets', color: '#06b6d4' },
  { id: 'telecom', name: 'Telecomunicações', icon: 'Wifi', color: '#8b5cf6' },
  { id: 'gasolina', name: 'Gasolina', icon: 'Fuel', color: '#ef4444' },
  { id: 'via_verde', name: 'Via verde', icon: 'Car', color: '#10b981' },
  {
    id: 'alimentacao',
    name: 'Alimentação',
    icon: 'ShoppingCart',
    color: '#22c55e',
    linkToMealCards: true,
  },
  { id: 'extras', name: 'Extras', icon: 'Sparkles', color: '#ec4899', isExtras: true },
  {
    id: 'particulares',
    name: 'Saída contas particulares',
    icon: 'Wallet',
    color: '#14b8a6',
    isPersonalTransfer: true,
  },
];

function build2026() {
  const cVal = readJson('conjuntas_val.json');
  const cForm = readJson('conjuntas_form.json');
  const sVal = readJson('sofia_val.json');
  const sForm = readJson('sofia_form.json');
  const pVal = readJson('patrick_val.json');
  const pForm = readJson('patrick_form.json');
  const nyVal = readJson('ny_val.json');
  const nyForm = readJson('ny_form.json');

  const valAt = (grid, r, c) => (grid[r] && grid[r][c] !== undefined ? grid[r][c] : '');
  const mealRateFi = parseNum(valAt(cVal, 3, 17)) || 8.5;
  const mealRateTrick = parseNum(valAt(cVal, 4, 17)) || 9.6;

  // 12 months of FINANÇAS CONJUNTAS 2026
  const months = [];
  for (let m = 0; m < 12; m++) {
    const incCol = 1 + m; // B..M
    const espCol = 1 + m * 2; // B, D, F, ...
    const realCol = 2 + m * 2; // C, E, G, ...

    const salarioSofia = parseNum(valAt(cVal, 3, incCol));
    const salarioPatrick = parseNum(valAt(cVal, 4, incCol));
    const cartaoRefeicaoTrick = parseNum(valAt(cVal, 5, incCol));
    const cartaoRefeicaoFi = parseNum(valAt(cVal, 6, incCol));

    const esperado = {};
    const entries = {};

    // Expense rows are 12..21 (0-based)
    DEFAULT_CATEGORIES.forEach((cat, idx) => {
      const rowIdx = 12 + idx;
      esperado[cat.id] = parseNum(valAt(cVal, rowIdx, espCol));
      if (!cat.isExtras) {
        const realVal = parseNum(valAt(cVal, rowIdx, realCol));
        const rawForm = valAt(cForm, rowIdx, realCol);
        if (realVal !== 0) {
          const split = splitPureSumFormula(
            rawForm,
            realVal,
            cat.name,
            `c26_m${m}_${cat.id}`
          );
          if (split) {
            entries[cat.id] = split;
          } else {
            entries[cat.id] = [
              {
                id: `c26_m${m}_${cat.id}_1`,
                label: cat.name,
                amount: realVal,
                expression: cleanFormula(rawForm),
              },
            ];
          }
        } else {
          entries[cat.id] = [];
        }
      }
    });

    // Monthly Extras rows are 27..46 (0-based; row 47 is TOTAL)
    const extras = [];
    for (let r = 27; r <= 46; r++) {
      const label = String(valAt(cVal, r, espCol) || '').trim();
      const amount = parseNum(valAt(cVal, r, realCol));
      const rawForm = valAt(cForm, r, realCol);
      if (label || amount !== 0) {
        extras.push({
          id: `ext26_m${m}_r${r}`,
          label: label || 'Acerto / Extra',
          amount,
          expression: cleanFormula(rawForm),
        });
      }
    }

    months.push({
      month: m,
      incomes: {
        salarioSofia,
        salarioPatrick,
        cartaoRefeicaoTrick,
        cartaoRefeicaoFi,
      },
      esperado,
      entries,
      extras,
      // In 2026 sheet, April (H24) and December (X24) referenced Esperado in the annual POUPANÇA rollup
      useEsperadoInAnnualSavings: m === 3 || m === 11,
    });
  }

  // Annual Savings Vault (rows 68..117, 0-based)
  const savingsMovements = [];
  // Extraordinary Entradas: rows 68..74 (0-based)
  for (let r = 68; r <= 74; r++) {
    const label = String(valAt(cVal, r, 0) || '').trim();
    const amount = parseNum(valAt(cVal, r, 1));
    const rawForm = valAt(cForm, r, 1);
    if (label && amount !== 0) {
      savingsMovements.push({
        id: `sav_ent26_${r}`,
        kind: 'entrada',
        label,
        entries: [
          {
            id: `sav_ent26_${r}_1`,
            label,
            amount,
            expression: cleanFormula(rawForm),
          },
        ],
      });
    }
  }

  // Extraordinary Saídas: rows 76..114 (0-based)
  for (let r = 76; r <= 114; r++) {
    const label = String(valAt(cVal, r, 0) || '').trim();
    const amount = parseNum(valAt(cVal, r, 1));
    const rawForm = valAt(cForm, r, 1);
    if (label && amount !== 0) {
      const split = splitPureSumFormula(rawForm, amount, label, `sav_sai26_${r}`);
      savingsMovements.push({
        id: `sav_sai26_${r}`,
        kind: 'saida',
        label,
        linkedTripId: label === 'NY' ? 'trip_ny_2026' : undefined,
        entries: split || [
          {
            id: `sav_sai26_${r}_1`,
            label,
            amount,
            expression: cleanFormula(rawForm),
          },
        ],
      });
    }
  }

  // Investimentos (row 115, 0-based)
  const invAmount = parseNum(valAt(cVal, 115, 1));
  const invForm = valAt(cForm, 115, 1);
  if (invAmount !== 0) {
    const split = splitPureSumFormula(invForm, invAmount, 'Aporte Investimento', 'sav_inv26');
    savingsMovements.push({
      id: 'sav_inv26',
      kind: 'investimento',
      label: 'Investimentos 2026',
      entries: split || [{ id: 'sav_inv26_1', label: 'Investimentos', amount: invAmount }],
    });
  }

  // Poupança Inicial (row 116, 0-based)
  const poupancaInicial = parseNum(valAt(cVal, 116, 1));

  // Empréstimo mãe (row 117, 0-based)
  const empAmount = parseNum(valAt(cVal, 117, 1));
  const empForm = valAt(cForm, 117, 1);
  if (empAmount !== 0) {
    const split = splitPureSumFormula(empForm, empAmount, 'Empréstimo mãe', 'sav_emp26');
    savingsMovements.push({
      id: 'sav_emp26',
      kind: 'emprestimo',
      label: 'Empréstimo mãe',
      entries: split || [{ id: 'sav_emp26_1', label: 'Empréstimo mãe', amount: empAmount }],
    });
  }

  // Personal Tabs (Sofia & Patrick)
  // Valid 2026 column pairs (labelCol): [0, 2, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32]
  const PERSONAL_COLS = [0, 2, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];

  function parsePersonal(valGrid, formGrid, allowanceRow, maxEntryRow, partner) {
    return PERSONAL_COLS.map((labelCol, m) => {
      const amtCol = labelCol + 1;
      const allowance = parseNum(valAt(valGrid, allowanceRow, amtCol));
      const entries = [];
      for (let r = 4; r <= maxEntryRow; r++) {
        const label = String(valAt(valGrid, r, labelCol) || '').trim();
        const amount = parseNum(valAt(valGrid, r, amtCol));
        const rawForm = valAt(formGrid, r, amtCol);
        if (label || amount !== 0) {
          entries.push({
            id: `pers26_${partner}_m${m}_r${r}`,
            label: label || 'Despesa',
            amount,
            expression: cleanFormula(rawForm),
            createdBy: partner,
          });
        }
      }
      return {
        month: m,
        allowance,
        entries,
      };
    });
  }

  // Sofia: entries rows 4..16, VALOR MENSAL row 17 (0-based)
  const personalSofia = parsePersonal(sVal, sForm, 17, 16, 'sofia');
  // Patrick: entries rows 4..14, VALOR MENSAL row 15 (0-based)
  // Note: Patrick's Dec 2026 (m=11) was not yet closed in the sheet; keep its actual allowance/entries as-is
  const personalPatrick = parsePersonal(pVal, pForm, 15, 14, 'patrick');

  // Sofia's Side Ledger: Poupanças mãe (rows 40..52, 0-based)
  const maeEntries = [];
  for (let r = 40; r <= 52; r++) {
    const colA = String(valAt(sVal, r, 0) || '').trim();
    const colB = String(valAt(sVal, r, 1) || '').trim();
    const amount = parseNum(valAt(sVal, r, 2));
    if (colA || colB || amount !== 0) {
      const isDate = /^\d{4}\/\d{2}\/\d{2}$/.test(colB);
      maeEntries.push({
        id: `mae26_r${r}`,
        label: colA || (isDate ? 'Depósito' : colB) || 'Movimento',
        date: isDate ? colB.replace(/\//g, '-') : undefined,
        amount,
        createdBy: 'sofia',
      });
    }
  }

  const sideLedgers = [
    {
      id: 'ledger_poupancas_mae',
      owner: 'sofia',
      name: 'Poupanças mãe',
      description: 'Controlo de valores guardados / movimentos da mãe',
      entries: maeEntries,
    },
  ];

  // Trip Splitter: NY (rows 1..11, 0-based)
  const nyItems = [];
  for (let r = 1; r <= 11; r++) {
    const description = String(valAt(nyVal, r, 0) || '').trim();
    const amount = parseNum(valAt(nyVal, r, 1));
    const rawForm = valAt(nyForm, r, 1);
    const note = String(valAt(nyVal, r, 3) || '').trim();
    if (description || amount !== 0) {
      nyItems.push({
        id: `ny_r${r}`,
        description: description || 'Despesa',
        amount,
        expression: cleanFormula(rawForm),
        note: note || undefined,
      });
    }
  }

  const trips = [
    {
      id: 'trip_ny_2026',
      name: 'Nova Iorque (NY)',
      year: 2026,
      splitCount: 3,
      items: nyItems,
      linkedSavingsMovementId: 'sav_sai26_87',
    },
  ];

  const year2026 = {
    year: 2026,
    poupancaInicial,
    mealRateTrick,
    mealRateFi,
    categories: DEFAULT_CATEGORIES,
    months,
    savingsMovements,
    personal: {
      patrick: personalPatrick,
      sofia: personalSofia,
    },
  };

  // Build fresh 2027 initialized from 2026 closing liquid savings & late-2026 budgets
  const dec2026 = months[11];
  const defaultEsperado2027 = {
    casa: dec2026.esperado.casa || 840,
    seguros: dec2026.esperado.seguros || 63,
    luz: 65,
    agua: 25,
    telecom: dec2026.esperado.telecom || 29.98,
    gasolina: 150,
    via_verde: 30,
    alimentacao: 378.5,
    extras: 250,
    particulares: 200,
  };

  const months2027 = Array.from({ length: 12 }, (_, m) => ({
    month: m,
    incomes: {
      salarioSofia: 0,
      salarioPatrick: 0,
      cartaoRefeicaoTrick: 0,
      cartaoRefeicaoFi: 0,
    },
    esperado: { ...defaultEsperado2027 },
    entries: Object.fromEntries(
      DEFAULT_CATEGORIES.filter((c) => !c.isExtras).map((c) => [c.id, []])
    ),
    extras: [],
  }));

  const year2027 = {
    year: 2027,
    poupancaInicial: 15426.3, // Exact 2026 closing liquid savings
    mealRateTrick,
    mealRateFi,
    categories: DEFAULT_CATEGORIES,
    months: months2027,
    savingsMovements: [
      {
        id: 'sav_emp27_carry',
        kind: 'emprestimo',
        label: 'Empréstimo mãe (saldo de 2026)',
        entries: [{ id: 'sav_emp27_carry_1', label: 'Saldo transitado de 2026', amount: 700 }],
      },
    ],
    personal: {
      patrick: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
      sofia: Array.from({ length: 12 }, (_, m) => ({ month: m, allowance: 100, entries: [] })),
    },
  };

  return {
    activeYear: 2027,
    activeMonth: 0,
    activeUser: 'patrick',
    years: {
      2026: year2026,
      2027: year2027,
    },
    sideLedgers,
    trips,
  };
}

const seed = build2026();
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(seed, null, 2), 'utf8');
console.log('Generated', OUT_FILE);
console.log('2026 Poupança Inicial:', seed.years[2026].poupancaInicial);
console.log('2026 Savings movements:', seed.years[2026].savingsMovements.length);
console.log('2026 Side ledgers:', seed.sideLedgers.length, 'items:', seed.sideLedgers[0].entries.length);
console.log('2026 Trips:', seed.trips.length, 'items:', seed.trips[0].items.length);
