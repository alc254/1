/**
 * MVU (Model-Variable-Update) Script Engine
 *
 * Pure-function engine that executes MVU rules against a variable store.
 * No side effects — returns new variables and a change log.
 */

import type { MvuRule, MvuScript, MvuChange, MvuResult, MvuTrigger } from './types';

/** Deep clone via JSON (sufficient for serialisable variable data) */
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

/** Read a variable by dotted path, e.g. "灵力池占比" or "语言.听力" */
function getVar(vars: Record<string, any>, path: string): any {
  const parts = path.split('.');
  let cur: any = vars;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

/** Write a variable by dotted path. Returns a new top-level object. */
function setVar(vars: Record<string, any>, path: string, value: any): Record<string, any> {
  const next = clone(vars);
  const parts = path.split('.');
  let cur: any = next;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') {
      cur[parts[i]] = {};
    }
    cur[parts[i]] = clone(cur[parts[i]]);
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
  return next;
}

/** Evaluate a condition against variables + extra context */
function evalCondition(
  vars: Record<string, any>,
  condition: MvuRule['condition'],
  extra?: Record<string, any>,
): boolean {
  if (!condition || !condition.key) return true; // no condition = always true

  // Special keys prefixed with __ are looked up in extra context
  const source = condition.key.startsWith('__') ? (extra ?? {}) : vars;
  const actualKey = condition.key.startsWith('__') ? condition.key.slice(2) : condition.key;
  const actual = getVar(source, actualKey);
  const expected = condition.value;
  const op = condition.op ?? 'eq';

  switch (op) {
    case 'eq':
      return actual === expected;
    case 'ne':
      return actual !== expected;
    case 'gt':
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    case 'lt':
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    case 'gte':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case 'lte':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    case 'contains':
      return typeof actual === 'string' && typeof expected === 'string' && actual.includes(expected);
    default:
      return true;
  }
}

/** Execute a single rule's action and return { newVariables, change } */
function executeAction(
  vars: Record<string, any>,
  rule: MvuRule,
  scriptName: string,
): { variables: Record<string, any>; change: MvuChange } {
  const oldValue = getVar(vars, rule.target);
  let newValue: any;

  switch (rule.action) {
    case 'set':
      newValue = rule.payload;
      break;
    case 'inc': {
      const cur = typeof oldValue === 'number' ? oldValue : 0;
      const delta = typeof rule.payload === 'number' ? rule.payload : 1;
      newValue = cur + delta;
      break;
    }
    case 'dec': {
      const cur = typeof oldValue === 'number' ? oldValue : 0;
      const delta = typeof rule.payload === 'number' ? rule.payload : 1;
      newValue = cur - delta;
      break;
    }
    case 'merge': {
      const cur = oldValue != null && typeof oldValue === 'object' && !Array.isArray(oldValue) ? clone(oldValue) : {};
      const mergee = rule.payload != null && typeof rule.payload === 'object' ? rule.payload : {};
      newValue = deepMerge(cur, mergee);
      break;
    }
    case 'push': {
      const arr = Array.isArray(oldValue) ? [...oldValue] : [];
      arr.push(rule.payload);
      newValue = arr;
      break;
    }
    case 'toggle':
      newValue = !oldValue;
      break;
    default:
      newValue = oldValue;
  }

  const variables = setVar(vars, rule.target, newValue);

  return {
    variables,
    change: {
      ruleId: rule.id,
      scriptName,
      target: rule.target,
      oldValue,
      newValue,
      action: rule.action,
    },
  };
}

/** Shallow object merge (arrays replaced, objects merged recursively) */
function deepMerge(target: Record<string, any>, source: Record<string, any>): Record<string, any> {
  const out = clone(target);
  for (const key of Object.keys(source)) {
    const sv = source[key];
    if (sv != null && typeof sv === 'object' && !Array.isArray(sv)) {
      out[key] = deepMerge(out[key] ?? {}, sv);
    } else {
      out[key] = clone(sv);
    }
  }
  return out;
}

/**
 * Execute a single script's rules against the given variables.
 */
export function executeScript(
  script: MvuScript,
  variables: Record<string, any>,
  trigger: MvuTrigger,
  extra?: Record<string, any>,
): MvuResult {
  if (!script.enabled) return { variables, changes: [] };

  // Track per-rule execution counts for maxPerTurn
  const counts = new Map<string, number>();
  let current = variables;
  const changes: MvuChange[] = [];

  for (const rule of script.rules) {
    // Only execute rules whose trigger matches
    if (rule.when !== trigger) continue;

    // Check maxPerTurn
    if (rule.maxPerTurn != null) {
      const n = counts.get(rule.id) ?? 0;
      if (n >= rule.maxPerTurn) continue;
      counts.set(rule.id, n + 1);
    }

    // Check condition
    if (!evalCondition(current, rule.condition, extra)) continue;

    // Execute
    const result = executeAction(current, rule, script.name);
    current = result.variables;
    changes.push(result.change);
  }

  return { variables: current, changes };
}

/**
 * Execute all enabled scripts against the given variables.
 * Scripts execute in array order.
 */
export function executeScripts(
  scripts: MvuScript[],
  variables: Record<string, any>,
  trigger: MvuTrigger,
  extra?: Record<string, any>,
): MvuResult {
  let current = variables;
  const allChanges: MvuChange[] = [];

  for (const script of scripts) {
    const result = executeScript(script, current, trigger, extra);
    current = result.variables;
    allChanges.push(...result.changes);
  }

  return { variables: current, changes: allChanges };
}

// ========== Built-in Script Templates ==========

export const MVU_TEMPLATES: MvuScript[] = [
  {
    id: 'template-signal-passive',
    name: '信号暴露·被动积累',
    description: '每次 AI 回复后，信号暴露度自动 +0.3（丹田被动压缩以太的背景噪音）',
    rules: [
      {
        id: 'sig-passive',
        when: 'on_response',
        action: 'inc',
        target: '信号暴露度',
        payload: 0.3,
        comment: '被动以太压缩微扰',
      },
    ],
    enabled: true,
    scope: 'global',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'template-signal-active',
    name: '信号暴露·主动释放检测',
    description: '当用户输入包含灵力/法术关键词时，额外增加信号暴露度',
    rules: [
      {
        id: 'sig-active',
        when: 'on_send',
        action: 'inc',
        target: '信号暴露度',
        payload: 2,
        comment: '主动释放灵力产生强信号',
        condition: {
          key: '__userInput',
          op: 'contains',
          value: '灵力',
        },
      },
    ],
    enabled: true,
    scope: 'global',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'template-language',
    name: '语言学习·渐进掌握',
    description: '每次对话交流后，听力/口语/识字缓慢提升',
    rules: [
      {
        id: 'lang-listen',
        when: 'on_response',
        action: 'inc',
        target: '语言.听力',
        payload: 0.5,
        comment: '每次听本地人说话微增听力',
      },
      {
        id: 'lang-speak',
        when: 'on_send',
        action: 'inc',
        target: '语言.口语',
        payload: 0.3,
        comment: '每次尝试说话微增口语',
      },
      {
        id: 'lang-read',
        when: 'on_response',
        action: 'inc',
        target: '语言.识字',
        payload: 0.1,
        comment: '识字增长最慢',
      },
    ],
    enabled: false,
    scope: 'global',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];
