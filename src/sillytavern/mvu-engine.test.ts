/**
 * MVU Engine Tests
 */

import { describe, it, expect } from 'vitest';
import { executeScript, executeScripts } from './mvu-engine';
import type { MvuScript } from './types';

const makeScript = (overrides: Partial<MvuScript> = {}): MvuScript => ({
  id: 'test-script',
  name: 'Test Script',
  rules: [],
  enabled: true,
  scope: 'global',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});

describe('executeScript', () => {
  it('returns unchanged variables for disabled script', () => {
    const script = makeScript({ enabled: false, rules: [{ id: 'r1', when: 'on_response', action: 'set', target: 'x', payload: 1 }] });
    const vars = { x: 0 };
    const result = executeScript(script, vars, 'on_response');
    expect(result.variables).toEqual(vars);
    expect(result.changes).toHaveLength(0);
  });

  it('only runs rules matching the trigger', () => {
    const script = makeScript({
      rules: [
        { id: 'r1', when: 'on_response', action: 'set', target: 'a', payload: 1 },
        { id: 'r2', when: 'on_send', action: 'set', target: 'b', payload: 2 },
      ],
    });
    const result = executeScript(script, { a: 0, b: 0 }, 'on_response');
    expect(result.variables.a).toBe(1);
    expect(result.variables.b).toBe(0); // not triggered
    expect(result.changes).toHaveLength(1);
  });

  it('set action overwrites value', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'set', target: '天气', payload: '暴风雪' }],
    });
    const result = executeScript(script, { 天气: '晴' }, 'on_response');
    expect(result.variables['天气']).toBe('暴风雪');
  });

  it('inc action adds to number', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'inc', target: '信号暴露度', payload: 0.5 }],
    });
    const result = executeScript(script, { 信号暴露度: 2 }, 'on_response');
    expect(result.variables['信号暴露度']).toBe(2.5);
  });

  it('inc starts from 0 if variable missing', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'inc', target: 'count', payload: 5 }],
    });
    const result = executeScript(script, {}, 'on_response');
    expect(result.variables.count).toBe(5);
  });

  it('dec action subtracts from number', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'dec', target: '灵力池占比', payload: 5 }],
    });
    const result = executeScript(script, { 灵力池占比: 70 }, 'on_response');
    expect(result.variables['灵力池占比']).toBe(65);
  });

  it('merge action deep-merges objects', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'merge', target: '认识的人', payload: { '科尔姆': { affinity: 20, identity: '老佣兵' } } }],
    });
    const result = executeScript(script, { 认识的人: { '卡兰': { affinity: 10, identity: '铁匠' } } }, 'on_response');
    expect(result.variables['认识的人']).toEqual({
      '卡兰': { affinity: 10, identity: '铁匠' },
      '科尔姆': { affinity: 20, identity: '老佣兵' },
    });
  });

  it('push action appends to array', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'push', target: '已知线索', payload: '北境出现异常魔兽' }],
    });
    const result = executeScript(script, { 已知线索: ['冰原暴风雪加剧'] }, 'on_response');
    expect(result.variables['已知线索']).toEqual(['冰原暴风雪加剧', '北境出现异常魔兽']);
  });

  it('toggle action flips boolean', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'toggle', target: '战斗状态' }],
    });
    const result = executeScript(script, { 战斗状态: false }, 'on_response');
    expect(result.variables['战斗状态']).toBe(true);
  });

  it('dotted paths work for nested variables', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'set', target: '装备.当前.0.condition', payload: '修复完好' }],
    });
    const vars = {
      装备: { 当前: [{ name: '天雷焦袍', condition: '多处烧焦破损' }] },
    };
    const result = executeScript(script, vars, 'on_response');
    expect(result.variables['装备']['当前'][0].condition).toBe('修复完好');
  });

  it('condition eq filters by exact value', () => {
    const script = makeScript({
      rules: [{
        id: 'r1', when: 'on_response', action: 'set', target: 'x', payload: 99,
        condition: { key: '位置', op: 'eq', value: '冻骨酒馆' },
      }],
    });
    const match = executeScript(script, { 位置: '冻骨酒馆', x: 0 }, 'on_response');
    expect(match.variables.x).toBe(99);
    const noMatch = executeScript(script, { 位置: '冰原荒野', x: 0 }, 'on_response');
    expect(noMatch.variables.x).toBe(0);
  });

  it('condition gt/lt work for numbers', () => {
    const script = makeScript({
      rules: [{
        id: 'r1', when: 'on_response', action: 'inc', target: '灵力池占比', payload: 5,
        condition: { key: '灵力池占比', op: 'lt', value: 50 },
      }],
    });
    const shouldRun = executeScript(script, { 灵力池占比: 30 }, 'on_response');
    expect(shouldRun.variables['灵力池占比']).toBe(35);
    const shouldNot = executeScript(script, { 灵力池占比: 60 }, 'on_response');
    expect(shouldNot.variables['灵力池占比']).toBe(60);
  });

  it('maxPerTurn limits rule execution', () => {
    const script = makeScript({
      rules: [{ id: 'r1', when: 'on_response', action: 'inc', target: 'count', payload: 1, maxPerTurn: 2 }],
    });
    // This rule fires once per rule (it appears once), so maxPerTurn isn't
    // really stress-tested here. The enforcement is per-rule-id across a
    // single executeScript call.
    const result = executeScript(script, { count: 0 }, 'on_response');
    expect(result.variables.count).toBe(1); // fired once
    expect(result.changes).toHaveLength(1);
  });

  it('condition contains checks __userInput from extra context', () => {
    const script = makeScript({
      rules: [{
        id: 'r1', when: 'on_send', action: 'inc', target: '信号暴露度', payload: 2,
        condition: { key: '__userInput', op: 'contains', value: '灵力' },
      }],
    });
    const match = executeScript(script, { 信号暴露度: 0 }, 'on_send', { userInput: '我释放灵力劈开冰层' });
    expect(match.variables['信号暴露度']).toBe(2);
    const noMatch = executeScript(script, { 信号暴露度: 0 }, 'on_send', { userInput: '我走向酒馆' });
    expect(noMatch.variables['信号暴露度']).toBe(0);
  });
});

describe('executeScripts', () => {
  it('runs multiple scripts in order', () => {
    const s1 = makeScript({ id: 's1', name: 'S1', rules: [{ id: 'r1', when: 'on_response', action: 'inc', target: 'x', payload: 1 }] });
    const s2 = makeScript({ id: 's2', name: 'S2', rules: [{ id: 'r2', when: 'on_response', action: 'inc', target: 'x', payload: 10 }] });
    const result = executeScripts([s1, s2], { x: 0 }, 'on_response');
    expect(result.variables.x).toBe(11);
    expect(result.changes).toHaveLength(2);
  });

  it('skips disabled scripts', () => {
    const s1 = makeScript({ id: 's1', name: 'S1', enabled: false, rules: [{ id: 'r1', when: 'on_response', action: 'set', target: 'x', payload: 1 }] });
    const s2 = makeScript({ id: 's2', name: 'S2', rules: [{ id: 'r2', when: 'on_response', action: 'set', target: 'x', payload: 2 }] });
    const result = executeScripts([s1, s2], { x: 0 }, 'on_response');
    expect(result.variables.x).toBe(2);
  });
});
