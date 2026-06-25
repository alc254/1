/**
 * IndexedDB Database Layer
 */

import Dexie, { Table } from 'dexie';
import type { Lorebook, ChatPreset, AppSettings, ChatSession, CharacterCard, Persona, MvuScript, PluginConfig } from './types';
import { DEFAULT_SETTINGS, createDefaultPreset } from './types';
import { initWorldDataIfNeeded } from './init-world-data';

const DB_NAME = 'SillyTavernWebDB';
const DB_VERSION = 5;

class AppDatabase extends Dexie {
  lorebooks!: Table<Lorebook>;
  presets!: Table<ChatPreset>;
  settings!: Table<AppSettings>;
  chats!: Table<ChatSession>;
  characters!: Table<CharacterCard>;
  personas!: Table<Persona>;
  mvuScripts!: Table<MvuScript>;
  pluginConfigs!: Table<PluginConfig>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      lorebooks: 'id, name, updatedAt',
      presets: 'id, name, updatedAt',
      settings: 'key',
      chats: 'id, name, updatedAt',
    });
    this.version(2).stores({
      lorebooks: 'id, name, updatedAt',
      presets: 'id, name, updatedAt',
      settings: 'key',
      chats: 'id, name, updatedAt',
    });
    this.version(3).stores({
      lorebooks: 'id, name, updatedAt',
      presets: 'id, name, updatedAt',
      settings: 'key',
      chats: 'id, name, updatedAt',
    }).upgrade(async tx => {
      const settings = await tx.table('settings').toCollection().toArray();
      for (const s of settings) {
        if (s.uiMode === undefined) s.uiMode = 'game';
        if (s.customTags === undefined) s.customTags = ['maintext', 'option', 'sum', 'vars', 'thinking', 'think'];
        if (s.thinkingDisplay === undefined) s.thinkingDisplay = 'fold';
        if (s.formatPromptTemplate === undefined) s.formatPromptTemplate = '';
        if (s.api && s.api.secondary === undefined) {
          s.api.secondary = { enabled: false, baseUrl: '', apiKey: '', model: '' };
        }
        await tx.table('settings').put(s);
      }
    });
    this.version(4).stores({
      lorebooks: 'id, name, updatedAt',
      presets: 'id, name, updatedAt',
      settings: 'key',
      chats: 'id, name, updatedAt',
      characters: 'id, name, updatedAt',
      personas: 'id, name, updatedAt',
    }).upgrade(async tx => {
      const settingsArr = await tx.table('settings').toCollection().toArray();
      for (const s of settingsArr) {
        if (s.activeCharacterId === undefined) s.activeCharacterId = null;
        if (s.activePersonaId === undefined) s.activePersonaId = null;
        if (s.authorNote === undefined) s.authorNote = { content: '', depth: 4, position: 'after_char', enabled: false };
        await tx.table('settings').put(s);
      }
      const chatsArr = await tx.table('chats').toCollection().toArray();
      for (const c of chatsArr) {
        if (c.swipes === undefined) c.swipes = {};
        await tx.table('chats').put(c);
      }
    });
    this.version(5).stores({
      lorebooks: 'id, name, updatedAt',
      presets: 'id, name, updatedAt',
      settings: 'key',
      chats: 'id, name, updatedAt',
      characters: 'id, name, updatedAt',
      personas: 'id, name, updatedAt',
      mvuScripts: 'id, name, scope, chatId, updatedAt',
      pluginConfigs: 'id, name, updatedAt',
    });
  }
}

let dbInstance: AppDatabase | null = null;

export function getDatabase(): AppDatabase {
  if (!dbInstance) {
    dbInstance = new AppDatabase();
  }
  return dbInstance;
}

export async function initializeDatabase(): Promise<void> {
  const db = getDatabase();

  const presetCount = await db.presets.count();
  if (presetCount === 0) {
    const defaultPreset = createDefaultPreset();
    await db.presets.add({
      ...defaultPreset,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as ChatPreset);
  }

  const settingsCount = await db.settings.count();
  if (settingsCount === 0) {
    await db.settings.put({ ...DEFAULT_SETTINGS, key: 'settings' });
  }

  // Auto-import world book on first launch (non-blocking)
  initWorldDataIfNeeded().then((imported) => {
    if (imported) {
      console.log('🌍 World book auto-imported successfully');
    }
  });
}

export async function clearAllData(): Promise<void> {
  const db = getDatabase();
  await db.delete();
  dbInstance = null;
}

export interface FullBackup {
  version: number;
  exportedAt: number;
  lorebooks: Lorebook[];
  presets: ChatPreset[];
  settings: AppSettings[];
  chats: ChatSession[];
  characters: CharacterCard[];
  personas: Persona[];
  mvuScripts: MvuScript[];
  pluginConfigs: PluginConfig[];
}

export async function exportAllData(): Promise<FullBackup> {
  const db = getDatabase();
  const [lorebooks, presets, settings, chats, characters, personas, mvuScripts, pluginConfigs] = await Promise.all([
    db.lorebooks.toArray(),
    db.presets.toArray(),
    db.settings.toArray(),
    db.chats.toArray(),
    db.characters.toArray(),
    db.personas.toArray(),
    db.mvuScripts.toArray(),
    db.pluginConfigs.toArray(),
  ]);
  return {
    version: DB_VERSION,
    exportedAt: Date.now(),
    lorebooks,
    presets,
    settings,
    chats,
    characters,
    personas,
    mvuScripts,
    pluginConfigs,
  };
}

export async function importAllData(backup: FullBackup): Promise<void> {
  if (!backup || typeof backup !== 'object') {
    throw new Error('备份格式无效');
  }
  const db = getDatabase();
  // Import in batches to stay within Dexie transaction table limits
  await db.transaction('rw', db.lorebooks, db.presets, db.settings, db.chats, async () => {
    await db.lorebooks.clear();
    await db.presets.clear();
    await db.settings.clear();
    await db.chats.clear();
    if (Array.isArray(backup.lorebooks)) await db.lorebooks.bulkPut(backup.lorebooks);
    if (Array.isArray(backup.presets)) await db.presets.bulkPut(backup.presets);
    if (Array.isArray(backup.settings)) await db.settings.bulkPut(backup.settings);
    if (Array.isArray(backup.chats)) await db.chats.bulkPut(backup.chats);
  });
  await db.transaction('rw', db.characters, db.personas, db.mvuScripts, db.pluginConfigs, async () => {
    await db.characters.clear();
    await db.personas.clear();
    await db.mvuScripts.clear();
    await db.pluginConfigs.clear();
    if (Array.isArray(backup.characters)) await db.characters.bulkPut(backup.characters);
    if (Array.isArray(backup.personas)) await db.personas.bulkPut(backup.personas);
    if (Array.isArray(backup.mvuScripts)) await db.mvuScripts.bulkPut(backup.mvuScripts);
    if (Array.isArray(backup.pluginConfigs)) await db.pluginConfigs.bulkPut(backup.pluginConfigs);
  });
}

// ---- Character CRUD ----

export async function getCharacters(): Promise<CharacterCard[]> {
  return getDatabase().characters.toArray();
}

export async function saveCharacter(card: CharacterCard): Promise<string> {
  await getDatabase().characters.put(card);
  return card.id;
}

export async function deleteCharacter(id: string): Promise<void> {
  await getDatabase().characters.delete(id);
}

// ---- Persona CRUD ----

export async function getPersonas(): Promise<Persona[]> {
  return getDatabase().personas.toArray();
}

export async function savePersona(persona: Persona): Promise<string> {
  await getDatabase().personas.put(persona);
  return persona.id;
}

export async function deletePersona(id: string): Promise<void> {
  await getDatabase().personas.delete(id);
}

export async function getLorebooks(): Promise<Lorebook[]> {
  return getDatabase().lorebooks.toArray();
}

export async function saveLorebook(lorebook: Lorebook): Promise<string> {
  await getDatabase().lorebooks.put(lorebook);
  return lorebook.id;
}

export async function deleteLorebook(id: string): Promise<void> {
  await getDatabase().lorebooks.delete(id);
}

export async function getPresets(): Promise<ChatPreset[]> {
  return getDatabase().presets.toArray();
}

export async function savePreset(preset: ChatPreset): Promise<string> {
  await getDatabase().presets.put(preset);
  return preset.id;
}

export async function deletePreset(id: string): Promise<void> {
  await getDatabase().presets.delete(id);
}

export async function getSettings(): Promise<AppSettings | undefined> {
  const all = await getDatabase().settings.toArray();
  return all[0];
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await getDatabase().settings.put({ ...settings, key: 'settings' });
}

export async function getChats(): Promise<ChatSession[]> {
  return getDatabase().chats.toArray();
}

export async function saveChat(chat: ChatSession): Promise<string> {
  await getDatabase().chats.put(chat);
  return chat.id;
}

export async function deleteChat(id: string): Promise<void> {
  await getDatabase().chats.delete(id);
}

export async function setVariables(chatId: string, variables: Record<string, any>): Promise<void> {
  const db = getDatabase();
  const chat = await db.chats.get(chatId);
  if (!chat) return;
  chat.variables = variables;
  chat.updatedAt = Date.now();
  await db.chats.put(chat);
}

// ---- MVU Scripts CRUD ----

export async function getMvuScripts(): Promise<MvuScript[]> {
  return getDatabase().mvuScripts.toArray();
}

export async function getMvuScriptsForChat(chatId: string): Promise<MvuScript[]> {
  return getDatabase().mvuScripts
    .filter((s) => s.scope === 'global' || (s.scope === 'chat' && s.chatId === chatId))
    .toArray();
}

export async function saveMvuScript(script: MvuScript): Promise<string> {
  await getDatabase().mvuScripts.put(script);
  return script.id;
}

export async function deleteMvuScript(id: string): Promise<void> {
  await getDatabase().mvuScripts.delete(id);
}

// ---- Plugin Configs CRUD ----

export async function getPluginConfigs(): Promise<PluginConfig[]> {
  return getDatabase().pluginConfigs.toArray();
}

export async function savePluginConfig(config: PluginConfig): Promise<string> {
  await getDatabase().pluginConfigs.put(config);
  return config.id;
}

export async function deletePluginConfig(id: string): Promise<void> {
  await getDatabase().pluginConfigs.delete(id);
}
