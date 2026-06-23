import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';
import { useKeyboard } from '../../hooks/useKeyboard';
import { estimateTokens } from '../../sillytavern/character';
import { ThinkingFold } from './ThinkingFold';
import { MainTextPane } from './MainTextPane';
import { OptionList } from './OptionList';
import { HistoryDrawer } from './HistoryDrawer';
import { SettingsModal } from './SettingsModal';
import { LorebookModal } from './LorebookModal';
import { PresetModal } from './PresetModal';
import { VariablesModal } from './VariablesModal';
import { CharacterModal } from './CharacterModal';
import { PersonaModal } from './PersonaModal';
import { ContextViewerModal } from './ContextViewerModal';
import { Toast } from './Toast';

function Badge({ count, color }: { count: number; color?: string }) {
  if (count <= 0) return null;
  return (
    <span
      style={{
        display: 'inline-block',
        marginLeft: 6,
        minWidth: 18,
        padding: '0 5px',
        background: color ?? '#2c8',
        color: '#fff',
        borderRadius: 9,
        fontSize: 11,
        lineHeight: '18px',
        textAlign: 'center',
        fontWeight: 'bold',
      }}
    >
      {count}
    </span>
  );
}

export function GameView() {
  const st = useSillytavern();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [input, setInput] = useState('');
  const [swipeIdx, setSwipeIdx] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const lastAssistant = useMemo(
    () => [...(st.activeChat?.messages ?? [])].reverse().find((m) => m.role === 'assistant'),
    [st.activeChat],
  );

  // Find last user message index for swipe context
  const lastUserIdx = useMemo(() => {
    if (!st.activeChat) return -1;
    for (let i = st.activeChat.messages.length - 1; i >= 0; i--) {
      if (st.activeChat.messages[i].role === 'user') return i;
    }
    return -1;
  }, [st.activeChat]);

  const availableSwipes = useMemo(() => {
    if (lastUserIdx < 0 || !st.activeChat) return [];
    return st.activeChat.swipes[lastUserIdx] ?? [];
  }, [st.activeChat, lastUserIdx]);

  const lorebookCount = st.settings?.activeLorebookIds?.length ?? 0;
  const variableCount = Object.keys(st.activeChat?.variables ?? {}).length;
  const isStreaming = st.streamState.isStreaming;

  const display = isStreaming
    ? st.streamState
    : {
        thinking: lastAssistant?.parsed?.thinking ?? '',
        maintext: lastAssistant?.parsed?.maintext ?? lastAssistant?.content ?? '',
        options: lastAssistant?.parsed?.options ?? [],
        sum: lastAssistant?.parsed?.sum ?? '',
      };

  // Context token count
  const contextTokens = useMemo(() => {
    if (!st.buildContext) return 0;
    let total = 0;
    for (const m of st.buildContext.messages) {
      total += estimateTokens(m.content);
    }
    return total;
  }, [st.buildContext]);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, [st.activeChat?.id]);

  // Reset swipe index when messages change
  useEffect(() => {
    setSwipeIdx(0);
  }, [st.activeChat?.messages.length]);

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || isStreaming) return;
    st.sendGameMessage(text);
    setInput('');
  }, [input, isStreaming, st]);

  const handleOptionPick = useCallback(
    (text: string) => {
      st.sendGameMessage(text);
    },
    [st],
  );

  const handleSwipeLeft = useCallback(() => {
    if (availableSwipes.length === 0) return;
    const nextIdx = (swipeIdx + 1) % (availableSwipes.length + 1);
    if (nextIdx === availableSwipes.length) {
      // Back to original
      setSwipeIdx(0);
      return;
    }
    st.swipeTo(lastUserIdx, nextIdx);
    setSwipeIdx(nextIdx);
  }, [availableSwipes, swipeIdx, lastUserIdx, st]);

  const handleSwipeRight = useCallback(() => {
    if (availableSwipes.length === 0) return;
    const nextIdx = swipeIdx === 0 ? availableSwipes.length - 1 : swipeIdx - 1;
    st.swipeTo(lastUserIdx, nextIdx);
    setSwipeIdx(nextIdx);
  }, [availableSwipes, swipeIdx, lastUserIdx, st]);

  const handleStop = useCallback(() => {
    st.abortStream();
  }, [st]);

  // Keyboard shortcuts
  useKeyboard({
    send: handleSend,
    stop: handleStop,
    continue: () => st.continueStory(),
    swipeLeft: handleSwipeLeft,
    swipeRight: handleSwipeRight,
    regenerate: () => st.regenerateLast(),
    settings: () => st.openSettings(),
    characters: () => st.openCharacters(),
  });

  return (
    <div className="st-gameview" style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 60px)' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => setHistoryOpen(true)}>
          ☰ 历史
        </button>
        <button onClick={() => st.openContext()} title="查看完整上下文">
          📋 上下文<Badge count={contextTokens} color="#888" />
        </button>
        <button onClick={() => st.openSettings()}>⚙ 设置</button>
        <button onClick={() => st.openCharacters()}>
          👤 角色{st.activeCharacter ? <Badge count={1} color="#e94560" /> : null}
        </button>
        <button onClick={() => st.openPersonas()}>
          🎭 人设{st.activePersona ? <Badge count={1} color="#7c3aed" /> : null}
        </button>
        <button onClick={() => st.openLorebooks()}>
          📖 世界书<Badge count={lorebookCount} />
        </button>
        <button onClick={() => st.openPresets()}>✦ 预设</button>
        <button onClick={() => st.openVariables()}>
          📊 变量<Badge count={variableCount} />
        </button>
        <span style={{ flex: 1 }} />
        {availableSwipes.length > 0 && (
          <span style={{ fontSize: 12, color: '#888' }}>
            滑动: {availableSwipes.length + 1} 版本
          </span>
        )}
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 12 }}>
        <ThinkingFold text={display.thinking} mode={st.settings?.thinkingDisplay ?? 'fold'} />
        <MainTextPane text={display.maintext} isStreaming={isStreaming} />

        {/* Swipe controls */}
        {lastAssistant && !isStreaming && (
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8, marginBottom: 8 }}>
            <button onClick={handleSwipeLeft} disabled={availableSwipes.length === 0} title="Ctrl+←"
              style={{ fontSize: 18, padding: '4px 10px' }}>
              ◀
            </button>
            <button onClick={() => st.regenerateLast()} title="Ctrl+R 重新生成"
              style={{ fontSize: 14, padding: '4px 12px' }}>
              ↻ 重新生成
            </button>
            <button onClick={handleSwipeRight} disabled={availableSwipes.length === 0} title="Ctrl+→"
              style={{ fontSize: 18, padding: '4px 10px' }}>
              ▶
            </button>
          </div>
        )}

        <OptionList options={display.options} disabled={isStreaming} onPick={handleOptionPick} />

        {display.sum && (
          <details style={{ marginTop: 16, color: '#888' }}>
            <summary>📜 总结</summary>
            <p style={{ whiteSpace: 'pre-wrap' }}>{display.sum}</p>
          </details>
        )}
      </div>

      {/* Input area */}
      <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button onClick={() => st.continueStory()} disabled={isStreaming} title="Ctrl+Shift+C"
            style={{ fontSize: 13, padding: '6px 12px' }}>
            ▶ 继续
          </button>
          {isStreaming && (
            <button onClick={handleStop} style={{ fontSize: 13, padding: '6px 12px', background: '#c44', color: '#fff', border: 'none', borderRadius: 6 }}>
              ⬛ 停止生成
            </button>
          )}
          <span style={{ flex: 1 }} />
          <span style={{ fontSize: 11, color: '#666', alignSelf: 'center' }}>Ctrl+Enter 发送</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="输入你的行动或对话… (Enter 发送, Shift+Enter 换行)"
            rows={3}
            style={{
              flex: 1,
              resize: 'none',
              fontFamily: 'inherit',
              fontSize: 14,
              lineHeight: 1.5,
            }}
            disabled={isStreaming}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            style={{
              padding: '8px 20px',
              fontSize: 14,
              fontWeight: 'bold',
              alignSelf: 'stretch',
            }}
          >
            发送
          </button>
        </div>
      </div>

      {/* Modals */}
      {historyOpen && <HistoryDrawer onClose={() => setHistoryOpen(false)} />}
      {st.showSettings && st.settings && (
        <SettingsModal
          settings={st.settings}
          updateSettings={st.updateSettings}
          updateAuthorNote={st.updateAuthorNote}
          onClose={() => st.setShowSettings(false)}
        />
      )}
      {st.showLorebooks && <LorebookModal onClose={() => st.setShowLorebooks(false)} />}
      {st.showPresets && <PresetModal onClose={() => st.setShowPresets(false)} />}
      {st.showVariables && <VariablesModal onClose={() => st.setShowVariables(false)} />}
      {st.showCharacters && <CharacterModal onClose={() => st.setShowCharacters(false)} />}
      {st.showPersonas && <PersonaModal onClose={() => st.setShowPersonas(false)} />}
      {st.showContext && <ContextViewerModal onClose={() => st.setShowContext(false)} />}
      <Toast message={st.toast} />
    </div>
  );
}
