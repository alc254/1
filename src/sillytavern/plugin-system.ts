/**
 * Plugin System — lightweight hook-based extension manager
 *
 * Plugins are JSON configs. Built-in hook handlers are compiled into the app.
 * The PluginManager loads configs from IndexedDB and invokes matching handlers.
 */

import type { PluginConfig, PluginHook, HookContext, MvuChange } from './types';
import { getPluginConfigs } from './database';

// ---- Handler signatures ----

/** A plugin hook handler receives context and returns (possibly modified) context or void */
export type HookHandler = (ctx: HookContext, cfg?: Record<string, any>) => HookContext | void | null;

// ---- Built-in handler registry ----

const builtinHandlers: Partial<Record<PluginHook, { [key: string]: HookHandler | undefined }>> = {};

/** Register a built-in hook handler for a plugin */
export function registerHandler(pluginId: string, hook: PluginHook, handler: HookHandler): void {
  if (!builtinHandlers[hook]) builtinHandlers[hook] = {};
  (builtinHandlers[hook] as Record<string, HookHandler>)[pluginId] = handler;
}

// ---- Plugin Manager ----

export interface PluginManager {
  configs: PluginConfig[];
  loaded: boolean;

  /** Reload configs from DB */
  reload(): Promise<void>;

  /** Execute all enabled handlers for a hook. Returns mutated context. */
  runHook(hook: PluginHook, ctx: HookContext): Promise<HookContext>;

  /** Get enabled configs for a hook */
  getEnabledForHook(hook: PluginHook): Array<{ config: PluginConfig; handler: HookHandler }>;
}

export async function createPluginManager(): Promise<PluginManager> {
  let configs: PluginConfig[] = [];

  const reload = async () => {
    configs = await getPluginConfigs();
  };

  await reload();

  const getEnabledForHook = (hook: PluginHook) => {
    const handlers = builtinHandlers[hook] ?? {};
    const result: Array<{ config: PluginConfig; handler: HookHandler }> = [];
    for (const config of configs) {
      if (!config.enabled) continue;
      const hc = config.hooks[hook];
      if (!hc || !hc.enabled) continue;
      const handler = handlers[config.id];
      if (handler) {
        result.push({ config, handler });
      }
    }
    return result;
  };

  const runHook = async (hook: PluginHook, ctx: HookContext): Promise<HookContext> => {
    let current = { ...ctx };
    for (const { config, handler } of getEnabledForHook(hook)) {
      try {
        const result = handler(current, config.hooks[hook]?.config);
        if (result && typeof result === 'object') {
          current = result as HookContext;
        }
      } catch (err) {
        console.warn(`[PluginManager] ${config.id} hook ${hook} error:`, err);
      }
    }
    return current;
  };

  return { configs, loaded: true, reload, runHook, getEnabledForHook };
}

// ========== Helper: create context ==========

export function makeHookContext(overrides: Partial<HookContext> = {}): HookContext {
  return {
    chatId: null,
    variables: {},
    ...overrides,
  };
}

// ========== Built-in Plugin Defaults ==========

export const BUILTIN_PLUGINS: PluginConfig[] = [
  {
    id: 'signal-tracker',
    name: '📡 信号追踪',
    description: '追踪主角的信号暴露度：被动积累（每次回复 +0.3）+ 主动检测（使用灵力时额外 +2）',
    version: '1.0.0',
    enabled: false,
    hooks: {
      postApply: { enabled: true },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'auto-continue',
    name: '▶ 自动继续',
    description: 'AI 回复后如果未提供选项，自动发送 [继续] 让叙事推进（最多连续 3 次）',
    version: '1.0.0',
    enabled: false,
    hooks: {
      postPersist: { enabled: true, config: { maxContinues: 3 } },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'spirit-recovery',
    name: '💧 灵力恢复',
    description: '非战斗状态下每次回复缓慢恢复灵力 (+1%，上限不超过安全调用占比的2倍)',
    version: '1.0.0',
    enabled: false,
    hooks: {
      postApply: { enabled: true },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'language-progress',
    name: '📚 语言学习',
    description: '每次对话后听力+0.5%、口语+0.3%、识字+0.1%',
    version: '1.0.0',
    enabled: false,
    hooks: {
      postApply: { enabled: true },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'weather-cycle',
    name: '🌤 天气循环',
    description: '按时间推移自动轮换天气（清晨/正午/黄昏/深夜不同天气概率）',
    version: '1.0.0',
    enabled: false,
    hooks: {
      postApply: { enabled: true },
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];
