import { describe, expect, it } from 'vitest';
import { evaluateMathExpression } from './mathExpr';

describe('evaluateMathExpression', () => {
  it('parses Portuguese comma decimals and simple numbers', () => {
    expect(evaluateMathExpression('123,45')).toMatchObject({ ok: true, value: 123.45, isExpression: false });
    expect(evaluateMathExpression('-12,41')).toMatchObject({ ok: true, value: -12.41, isExpression: false });
    expect(evaluateMathExpression('840')).toMatchObject({ ok: true, value: 840, isExpression: false });
  });

  it('evaluates running sums and refunds with leading =', () => {
    expect(evaluateMathExpression('=30+10+30,05+10')).toMatchObject({ ok: true, value: 80.05, isExpression: true });
    expect(evaluateMathExpression('=182,4+22,95-0,35+10,44')).toMatchObject({ ok: true, value: 215.44, isExpression: true });
    expect(evaluateMathExpression('20*9,6')).toMatchObject({ ok: true, value: 192, isExpression: true });
    expect(evaluateMathExpression('60+(31,96*2)-60')).toMatchObject({ ok: true, value: 63.92, isExpression: true });
  });

  it('rejects invalid expressions and division by zero', () => {
    expect(evaluateMathExpression('').ok).toBe(false);
    expect(evaluateMathExpression('10/0').ok).toBe(false);
    expect(evaluateMathExpression('abc+10').ok).toBe(false);
  });
});
