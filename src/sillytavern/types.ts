/**
 * SillyTavern Web - Core Types
 */

// ========== World Book (Lorebook) Types ==========

export interface LorebookEntry {
  id: string;
  keys: string[];
  secondaryKeys: string[];
  content: string;
  comment?: string;
  order: number;
  /** SillyTavern position: 0=before_char, 1=after_char, 2=before_example(AN top), 3=after_example(AN bottom), 4=at_depth, 5=example_msg_top, 6=example_msg_bottom, 7=outlet */
  position: 'before_char' | 'after_char' | 'before_example' | 'after_example' | 'at_depth' | 'example_msg_top' | 'example_msg_bottom' | 'outlet';
  depth?: number;
  role?: number;
  selective: boolean;
  /** 0=and_any(not_any?), 1=or(not_all?), actual SillyTavern has 4 logics but we normalize to and/or where possible */
  selectiveLogic: 'and_any' | 'not_all' | 'not_any' | 'and_all';
  constant: boolean;
  probability: number;
  useProbability?: boolean;
  addMemo: boolean;
  sticky?: number;
  cooldown?: number;
  delay?: number;
  weight?: number;
  scanDepth?: number;
  caseSensitive?: boolean;
  matchWholeWords?: boolean;
  excludeRecursion?: boolean;
  preventRecursion?: boolean;
  useGroupScoring?: boolean;
  matchPersonaDescription?: boolean;
  matchCharacterDescription?: boolean;
  matchCharacterPersonality?: boolean;
  matchCharacterDepthPrompt?: boolean;
  matchScenario?: boolean;
  matchCreatorNotes?: boolean;
  group?: string;
  decorators?: string[];
  characterFilter?: {
    isExclude?: boolean;
    names?: string[];
    tags?: number[];
  };
}

export interface Lorebook {
  id: string;
  name: string;
  description?: string;
  entries: LorebookEntry[];
  recursiveScanning: boolean;
  caseSensitive: boolean;
  matchWholeWords: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SillyTavernLorebookExport {
  name: string;
  description?: string;
  entries: Record<string, {
    uid: number;
    key: string[];
    keysecondary: string[];
    comment: string;
    content: string;
    constant: boolean;
    selective: boolean;
    selectiveLogic: 0 | 1 | 2 | 3;
    addMemo: boolean;
    order: number;
    position: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
    role: number;
    disable: boolean;
    probability: number;
    depth: number;
    group: string;
    useProbability: boolean;
    excluded: boolean;
    sticky: number;
    cooldown: number;
    delay: number;
    weight: number;
    scanDepth: number;
    caseSensitive: boolean;
    matchWholeWords: boolean;
    excludeRecursion: boolean;
    preventRecursion: boolean;
    useGroupScoring: boolean;
    matchPersonaDescription: boolean;
    matchCharacterDescription: boolean;
    matchCharacterPersonality: boolean;
    matchCharacterDepthPrompt: boolean;
    matchScenario: boolean;
    matchCreatorNotes: boolean;
    decorators: string[];
    characterFilter: {
      isExclude?: boolean;
      names?: string[];
      tags?: number[];
    };
  }>;
  settings?: {
    recursive_scanning?: boolean;
    case_sensitive?: boolean;
    match_whole_words?: boolean;
  };
}

export interface MatchedEntry {
  entry: LorebookEntry;
  score: number;
  matchedKeywords: string[];
}

// ========== Preset Types ==========

/** SillyTavern-compatible chat completion preset.
 *  `settings` stores the raw SillyTavern preset JSON (temp_openai, prompt_order, prompts, etc.)
 */
export interface ChatPreset {
  id: string;
  name: string;
  description?: string;
  /** Raw SillyTavern preset fields. For OpenAI presets this includes temp_openai, prompt_order, prompts, etc. */
  settings: Record<string, any>;
  createdAt: number;
  updatedAt: number;
}

// ========== Character Card Types ==========

export interface CharacterCard {
  id: string;
  name: string;
  description: string;
  personality: string;
  scenario: string;
  firstMessage: string;
  alternativeGreetings: string[];
  creatorNotes: string;
  tags: string[];
  avatar?: string; // data URL
  specVersion: 'v2' | 'v3';
  createdAt: number;
  updatedAt: number;
}

// ========== Persona Types ==========

export interface Persona {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  createdAt: number;
  updatedAt: number;
}

// ========== Author's Note Types ==========

export interface AuthorNote {
  content: string;
  depth: number;
  position: 'before_char' | 'after_char';
  enabled: boolean;
}

// ========== Settings Types ==========

export interface ApiSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeout: number;
  secondary?: {
    enabled: boolean;
    baseUrl: string;
    apiKey: string;
    model: string;
    temperature?: number;
    maxTokens?: number;
  };
}

export interface AppSettings {
  key?: string;
  api: ApiSettings;
  /** 'single' = primary API handles all tasks. 'dual' = primary handles story, secondary handles variables. */
  apiMode: 'single' | 'dual';
  activePresetId: string | null;
  activeLorebookIds: string[];
  activeCharacterId: string | null;
  activePersonaId: string | null;
  authorNote: AuthorNote;
  userName: string;
  characterName: string;
  theme: 'dark' | 'light';
  language: 'zh' | 'en';
  autoSave: boolean;
  autoSaveInterval: number;
  uiMode: 'game' | 'chat';
  customTags: string[];
  formatPromptTemplate: string;
  thinkingDisplay: 'fold' | 'hide' | 'inline';
}

export const DEFAULT_FORMAT_PROMPT = `你必须严格按照以下 XML 标签格式输出回复：

<thinking>……</thinking>     ← 可选：你的思考/推理过程，不会被显示给玩家
<maintext>……</maintext>     ← 必填：本回合的剧情正文，可多段，保留换行
<option>选项A
选项B
选项C</option>              ← 必填：至少2个选项，每行一个。选项应为玩家可执行的动作。
<sum>……</sum>               ← 必填：本回合一句话总结
<vars>{ "灵力池占比": -2, "信号暴露度": 1 }</vars>   ← 选填：需要更新的变量，JSON深合并

【输出规则】
1. maintext 只写感官信息、NPC反应、环境变化——不要替玩家做决定、不要写玩家的情绪、不要写玩家的对话。
2. option 给玩家提供可执行的动作选项，引导而非限制。
3. vars 仅在变量确实发生变化时才输出，数值变化应合理。`;

export const DEFAULT_TAGS = ['maintext', 'option', 'sum', 'vars', 'thinking', 'think'] as const;
export const DEFAULT_OPAQUE_TAGS = ['thinking', 'think'] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  api: {
    baseUrl: 'https://api.deepseek.com',
    apiKey: '',
    model: 'deepseek-chat',
    timeout: 60000,
    secondary: {
      enabled: false,
      baseUrl: '',
      apiKey: '',
      model: '',
      temperature: 0.7,
      maxTokens: 8000,
    },
  },
  apiMode: 'single',
  activePresetId: null,
  activeLorebookIds: [],
  activeCharacterId: null,
  activePersonaId: null,
  authorNote: { content: '', depth: 4, position: 'after_char', enabled: false },
  userName: '用户',
  characterName: 'AI',
  theme: 'dark',
  language: 'zh',
  autoSave: true,
  autoSaveInterval: 30,
  uiMode: 'game',
  customTags: ['maintext', 'option', 'sum', 'vars', 'thinking', 'think'],
  formatPromptTemplate: DEFAULT_FORMAT_PROMPT,
  thinkingDisplay: 'fold',
};

// ========== Chat Types ==========

export interface ChatMessage {
  id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  timestamp: number;
  variables?: Record<string, string | number>;
  metadata?: {
    tokenCount?: number;
    lorebookEntries?: string[];
    processingTime?: number;
    mvuChanges?: { ruleId: string; scriptName: string; target: string; oldValue: any; newValue: any; action: string }[];
  };
  parsed?: ParsedTags;
  variablesAfter?: Record<string, any>;
  apiUsed?: ApiTarget;
}

export interface ChatSession {
  id: string;
  name: string;
  messages: ChatMessage[];
  characterName: string;
  userName: string;
  presetId: string | null;
  lorebookIds: string[];
  variables: Record<string, any>;
  /** Key: message index (floor). Value: alternative messages for swipe. */
  swipes: Record<number, ChatMessage[]>;
  createdAt: number;
  updatedAt: number;
}

// ========== Constants ==========

/** Common SillyTavern prompt_order identifiers used in OpenAI presets. */
export const DEFAULT_PROMPT_ORDER = [
  { identifier: 'main', name: 'Main Prompt', role: 'system' as const },
  { identifier: 'worldInfoBefore', name: 'World Info (Before)', role: 'system' as const },
  { identifier: 'charDescription', name: 'Character Description', role: 'system' as const },
  { identifier: 'charPersonality', name: 'Character Personality', role: 'system' as const },
  { identifier: 'scenario', name: 'Scenario', role: 'system' as const },
  { identifier: 'personaDescription', name: 'Persona Description', role: 'system' as const },
  { identifier: 'dialogueExamples', name: 'Dialogue Examples', role: 'system' as const },
  { identifier: 'chatHistory', name: 'Chat History', role: 'system' as const },
  { identifier: 'worldInfoAfter', name: 'World Info (After)', role: 'system' as const },
  { identifier: 'groupNudge', name: 'Group Nudge', role: 'system' as const },
];

export function createDefaultPreset(): Omit<ChatPreset, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name: '默认预设',
    description: 'SillyTavern 兼容的默认 OpenAI 预设',
    settings: {
      temp_openai: 0.8,
      freq_pen_openai: 0,
      pres_pen_openai: 0,
      top_p_openai: 0.9,
      top_k_openai: 0,
      top_a_openai: 0,
      min_p_openai: 0,
      repetition_penalty_openai: 1,
      openai_max_context: 4096,
      openai_max_tokens: 2048,
      stream_openai: false,
      max_context_unlocked: false,
      chat_completion_source: 'openai',
      openai_model: 'deepseek-v4-pro',
      main: 'Write {{char}}\'s next reply in a fictional chat between {{char}} and {{user}}.',
      nsfw: '',
      jailbreak: '',
      enhanceDefinitions: '',
      impersonation_prompt: '',
      new_chat_prompt: '',
      new_group_chat_prompt: '',
      new_example_chat_prompt: '',
      continue_nudge_prompt: '',
      wi_format: '',
      group_nudge_prompt: '',
      scenario_format: '',
      personality_format: '',
      prompts: [],
      prompt_order: DEFAULT_PROMPT_ORDER.map((p, i) => ({ ...p, enabled: true })),
    },
  };
}

// ========== v3 Game Mode Types ==========

export interface ParsedTags {
  thinking: string;
  maintext: string;
  options: string[];
  sum: string;
  varsRaw: string;
  varsCommands: VarsPatch;
  unknown: Record<string, string>;
}

export interface VarsPatch {
  /** Object that will be deep-merged into chat.variables */
  merge: Record<string, any>;
}

export type Task = 'story' | 'summary' | 'vars';
export type ApiTarget = 'primary' | 'secondary';

// ========== MVU Script Engine Types ==========

/** MVU 触发时机 */
export type MvuTrigger = 'on_response' | 'on_send' | 'variable_changed' | 'message_contains' | 'interval';

/** MVU 条件运算符 */
export type MvuOp = 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains';

/** MVU 动作类型 */
export type MvuAction = 'set' | 'inc' | 'dec' | 'merge' | 'push' | 'toggle';

/** 单条 MVU 规则 */
export interface MvuRule {
  id: string;
  when: MvuTrigger;
  condition?: {
    key?: string;
    op?: MvuOp;
    value?: any;
  };
  action: MvuAction;
  target: string;
  payload?: any;
  maxPerTurn?: number;
  comment?: string;
}

/** MVU 脚本 */
export interface MvuScript {
  id: string;
  name: string;
  description?: string;
  rules: MvuRule[];
  enabled: boolean;
  scope: 'chat' | 'global';
  chatId?: string;
  createdAt: number;
  updatedAt: number;
}

/** MVU 执行产生的变化记录 */
export interface MvuChange {
  ruleId: string;
  scriptName: string;
  target: string;
  oldValue: any;
  newValue: any;
  action: string;
}

/** MVU 执行结果 */
export interface MvuResult {
  variables: Record<string, any>;
  changes: MvuChange[];
}

// ========== Plugin System Types ==========

/** 插件支持的钩子 */
export type PluginHook =
  | 'preSend'
  | 'prePrompt'
  | 'onStream'
  | 'postApply'
  | 'prePersist'
  | 'postPersist'
  | 'onVariableChange';

/** 单个 Hook 的配置 */
export interface PluginHookConfig {
  enabled: boolean;
  config?: Record<string, any>;
}

/** 插件配置 */
export interface PluginConfig {
  id: string;
  name: string;
  description?: string;
  version: string;
  enabled: boolean;
  hooks: Partial<Record<PluginHook, PluginHookConfig>>;
  config?: Record<string, any>;
  createdAt: number;
  updatedAt: number;
}

/** Hook 上下文 */
export interface HookContext {
  chatId: string | null;
  variables: Record<string, any>;
  userInput?: string;
  messages?: { role: string; content: string }[];
  parsed?: ParsedTags;
  streamDelta?: string;
  mvuChanges?: MvuChange[];
}

// ========== RPG Game State Types ==========

/** 好感度：-2敌视 -1冷淡 0中立 +1友善 +2信任 +3深厚羁绊 */
export type AffinityLevel = -2 | -1 | 0 | 1 | 2 | 3;

/** 势力知晓阶段 */
export type FactionStage = '未知' | '已标记' | '评估中' | '已决策' | '已行动';

/** 线索状态 */
export type LeadStatus = '未处理' | '进行中' | '已过期' | '已解决';

/** 自由装备条目：无固定槽位，slot 仅供排序参考 */
export interface EquipmentItem {
  name: string;
  /** 穿在哪个部位（头/身/手/脚/饰品/…），仅供参考，不作为槽位限制 */
  slot?: string;
  description: string;
  /** 状态描述（如"多处破损""剑身三道裂纹"） */
  condition?: string;
  /** 来源（如"穿越时穿着""从铁匠处获得"） */
  origin?: string;
  /** 是否为值得在状态栏显示的装备（普通内衣等为false） */
  notable: boolean;
}

/** 人物关系条目 */
export interface RelationshipEntry {
  /** 人物身份简述 */
  identity: string;
  /** 好感度 */
  affinity: AffinityLevel;
  /** 好感度变化原因 */
  affinityReason: string;
  /** 主角对该人物的了解 */
  myKnowledge: string;
  /** 该人物对主角的了解 */
  theirKnowledge: string;
  /** 可触发事件（条件→事件描述） */
  triggers?: Record<string, string>;
  /** 上次互动 */
  lastInteraction: { place: string; time: string };
}

/** 势力态度条目 */
export interface FactionEntry {
  stage: FactionStage;
  attitude: string;
  /** 态度变化条件 */
  changeConditions?: string;
  whatTheyKnow: string;
  lastIntel: string;
}

/** 已知线索条目 */
export interface LeadEntry {
  id: string;
  title: string;
  /** 表情符号，用于视觉区分 */
  icon?: string;
  source: string;
  acquiredDate: string;
  /** 获知时的原文/场景描述 */
  sourceQuote?: string;
  content: string;
  /** 主角不介入时的默认发展 */
  defaultDevelopment: string;
  status: LeadStatus;
}

/** 到访地点条目 */
export interface VisitedPlaceEntry {
  name: string;
  firstVisitDate: string;
  /** 在此地点互动过的 NPC */
  npcsMet: string[];
  /** 在此地点获得的关键信息 */
  keyInfo: string[];
}

/** 货币 */
export interface Currency {
  gold: number;
  silver: number;
  copper: number;
}

/** 修炼数据 */
export interface CultivationState {
  realm: string;
  /** 灵力池占比 0-100（丹田内视主观感知） */
  qiPoolPercent: number;
  /** 安全调用占比 0-100 */
  qiSafePercent: number;
  /** 灵力纯度 0-100 */
  qiPurity: number;
  /** 身体感受文字描述 */
  bodyStatus: string;
  /** 体力感受 */
  stamina: string;
  /** 精神感受 */
  spirit: string;
  /** 经脉状态：经脉名→描述 */
  meridians: Record<string, string>;
  /** 已恢复的功法列表 */
  techniquesUnlocked: Record<string, { proficiency: number; detail?: string }>;
  /** 封印中的功法：功法名→解锁条件 */
  techniquesSealed: Record<string, string>;
  /** 当前位置以太浓度描述 */
  etherConcentration: string;
  /** 信号暴露度 0-10 */
  signalExposure: number;
  /** 语言掌握度 */
  languageMastery: { listening: number; speaking: number; reading: number };
}

/** 游戏状态总类型 */
export interface GameState {
  // 基础
  location: string;
  timeOfDay: string;
  weather: string;
  temperature: number;
  date: string;

  // 修炼
  cultivation: CultivationState;

  // 装备（自由形式）
  equipment: {
    current: EquipmentItem[];
    removed: EquipmentItem[];
  };

  // 货币
  currency: Currency;

  // 灵石
  spiritStones: { low: number; mid: number };

  // 丹药
  pills: {
    bigu: number;
    xugu: { count: number; efficacy: string };
  };

  // 符箓
  talismans: Record<string, boolean>;

  // 飞剑
  flyingSword: { name: string; cracks: number; spiritAwakening: number; description: string };

  // 手札
  handNotes: { pagesRead: number; totalPages: number; content: string };

  // 其他物品
  miscItems: string[];

  // 关系
  relationships: Record<string, RelationshipEntry>;
  factionAwareness: Record<string, FactionEntry>;
  reputation: Record<string, string>;

  // 线索
  leads: LeadEntry[];
  visitedPlaces: VisitedPlaceEntry[];
  unlockedKnowledge: string[];
}

/** 初始游戏状态 —— 主角刚穿越到艾尔德兰 */
export const DEFAULT_GAME_STATE: GameState = {
  location: '极北冰原荒野',
  timeOfDay: '?',
  weather: '暴风雪',
  temperature: -38,
  date: '??月??日',

  cultivation: {
    realm: '练气期',
    qiPoolPercent: 70,
    qiSafePercent: 8,
    qiPurity: 55,
    bodyStatus: '左肋呼吸时轻微牵扯痛，右臂力量如常',
    stamina: '正常',
    spirit: '清醒',
    meridians: {
      '任脉': '运转时有灼烧感，可勉强通行',
      '督脉': '完全堵塞，灵气无法通过',
      '冲脉': '细微裂缝，少量灵气可渗透',
      '带脉': '通畅度约三成',
      '阴维脉': '堵塞',
      '阳维脉': '堵塞',
      '阴跷脉': '堵塞',
      '阳跷脉': '堵塞',
    },
    techniquesUnlocked: {
      '基础吐纳术': { proficiency: 100, detail: '本能级——丹田自动运转' },
      '低阶五行法术': { proficiency: 90, detail: '凝水术、引火术、土遁术（微量）、金锐术、木生术。法则扭曲下效果不稳定' },
      '神识外放': { proficiency: 85, detail: '范围约一公里，消耗精神力，过度使用会头痛' },
    },
    techniquesSealed: {
      '御剑飞行': '需筑基期 + 飞剑修复三道裂纹',
      '中级体修功法': '需筑基期',
      '本命法宝炼制': '需金丹期',
      '元婴外放': '需元婴期',
      '神识传音': '需筑基期',
      '高阶法术': '需金丹期',
    },
    etherConcentration: '稀薄——极北冰原，丹田被动压缩几乎无感',
    signalExposure: 0,
    languageMastery: { listening: 0, speaking: 0, reading: 0 },
  },

  equipment: {
    current: [
      {
        name: '天雷焦袍',
        slot: '身',
        description: '穿越时被天劫烧焦的修仙界灵蚕丝衣物。多处破损但仍比此世粗麻耐磨。',
        condition: '多处烧焦破损',
        origin: '穿越时穿着',
        notable: true,
      },
    ],
    removed: [],
  },

  currency: { gold: 0, silver: 0, copper: 0 },

  spiritStones: { low: 10, mid: 2 },

  pills: {
    bigu: 20,
    xugu: { count: 12, efficacy: '约八成——丹瓶有细微裂缝，药力缓慢流失中' },
  },

  talismans: { '金刚符': true, '敛息符': true, '引雷符': true },

  flyingSword: {
    name: '碎霄',
    cracks: 3,
    spiritAwakening: 0,
    description: '本命飞剑。剑身三道天劫裂纹，灵光微弱。近战可用（材质碾压此世任何金属），不可御剑飞行/外放剑气。剑灵沉睡于裂纹深处。',
  },

  handNotes: {
    pagesRead: 0,
    totalPages: 50,
    content: '封面烧毁的炼丹手札残本。记录不需灵气的高级淬炼技巧：控火、温养、分层萃取。',
  },

  miscItems: ['储物戒指——约一立方米可用空间（穿越震荡后缩小）'],

  relationships: {},

  factionAwareness: {},

  reputation: {},

  leads: [],

  visitedPlaces: [],

  unlockedKnowledge: [],
};
