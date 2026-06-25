/**
 * World Book Auto-Initializer
 * Fetches and imports the 坠天·艾尔德兰 world book on first launch.
 */

import type { Lorebook, LorebookEntry } from './types';
import { getDatabase } from './database';

/**
 * Custom world book JSON format (as exported from the 坠天-世界书.json)
 */
interface CustomWorldBookEntry {
  id: string;
  keys: string[];
  secondary_keys: string[];
  content: string;
  comment?: string;
  constant: boolean;
  selective: boolean;
  order: number;
  position: string;
  depth?: number;
  excludeRecursion?: boolean;
  preventRecursion?: boolean;
  probability: number;
  display_index?: number;
}

interface CustomWorldBook {
  name: string;
  description?: string;
  entries: Record<string, CustomWorldBookEntry>;
}

function mapPosition(raw: string): LorebookEntry['position'] {
  if (raw === '@D') return 'before_char';
  if (raw === 'before_char') return 'before_char';
  if (raw === 'after_char') return 'after_char';
  if (raw === 'before_example') return 'before_example';
  if (raw === 'after_example') return 'after_example';
  if (raw === 'at_depth') return 'at_depth';
  return 'before_char';
}

function mapEntry(raw: CustomWorldBookEntry): LorebookEntry {
  return {
    id: crypto.randomUUID(),
    keys: raw.keys || [],
    secondaryKeys: raw.secondary_keys || [],
    content: raw.content,
    comment: raw.comment,
    order: raw.order ?? 100,
    position: mapPosition(raw.position),
    depth: raw.depth,
    selective: raw.selective ?? false,
    selectiveLogic: raw.selective ? 'and_any' : 'and_any',
    constant: raw.constant ?? false,
    probability: raw.probability ?? 100,
    useProbability: raw.probability < 100,
    addMemo: false,
    excludeRecursion: raw.excludeRecursion ?? false,
    preventRecursion: raw.preventRecursion ?? false,
  };
}

export async function initWorldDataIfNeeded(): Promise<boolean> {
  const db = getDatabase();
  const count = await db.lorebooks.count();
  if (count > 0) return false;

  try {
    const resp = await fetch('/坠天-世界书.json');
    if (!resp.ok) {
      console.warn('World book JSON not found, skipping auto-init');
      return false;
    }

    const data: CustomWorldBook = await resp.json();
    if (!data.entries || typeof data.entries !== 'object') {
      console.warn('Invalid world book format');
      return false;
    }

    const entries: LorebookEntry[] = Object.values(data.entries).map(mapEntry);

    const lorebook: Lorebook = {
      id: crypto.randomUUID(),
      name: data.name || '坠天·艾尔德兰',
      description: data.description || '修仙者坠入异世界·自由沙盒RPG',
      entries,
      recursiveScanning: true,
      caseSensitive: false,
      matchWholeWords: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await db.lorebooks.add(lorebook);

    const settingsArr = await db.settings.toArray();
    if (settingsArr.length > 0) {
      const settings = settingsArr[0];
      if (!settings.activeLorebookIds?.includes(lorebook.id)) {
        settings.activeLorebookIds = [...(settings.activeLorebookIds ?? []), lorebook.id];
        await db.settings.put(settings);
      }
    }

    console.log(`✅ Auto-imported world book: ${data.name} (${entries.length} entries)`);
    return true;
  } catch (err) {
    console.warn('Failed to auto-import world book:', err);
    return false;
  }
}
