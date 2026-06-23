/**
 * Character Card (PNG) import/export - compatible with SillyTavern v2/v3.
 * v2: base64-encoded JSON in tEXt chunk key "chara"
 * v3: same, with additional metadata fields
 */

import type { CharacterCard } from './types';

function readPngChunks(buffer: ArrayBuffer): Record<string, string> {
  const view = new DataView(buffer);
  const chunks: Record<string, string> = {};
  let offset = 8; // skip PNG signature

  while (offset < buffer.byteLength) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(
      view.getUint8(offset + 4),
      view.getUint8(offset + 5),
      view.getUint8(offset + 6),
      view.getUint8(offset + 7),
    );
    const dataBytes = new Uint8Array(buffer, offset + 8, length);
    const text = new TextDecoder().decode(dataBytes);

    if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      const nullIdx = text.indexOf('\0');
      const key = text.slice(0, nullIdx);
      const value = text.slice(nullIdx + 1);
      chunks[key] = value;
    }

    offset += 12 + length;
  }

  return chunks;
}

export interface PngParseResult {
  card: Omit<CharacterCard, 'id' | 'createdAt' | 'updatedAt'>;
  specVersion: 'v2' | 'v3';
}

export function parseCharacterPng(file: File): Promise<PngParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const chunks = readPngChunks(reader.result as ArrayBuffer);
        const raw = chunks['chara'] ?? chunks['ccv3'];
        if (!raw) throw new Error('Not a character card PNG (no chara/ccv3 chunk)');

        let decoded: string;
        try {
          decoded = atob(raw);
        } catch {
          // maybe already decoded or JSON in text form
          decoded = raw;
        }

        const json = JSON.parse(decoded);

        const specVersion = json.spec === 'chara_card_v3' || json.spec === 'chara_card_v3-2' ? 'v3' : 'v2';

        const data = specVersion === 'v3' ? (json.data ?? json) : json;

        const card: Omit<CharacterCard, 'id' | 'createdAt' | 'updatedAt'> = {
          name: data.name ?? json.name ?? '未命名角色',
          description: data.description ?? json.description ?? '',
          personality: data.personality ?? json.personality ?? '',
          scenario: data.scenario ?? json.scenario ?? '',
          firstMessage: data.first_mes ?? data.firstMessage ?? json.first_mes ?? json.firstMessage ?? '',
          alternativeGreetings: data.alternate_greetings ?? json.alternate_greetings ?? [],
          creatorNotes: data.creator_notes ?? data.creatorNotes ?? json.creator_notes ?? json.creatorNotes ?? '',
          tags: data.tags ?? json.tags ?? [],
          avatar: undefined,
          specVersion,
        };

        resolve({ card, specVersion });
      } catch (e) {
        reject(e instanceof Error ? e : new Error('Failed to parse character card: ' + String(e)));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read PNG file'));
    reader.readAsArrayBuffer(file);
  });
}

export async function parseCharacterJson(json: Record<string, any>): Promise<PngParseResult> {
  const specVersion = json.spec === 'chara_card_v3' || json.spec === 'chara_card_v3-2' ? 'v3' : 'v2';
  const data = specVersion === 'v3' ? (json.data ?? json) : json;

  return {
    card: {
      name: data.name ?? json.name ?? '未命名角色',
      description: data.description ?? json.description ?? '',
      personality: data.personality ?? json.personality ?? '',
      scenario: data.scenario ?? json.scenario ?? '',
      firstMessage: data.first_mes ?? data.firstMessage ?? json.first_mes ?? json.firstMessage ?? '',
      alternativeGreetings: data.alternate_greetings ?? json.alternate_greetings ?? [],
      creatorNotes: data.creator_notes ?? data.creatorNotes ?? json.creator_notes ?? json.creatorNotes ?? '',
      tags: data.tags ?? json.tags ?? [],
      avatar: undefined,
      specVersion,
    },
    specVersion,
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  // Rough estimation: ~4 characters per token for CJK, ~4 chars per token for English
  // Conservative: count length / 3
  return Math.max(1, Math.ceil(text.length / 3));
}
