import { useState } from 'react';
import { useSillytavern } from './hooks/useSillytavern';
import { SettingsModal } from './components/SillyTavern/SettingsModal';
import { LorebookModal } from './components/SillyTavern/LorebookModal';
import { PresetModal } from './components/SillyTavern/PresetModal';
import { ChatModal } from './components/SillyTavern/ChatModal';
import { Chat } from './components/SillyTavern/Chat';
import { GameView } from './components/SillyTavern/GameView';
import './App.css';

function App() {
  const st = useSillytavern();
  const [showChats, setShowChats] = useState(false);

  if (!st.initialized) {
    return <div className="app-loading">Starting SillyTavern Web...</div>;
  }

  if (st.needsSetup) {
    return (
      <div className="app-setup" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
        <h1>🍺 欢迎使用 Tavern Web</h1>
        <p style={{ color: '#888' }}>请先配置 API 连接</p>
        <button onClick={() => st.openSettings()} style={{ padding: '12px 24px', fontSize: 16 }}>
          打开设置
        </button>
        {st.showSettings && st.settings && (
          <SettingsModal
            settings={st.settings}
            updateSettings={st.updateSettings}
            updateAuthorNote={st.updateAuthorNote}
            onClose={() => st.setShowSettings(false)}
          />
        )}
      </div>
    );
  }

  const isGameMode = st.settings?.uiMode === 'game';

  return (
    <div className="app">
      {isGameMode ? (
        <GameView />
      ) : (
        <>
          <header className="app-header">
            <h1>🍺 Tavern Web</h1>
            <nav className="app-nav">
              <button onClick={() => setShowChats(true)}>
                💬 对话 ({st.chats.length})
              </button>
              <button onClick={st.openCharacters}>👤 角色</button>
              <button onClick={st.openLorebooks}>📖 世界书</button>
              <button onClick={st.openPresets}>✦ 预设</button>
              <button onClick={st.openSettings}>⚙ 设置</button>
            </nav>
          </header>
          <main className="app-main">
            <Chat />
          </main>
        </>
      )}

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
      {showChats && <ChatModal onClose={() => setShowChats(false)} />}
    </div>
  );
}

export default App;
