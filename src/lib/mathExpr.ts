/**
 * Safe recursive-descent math expression evaluator supporting Portuguese decimal commas.
 * Examples:
 *   "30+10+30,05" -> 70.05
 *   "=182,4+22,95-0,35" -> 205
 *   "20*9,6" -> 192
 *   "60+(31,96*2)-60" -> 63.92
 */

export interface MathEvalResult {
  ok: boolean;
  value: number;
  normalized: string;
  isExpression: boolean;
  error?: string;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.trim().replace(/^=/, '').replace(/\s+/g, '');
  if (!s) return null;

  while (i < s.length) {
    const ch = s[i];
    if ((ch >= '0' && ch <= '9') || ch === '.' || ch === ',') {
      let numStr = '';
      let dotCount = 0;
      while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.' || s[i] === ',')) {
        if (s[i] === ',' || s[i] === '.') {
          dotCount++;
          if (dotCount > 1) return null;
          numStr += '.';
        } else {
          numStr += s[i];
        }
        i++;
      }
      const value = Number(numStr);
      if (Number.isNaN(value)) return null;
      tokens.push({ type: 'num', value });
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i++;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

export function evaluateMathExpression(raw: string): MathEvalResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, value: 0, normalized: '', isExpression: false, error: 'Valor vazio' };
  }

  // Strip currency symbol if pasted
  const cleaned = trimmed.replace(/€/g, '').trim();
  const tokens = tokenize(cleaned);
  if (!tokens || tokens.length === 0) {
    return { ok: false, value: 0, normalized: cleaned, isExpression: false, error: 'Expressão inválida' };
  }

  let pos = 0;

  function parseExpression(): number {
    let left = parseTerm();
    while (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        pos++;
        const right = parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (pos < tokens!.length) {
      const tok = tokens![pos];
      if (tok.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        pos++;
        const right = parseUnary();
        if (tok.value === '/') {
          if (right === 0) throw new Error('Divisão por zero');
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (pos < tokens!.length && tokens![pos].type === 'op') {
      const op = (tokens![pos] as { type: 'op'; value: string }).value;
      if (op === '+') {
        pos++;
        return parseUnary();
      }
      if (op === '-') {
        pos++;
        return -parseUnary();
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (pos >= tokens!.length) throw new Error('Expressão incompleta');
    const tok = tokens![pos];
    if (tok.type === 'num') {
      pos++;
      return tok.value;
    }
    if (tok.type === 'lparen') {
      pos++;
      const val = parseExpression();
      if (pos >= tokens!.length || tokens![pos].type !== 'rparen') {
        throw new Error('Parêntese por fechar');
      }
      pos++;
      return val;
    }
    throw new Error('Token inesperado');
  }

  try {
    const rawVal = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(rawVal)) {
      return { ok: false, value: 0, normalized: cleaned, isExpression: false, error: 'Expressão inválida' };
    }
    const rounded = Math.round(rawVal * 100) / 100;
    const isExpression = /[+\-*/()]/.test(cleaned.replace(/^[-+=]/, ''));
    return {
      ok: true,
      value: rounded,
      normalized: cleaned.replace(/^=/, ''),
      isExpression,
    };
  } catch (err) {
    return {
      ok: false,
      value: 0,
      normalized: cleaned,
      isExpression: false,
      error: err instanceof Error ? err.message : 'Expressão inválida',
    };
  }
}
