/**
 * Variable System Utilities
 *
 * 变量存储：GameState → 平铺到 ChatSession.variables（Record<string, any>）
 * StatusBar 从 variables 中读取并还原为 GameState 供展示
 */

import type { ChatSession, ParsedTags, GameState, EquipmentItem, RelationshipEntry, FactionEntry, LeadEntry, VisitedPlaceEntry, CultivationState, Currency } from './types';
import { DEFAULT_GAME_STATE } from './types';
import type { ParserEvent } from './stream-parser';
import { parseVarsBlock, applyVarsPatch } from './vars-merger';

export function extractVariables(text: string): { cleanedText: string; updates: Record<string, string | number> } {
  const updates: Record<string, string | number> = {};
  const regex = /<var\s+name="([^"]+)"\s+value="([^"]+)"\s*\/?>/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const [, name, rawValue] = match;
    const num = Number(rawValue);
    updates[name] = Number.isNaN(num) ? rawValue : num;
  }
  const cleanedText = text.replace(regex, '').replace(/\n{2,}/g, '\n').trim();
  return { cleanedText, updates };
}

export function mergeVariables(
  base: Record<string, string | number> = {},
  updates: Record<string, string | number> = {}
): Record<string, string | number> {
  return { ...base, ...updates };
}

export function formatVariablesForPrompt(variables: Record<string, string | number>): string {
  const entries = Object.entries(variables);
  if (entries.length === 0) return '';
  const lines = entries.map(([k, v]) => `${k}: ${v}`);
  return `[当前状态]\n${lines.join('\n')}`;
}

// ========== GameState ↔ Flat Variables ==========

/** 将 GameState 平铺为 ChatSession.variables 中存储的字典 */
export function gameStateToVariables(gs: GameState): Record<string, any> {
  return {
    // 基础
    '位置': gs.location,
    '时间': gs.timeOfDay,
    '天气': gs.weather,
    '温度': gs.temperature,
    '日期': gs.date,

    // 修炼
    '境界': gs.cultivation.realm,
    '灵力池占比': gs.cultivation.qiPoolPercent,
    '安全调用占比': gs.cultivation.qiSafePercent,
    '灵力纯度': gs.cultivation.qiPurity,
    '身体状态': gs.cultivation.bodyStatus,
    '体力': gs.cultivation.stamina,
    '精神': gs.cultivation.spirit,
    '经脉': gs.cultivation.meridians,
    '功法.已恢复': gs.cultivation.techniquesUnlocked,
    '功法.封印中': gs.cultivation.techniquesSealed,
    '以太浓度': gs.cultivation.etherConcentration,
    '信号暴露度': gs.cultivation.signalExposure,
    '语言.听力': gs.cultivation.languageMastery.listening,
    '语言.口语': gs.cultivation.languageMastery.speaking,
    '语言.识字': gs.cultivation.languageMastery.reading,

    // 装备
    '装备.当前': gs.equipment.current,
    '装备.已换': gs.equipment.removed,

    // 货币
    '钱袋': gs.currency,

    // 物品
    '灵石': gs.spiritStones,
    '丹药': gs.pills,
    '符箓': gs.talismans,
    '飞剑': gs.flyingSword,
    '手札': gs.handNotes,
    '其他物品': gs.miscItems,

    // 关系
    '认识的人': gs.relationships,
    '势力态度': gs.factionAwareness,
    '地区声望': gs.reputation,

    // 线索
    '已知线索': gs.leads,
    '到访地点': gs.visitedPlaces,
    '已解锁知识': gs.unlockedKnowledge,
  };
}

/** 从 ChatSession.variables 字典还原 GameState */
export function variablesToGameState(vars: Record<string, any>): GameState {
  const c = vars;
  return {
    location: c['位置'] ?? DEFAULT_GAME_STATE.location,
    timeOfDay: c['时间'] ?? DEFAULT_GAME_STATE.timeOfDay,
    weather: c['天气'] ?? DEFAULT_GAME_STATE.weather,
    temperature: typeof c['温度'] === 'number' ? c['温度'] : DEFAULT_GAME_STATE.temperature,
    date: c['日期'] ?? DEFAULT_GAME_STATE.date,

    cultivation: {
      realm: c['境界'] ?? DEFAULT_GAME_STATE.cultivation.realm,
      qiPoolPercent: typeof c['灵力池占比'] === 'number' ? c['灵力池占比'] : DEFAULT_GAME_STATE.cultivation.qiPoolPercent,
      qiSafePercent: typeof c['安全调用占比'] === 'number' ? c['安全调用占比'] : DEFAULT_GAME_STATE.cultivation.qiSafePercent,
      qiPurity: typeof c['灵力纯度'] === 'number' ? c['灵力纯度'] : DEFAULT_GAME_STATE.cultivation.qiPurity,
      bodyStatus: c['身体状态'] ?? DEFAULT_GAME_STATE.cultivation.bodyStatus,
      stamina: c['体力'] ?? DEFAULT_GAME_STATE.cultivation.stamina,
      spirit: c['精神'] ?? DEFAULT_GAME_STATE.cultivation.spirit,
      meridians: c['经脉'] ?? DEFAULT_GAME_STATE.cultivation.meridians,
      techniquesUnlocked: c['功法.已恢复'] ?? DEFAULT_GAME_STATE.cultivation.techniquesUnlocked,
      techniquesSealed: c['功法.封印中'] ?? DEFAULT_GAME_STATE.cultivation.techniquesSealed,
      etherConcentration: c['以太浓度'] ?? DEFAULT_GAME_STATE.cultivation.etherConcentration,
      signalExposure: typeof c['信号暴露度'] === 'number' ? c['信号暴露度'] : DEFAULT_GAME_STATE.cultivation.signalExposure,
      languageMastery: {
        listening: typeof c['语言.听力'] === 'number' ? c['语言.听力'] : DEFAULT_GAME_STATE.cultivation.languageMastery.listening,
        speaking: typeof c['语言.口语'] === 'number' ? c['语言.口语'] : DEFAULT_GAME_STATE.cultivation.languageMastery.speaking,
        reading: typeof c['语言.识字'] === 'number' ? c['语言.识字'] : DEFAULT_GAME_STATE.cultivation.languageMastery.reading,
      },
    },

    equipment: {
      current: Array.isArray(c['装备.当前']) ? c['装备.当前'] : DEFAULT_GAME_STATE.equipment.current,
      removed: Array.isArray(c['装备.已换']) ? c['装备.已换'] : DEFAULT_GAME_STATE.equipment.removed,
    },

    currency: (c['钱袋'] && typeof c['钱袋'] === 'object') ? c['钱袋'] as Currency : DEFAULT_GAME_STATE.currency,

    spiritStones: (c['灵石'] && typeof c['灵石'] === 'object') ? c['灵石'] : DEFAULT_GAME_STATE.spiritStones,
    pills: (c['丹药'] && typeof c['丹药'] === 'object') ? c['丹药'] : DEFAULT_GAME_STATE.pills,
    talismans: (c['符箓'] && typeof c['符箓'] === 'object') ? c['符箓'] : DEFAULT_GAME_STATE.talismans,
    flyingSword: (c['飞剑'] && typeof c['飞剑'] === 'object') ? c['飞剑'] : DEFAULT_GAME_STATE.flyingSword,
    handNotes: (c['手札'] && typeof c['手札'] === 'object') ? c['手札'] : DEFAULT_GAME_STATE.handNotes,
    miscItems: Array.isArray(c['其他物品']) ? c['其他物品'] : DEFAULT_GAME_STATE.miscItems,

    relationships: (c['认识的人'] && typeof c['认识的人'] === 'object' && !Array.isArray(c['认识的人'])) ? c['认识的人'] as Record<string, RelationshipEntry> : {},
    factionAwareness: (c['势力态度'] && typeof c['势力态度'] === 'object' && !Array.isArray(c['势力态度'])) ? c['势力态度'] as Record<string, FactionEntry> : {},
    reputation: (c['地区声望'] && typeof c['地区声望'] === 'object' && !Array.isArray(c['地区声望'])) ? c['地区声望'] as Record<string, string> : {},

    leads: Array.isArray(c['已知线索']) ? c['已知线索'] as LeadEntry[] : [],
    visitedPlaces: Array.isArray(c['到访地点']) ? c['到访地点'] as VisitedPlaceEntry[] : [],
    unlockedKnowledge: Array.isArray(c['已解锁知识']) ? c['已解锁知识'] as string[] : [],
  };
}

/** 初始化新聊天的游戏变量 */
export function initGameVariables(): Record<string, any> {
  return gameStateToVariables(DEFAULT_GAME_STATE);
}

/** 保留旧的 DEFAULT_RPG_VARIABLES 以供兼容，内部使用新系统 */
export const DEFAULT_RPG_VARIABLES: Record<string, any> = initGameVariables();

export const USER_ROLE = 'user' as const;

/** Truncate chat at message index and restore variables from the last remaining message (or provided snapshot). */
export function truncateChatAt(
  chat: ChatSession,
  index: number,
  variables?: Record<string, string | number>
): ChatSession {
  const truncated = chat.messages.slice(0, index);
  const restoredVars = variables ?? truncated[truncated.length - 1]?.variables ?? {};
  return { ...chat, messages: truncated, variables: restoredVars, updatedAt: Date.now() };
}

/** Create a branched chat session from a message index (inclusive). */
export function branchChat(
  source: ChatSession,
  index: number,
  options: {
    name: string;
    presetId: string | null;
    lorebookIds: string[];
    variables?: Record<string, string | number>;
  }
): ChatSession {
  return {
    id: crypto.randomUUID(),
    name: options.name,
    messages: source.messages.slice(0, index + 1).map(m => ({ ...m })),
    characterName: source.characterName,
    userName: source.userName,
    presetId: options.presetId,
    lorebookIds: [...options.lorebookIds],
    variables: options.variables ?? source.messages[index].variables ?? {},
    swipes: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ========== v3: stream parser event aggregation ==========

export function aggregateEvents(events: ParserEvent[]): ParsedTags {
  const parsed: ParsedTags = {
    thinking: '',
    maintext: '',
    options: [],
    sum: '',
    varsRaw: '',
    varsCommands: { merge: {} },
    unknown: {},
  };
  for (const ev of events) {
    if (ev.type === 'tag-close') {
      if (ev.tag === 'thinking' || ev.tag === 'think') parsed.thinking = ev.full;
      else if (ev.tag === 'maintext') parsed.maintext = ev.full;
      else if (ev.tag === 'sum') parsed.sum = ev.full;
      else if (ev.tag === 'vars') {
        parsed.varsRaw = ev.full;
        parsed.varsCommands = parseVarsBlock(ev.full);
      } else if (ev.tag === 'option') {
        // option-line events accumulate options below
      } else {
        parsed.unknown[ev.tag] = ev.full;
      }
    } else if (ev.type === 'option-line') {
      parsed.options.push(ev.line);
    }
  }
  return parsed;
}

export function applyParsedToChat(
  current: Record<string, any>,
  parsed: ParsedTags,
): { nextVariables: Record<string, any>; snapshot: Record<string, any> } {
  const next = applyVarsPatch(current, parsed.varsCommands);
  const snapshot = JSON.parse(JSON.stringify(next));
  return { nextVariables: next, snapshot };
}
