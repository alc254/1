import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStreamParser } from './useStreamParser';
import { useApiRouter } from './useApiRouter';
import { applyParsedToChat, aggregateEvents } from '../sillytavern/variables';
import { DEFAULT_RPG_VARIABLES } from '../sillytavern/variables';
import { assemblePrompt } from '../sillytavern/prompt-assembler';
import {
  DEFAULT_TAGS,
  DEFAULT_OPAQUE_TAGS,
  DEFAULT_SETTINGS,
  type AppSettings,
  type ChatPreset,
  type ChatSession,
  type ChatMessage,
  type Lorebook,
  type CharacterCard,
  type Persona,
  type AuthorNote,
} from '../sillytavern/types';
import {
  getDatabase,
  initializeDatabase,
  getLorebooks,
  getPresets,
  getSettings,
  getChats,
  getCharacters,
  getPersonas,
  saveLorebook,
  savePreset,
  saveSettings,
  saveChat,
  saveCharacter,
  savePersona,
  deleteChat,
  deleteCharacter,
  deletePersona,
  deleteLorebook as deleteLorebookDb,
  deletePreset as deletePresetDb,
} from '../sillytavern/database';
import { createDefaultLorebook } from '../sillytavern/editor-utils';
import { createDefaultPreset } from '../sillytavern/types';

const db = getDatabase();

export function useSillytavern() {
  // ---- core state ----
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [presets, setPresets] = useState<ChatPreset[]>([]);
  const [lorebooks, setLorebooks] = useState<Lorebook[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [characters, setCharacters] = useState<CharacterCard[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // ---- modal toggles ----
  const [showSettings, setShowSettings] = useState(false);
  const [showLorebooks, setShowLorebooks] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [showVariables, setShowVariables] = useState(false);
  const [showCharacters, setShowCharacters] = useState(false);
  const [showPersonas, setShowPersonas] = useState(false);
  const [showContext, setShowContext] = useState(false);

  // ---- toast ----
  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  }, []);

  // ---- derived ----
  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId],
  );
  const activePreset = useMemo(
    () => presets.find((p) => p.id === settings?.activePresetId) ?? presets[0] ?? null,
    [presets, settings],
  );
  const activeCharacter = useMemo(
    () => characters.find((c) => c.id === settings?.activeCharacterId) ?? null,
    [characters, settings],
  );
  const activePersona = useMemo(
    () => personas.find((p) => p.id === settings?.activePersonaId) ?? null,
    [personas, settings],
  );

  // ---- init ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await initializeDatabase();
      // Refetch lorebooks after a brief delay to pick up auto-imported world data
      await new Promise((r) => setTimeout(r, 500));
      const [l, p, s, c, ch, pe] = await Promise.all([
        getLorebooks(),
        getPresets(),
        getSettings(),
        getChats(),
        getCharacters(),
        getPersonas(),
      ]);
      if (cancelled) return;
      setLorebooks(l);
      setPresets(p);
      setSettings(s ? { ...DEFAULT_SETTINGS, ...s } : { ...DEFAULT_SETTINGS });
      setChats(c);
      setCharacters(ch);
      setPersonas(pe);
      // Auto-activate the first lorebook if none selected
      if (l.length > 0 && (!s?.activeLorebookIds || s.activeLorebookIds.length === 0)) {
        const updatedSettings = { ...(s ?? DEFAULT_SETTINGS), activeLorebookIds: [l[0].id] };
        await saveSettings(updatedSettings);
        setSettings(updatedSettings);
      }
      if (c.length > 0) setActiveChatId(c[0].id);
      setInitialized(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- chat helpers ----
  const createChat = useCallback(
    async (name: string, options?: { presetId?: string; lorebookIds?: string[] }) => {
      const chat: ChatSession = {
        id: crypto.randomUUID(),
        name,
        messages: [],
        characterName: settings?.characterName ?? DEFAULT_SETTINGS.characterName,
        userName: settings?.userName ?? DEFAULT_SETTINGS.userName,
        presetId: options?.presetId ?? settings?.activePresetId ?? null,
        lorebookIds: options?.lorebookIds ?? settings?.activeLorebookIds ?? [],
        variables: settings?.uiMode === 'game' ? { ...DEFAULT_RPG_VARIABLES } : {},
        swipes: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await saveChat(chat);
      setChats((prev) => [...prev, chat]);
      setActiveChatId(chat.id);
      return chat.id;
    },
    [settings],
  );

  const selectChat = useCallback((id: string) => setActiveChatId(id), []);

  const removeChat = useCallback(
    async (id: string) => {
      await deleteChat(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
      if (activeChatId === id) {
        const remaining = chats.filter((c) => c.id !== id);
        setActiveChatId(remaining[0]?.id ?? null);
      }
    },
    [activeChatId, chats],
  );

  const sendMessage = useCallback(
    async (text: string, role: ChatMessage['role'] = 'user') => {
      if (!activeChat) return;
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        role,
        content: text,
        timestamp: Date.now(),
      };
      const next = { ...activeChat, messages: [...activeChat.messages, msg], updatedAt: Date.now() };
      await saveChat(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!activeChat) return;
      const idx = activeChat.messages.findIndex((m) => m.id === messageId);
      const next = {
        ...activeChat,
        messages: activeChat.messages.filter((m) => m.id !== messageId),
        swipes: removeSwipesForIndex(activeChat.swipes, idx),
        updatedAt: Date.now(),
      };
      await saveChat(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  const editMessage = useCallback(
    async (messageId: string, newContent: string) => {
      if (!activeChat) return;
      const next = {
        ...activeChat,
        messages: activeChat.messages.map((m) =>
          m.id === messageId ? { ...m, content: newContent } : m,
        ),
        updatedAt: Date.now(),
      };
      await saveChat(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  const rollbackTo = useCallback(
    async (messageId: string) => {
      if (!activeChat) return;
      const idx = activeChat.messages.findIndex((m) => m.id === messageId);
      if (idx < 0) return;
      const next = {
        ...activeChat,
        messages: activeChat.messages.slice(0, idx + 1),
        swipes: trimSwipesTo(activeChat.swipes, idx),
        updatedAt: Date.now(),
      };
      await saveChat(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  // ---- settings / preset / lorebook mutations ----
  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const updateAuthorNote = useCallback(async (patch: Partial<AuthorNote>) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const next = { ...prev, authorNote: { ...prev.authorNote, ...patch } };
      saveSettings(next);
      return next;
    });
  }, []);

  const addPreset = useCallback(async (preset: ChatPreset) => {
    await savePreset(preset);
    setPresets((prev) => [...prev, preset]);
  }, []);

  const addLorebook = useCallback(async (book: Lorebook) => {
    await saveLorebook(book);
    setLorebooks((prev) => [...prev, book]);
  }, []);

  const updateLorebook = useCallback(async (book: Lorebook) => {
    const next: Lorebook = { ...book, updatedAt: Date.now() };
    await saveLorebook(next);
    setLorebooks((prev) => prev.map((b) => (b.id === next.id ? next : b)));
  }, []);

  const deleteLorebook = useCallback(async (id: string) => {
    await deleteLorebookDb(id);
    setLorebooks((prev) => prev.filter((b) => b.id !== id));
    setSettings((prev) => {
      if (!prev) return prev;
      if (!prev.activeLorebookIds?.includes(id)) return prev;
      const next = {
        ...prev,
        activeLorebookIds: prev.activeLorebookIds.filter((x) => x !== id),
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const addLorebookFromDefault = useCallback(async (name: string) => {
    const book = createDefaultLorebook(name);
    await saveLorebook(book);
    setLorebooks((prev) => [...prev, book]);
    return book;
  }, []);

  const updatePreset = useCallback(async (preset: ChatPreset) => {
    const next: ChatPreset = { ...preset, updatedAt: Date.now() };
    await savePreset(next);
    setPresets((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  }, []);

  const deletePreset = useCallback(async (id: string) => {
    await deletePresetDb(id);
    setPresets((prev) => prev.filter((p) => p.id !== id));
    setSettings((prev) => {
      if (!prev) return prev;
      if (prev.activePresetId !== id) return prev;
      const next = { ...prev, activePresetId: null };
      saveSettings(next);
      return next;
    });
  }, []);

  const addPresetFromDefault = useCallback(async (name: string) => {
    const base = createDefaultPreset();
    const preset: ChatPreset = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      ...base,
      name,
    };
    await savePreset(preset);
    setPresets((prev) => [...prev, preset]);
    return preset;
  }, []);

  const toggleLorebook = useCallback(
    (id: string) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const ids = new Set(prev.activeLorebookIds ?? []);
        if (ids.has(id)) ids.delete(id);
        else ids.add(id);
        const next = { ...prev, activeLorebookIds: Array.from(ids) };
        saveSettings(next);
        return next;
      });
    },
    [],
  );

  // ---- character CRUD ----
  const addCharacter = useCallback(async (card: CharacterCard) => {
    await saveCharacter(card);
    setCharacters((prev) => [...prev, card]);
  }, []);

  const updateCharacter = useCallback(async (card: CharacterCard) => {
    const next: CharacterCard = { ...card, updatedAt: Date.now() };
    await saveCharacter(next);
    setCharacters((prev) => prev.map((c) => (c.id === next.id ? next : c)));
  }, []);

  const removeCharacter = useCallback(async (id: string) => {
    await deleteCharacter(id);
    setCharacters((prev) => prev.filter((c) => c.id !== id));
    setSettings((prev) => {
      if (!prev) return prev;
      if (prev.activeCharacterId !== id) return prev;
      const next = { ...prev, activeCharacterId: null };
      saveSettings(next);
      return next;
    });
  }, []);

  const setActiveCharacter = useCallback(async (id: string | null) => {
    const card = id ? characters.find((c) => c.id === id) ?? null : null;
    const patch: Partial<AppSettings> = { activeCharacterId: id };
    if (card) {
      patch.characterName = card.name;
    }
    await updateSettings(patch);
  }, [characters, updateSettings]);

  // ---- persona CRUD ----
  const addPersona = useCallback(async (persona: Persona) => {
    await savePersona(persona);
    setPersonas((prev) => [...prev, persona]);
  }, []);

  const updatePersona = useCallback(async (persona: Persona) => {
    const next: Persona = { ...persona, updatedAt: Date.now() };
    await savePersona(next);
    setPersonas((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  }, []);

  const removePersona = useCallback(async (id: string) => {
    await deletePersona(id);
    setPersonas((prev) => prev.filter((p) => p.id !== id));
    setSettings((prev) => {
      if (!prev) return prev;
      if (prev.activePersonaId !== id) return prev;
      const next = { ...prev, activePersonaId: null };
      saveSettings(next);
      return next;
    });
  }, []);

  const setActivePersona = useCallback(async (id: string | null) => {
    await updateSettings({ activePersonaId: id });
  }, [updateSettings]);

  // ---- v3 game mode: streaming + parser + variables ----
  const parser = useStreamParser(
    settings?.customTags ?? [...DEFAULT_TAGS],
    [...DEFAULT_OPAQUE_TAGS],
  );
  const router = useApiRouter(settings?.api ?? DEFAULT_SETTINGS.api);

  const sendGameMessage = useCallback(
    async (userText: string) => {
      if (!activeChat || !settings) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: userText,
        timestamp: Date.now(),
      };
      const updatedChat: ChatSession = {
        ...activeChat,
        messages: [...activeChat.messages, userMsg],
        updatedAt: Date.now(),
      };
      await db.chats.put(updatedChat);
      setChats((prev) => prev.map((c) => (c.id === updatedChat.id ? updatedChat : c)));

      const activeLorebookIds = new Set(settings.activeLorebookIds ?? []);
      const { messages } = assemblePrompt({
        userInput: userText,
        history: updatedChat.messages,
        preset: activePreset!,
        lorebooks: lorebooks.filter((l) => activeLorebookIds.has(l.id)),
        userName: settings.userName,
        characterName: activeCharacter?.name ?? settings.characterName,
        extraVariables: updatedChat.variables,
        formatPrompt: settings.formatPromptTemplate,
        character: activeCharacter ?? undefined,
        persona: activePersona ?? undefined,
        authorNote: settings.authorNote?.enabled ? settings.authorNote : undefined,
      });

      parser.start();
      try {
        await router.sendStream({
          task: 'story',
          messages,
          onChunk: (delta) => parser.feed(delta),
        });
      } catch (e) {
        parser.reset();
        throw e;
      }

      const { events, parsed } = parser.finish();
      const { nextVariables, snapshot } = applyParsedToChat(
        updatedChat.variables ?? {},
        parsed,
      );

      const rawContent = events
        .filter((e: any) => e.type === 'tag-chunk' || e.type === 'raw')
        .map((e: any) => e.chunk)
        .join('');

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: rawContent,
        timestamp: Date.now(),
        parsed,
        variablesAfter: snapshot,
        apiUsed: 'primary',
      };
      const newMsgIdx = updatedChat.messages.length;

      const finalChat: ChatSession = {
        ...updatedChat,
        messages: [...updatedChat.messages, assistantMsg],
        variables: nextVariables,
        updatedAt: Date.now(),
      };
      await db.chats.put(finalChat);
      setChats((prev) => prev.map((c) => (c.id === finalChat.id ? finalChat : c)));
    },
    [activeChat, settings, lorebooks, activePreset, activeCharacter, activePersona, parser, router],
  );

  const continueStory = useCallback(async () => {
    if (!activeChat || !settings) return;
    // Send "[继续]" as the user message to trigger AI continuation
    await sendGameMessage('[继续]');
  }, [activeChat, settings, sendGameMessage]);

  const regenerateLast = useCallback(async () => {
    if (!activeChat) return;
    const lastUserIdx = [...activeChat.messages]
      .reverse()
      .findIndex((m) => m.role === 'user');
    if (lastUserIdx < 0) return;
    const targetIdx = activeChat.messages.length - 1 - lastUserIdx;
    const userMsg = activeChat.messages[targetIdx];

    // Save current assistant messages as swipes
    const assistantMsgs = activeChat.messages.slice(targetIdx + 1);
    const existingSwipes = activeChat.swipes[targetIdx] ?? [];
    const nextSwipes = { ...activeChat.swipes, [targetIdx]: [...existingSwipes, ...assistantMsgs] };

    const truncated = activeChat.messages.slice(0, targetIdx);
    const next: ChatSession = {
      ...activeChat,
      messages: truncated,
      swipes: nextSwipes,
      updatedAt: Date.now(),
    };
    await db.chats.put(next);
    setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    // Regenerate by sending the original user message
    await sendGameMessage(userMsg.content);
  }, [activeChat, sendGameMessage]);

  // ---- swipe helpers ----
  const swipeTo = useCallback(
    async (messageIdx: number, swipeIdx: number) => {
      if (!activeChat) return;
      const swipes = activeChat.swipes[messageIdx];
      if (!swipes || swipeIdx >= swipes.length) return;

      const currentAssistant = activeChat.messages[messageIdx + 1];
      const targetSwipe = swipes[swipeIdx];

      // Save current assistant into swipes
      const newSwipes = [...swipes];
      newSwipes[swipeIdx] = targetSwipe;
      if (currentAssistant) {
        // Put current back if different
        newSwipes.push(currentAssistant);
      }

      // Replace current assistant message with the chosen swipe
      const nextMessages = activeChat.messages.slice(0, messageIdx + 1);
      nextMessages.push({ ...targetSwipe, id: currentAssistant?.id ?? targetSwipe.id });

      // Keep remaining messages after assistant if they exist
      const after = activeChat.messages.slice(messageIdx + 2);
      nextMessages.push(...after);

      const next: ChatSession = {
        ...activeChat,
        messages: nextMessages,
        swipes: { ...activeChat.swipes, [messageIdx]: newSwipes.filter((_, i) => i !== swipeIdx) },
        updatedAt: Date.now(),
      };
      await db.chats.put(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  const jumpToFloor = useCallback(
    async (messageId: string) => {
      if (!activeChat) return;
      const idx = activeChat.messages.findIndex((m) => m.id === messageId);
      if (idx < 0) return;
      const truncated = activeChat.messages.slice(0, idx + 1);
      const target = truncated[truncated.length - 1];
      const restoredVars =
        target?.role === 'assistant' && target.variablesAfter
          ? target.variablesAfter
          : activeChat.variables ?? {};
      const next: ChatSession = {
        ...activeChat,
        messages: truncated,
        variables: restoredVars,
        swipes: trimSwipesTo(activeChat.swipes, idx),
        updatedAt: Date.now(),
      };
      await db.chats.put(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  const branchFrom = useCallback(
    async (messageId: string, newName?: string) => {
      if (!activeChat) return;
      const idx = activeChat.messages.findIndex((m) => m.id === messageId);
      if (idx < 0) return;
      const branch: ChatSession = {
        id: crypto.randomUUID(),
        name: newName ?? `${activeChat.name} (分支)`,
        messages: activeChat.messages.slice(0, idx + 1).map((m) => ({ ...m })),
        characterName: activeChat.characterName,
        userName: activeChat.userName,
        presetId: activeChat.presetId,
        lorebookIds: [...activeChat.lorebookIds],
        variables: JSON.parse(JSON.stringify(activeChat.variables)),
        swipes: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await db.chats.put(branch);
      setChats((prev) => [...prev, branch]);
      setActiveChatId(branch.id);
      return branch.id;
    },
    [activeChat],
  );

  const setChatVariables = useCallback(
    async (vars: Record<string, any>) => {
      if (!activeChat) return;
      const next: ChatSession = {
        ...activeChat,
        variables: vars,
        updatedAt: Date.now(),
      };
      await db.chats.put(next);
      setChats((prev) => prev.map((c) => (c.id === next.id ? next : c)));
    },
    [activeChat],
  );

  // ---- context helper (for context viewer) ----
  const buildContext = useMemo(() => {
    if (!activeChat || !settings || !activePreset) return null;
    const activeLorebookIds = new Set(settings.activeLorebookIds ?? []);
    const lastUserMsg = [...activeChat.messages].reverse().find((m) => m.role === 'user');
    return assemblePrompt({
      userInput: lastUserMsg?.content ?? '',
      history: activeChat.messages,
      preset: activePreset,
      lorebooks: lorebooks.filter((l) => activeLorebookIds.has(l.id)),
      userName: settings.userName,
      characterName: activeCharacter?.name ?? settings.characterName,
      extraVariables: activeChat.variables,
      formatPrompt: settings.formatPromptTemplate,
      character: activeCharacter ?? undefined,
      persona: activePersona ?? undefined,
      authorNote: settings.authorNote?.enabled ? settings.authorNote : undefined,
    });
  }, [activeChat, settings, activePreset, lorebooks, activeCharacter, activePersona]);

  // ---- first-time setup warning ----
  const needsSetup = initialized && !settings?.api.apiKey;

  return {
    // state
    settings,
    presets,
    lorebooks,
    chats,
    characters,
    personas,
    activeChat,
    activePreset,
    activeCharacter,
    activePersona,
    initialized,
    needsSetup,
    buildContext,

    // chat actions
    createChat,
    selectChat,
    removeChat,
    sendMessage,
    deleteMessage,
    editMessage,
    rollbackTo,

    // settings / lorebook / preset mutations
    updateSettings,
    updateAuthorNote,
    addPreset,
    addLorebook,
    toggleLorebook,
    updateLorebook,
    deleteLorebook,
    addLorebookFromDefault,
    updatePreset,
    deletePreset,
    addPresetFromDefault,

    // character / persona
    addCharacter,
    updateCharacter,
    removeCharacter,
    setActiveCharacter,
    addPersona,
    updatePersona,
    removePersona,
    setActivePersona,

    // v3 game mode
    sendGameMessage,
    continueStory,
    jumpToFloor,
    regenerateLast,
    swipeTo,
    branchFrom,
    streamState: parser.state,
    abortStream: router.abort,
    openSettings: () => setShowSettings(true),
    openLorebooks: () => setShowLorebooks(true),
    openPresets: () => setShowPresets(true),
    openVariables: () => setShowVariables(true),
    openCharacters: () => setShowCharacters(true),
    openPersonas: () => setShowPersonas(true),
    openContext: () => setShowContext(true),

    // modal states (for binding)
    showSettings,
    setShowSettings,
    showLorebooks,
    setShowLorebooks,
    showPresets,
    setShowPresets,
    showVariables,
    setShowVariables,
    showCharacters,
    setShowCharacters,
    showPersonas,
    setShowPersonas,
    showContext,
    setShowContext,

    // variables
    setChatVariables,

    // toast
    toast,
    showToast,
  };
}

// ---- swipe utilities ----

function removeSwipesForIndex(
  swipes: Record<number, any[]>,
  removedIdx: number,
): Record<number, any[]> {
  const next: Record<number, any[]> = {};
  for (const [k, v] of Object.entries(swipes)) {
    const ki = Number(k);
    if (ki === removedIdx) continue;
    if (ki > removedIdx) {
      next[ki - 1] = v;
    } else {
      next[ki] = v;
    }
  }
  return next;
}

function trimSwipesTo(
  swipes: Record<number, any[]>,
  maxIdx: number,
): Record<number, any[]> {
  const next: Record<number, any[]> = {};
  for (const [k, v] of Object.entries(swipes)) {
    const ki = Number(k);
    if (ki <= maxIdx) next[ki] = v;
  }
  return next;
}
