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
    return <div className="app-loading">Loading SillyTavern...</div>;
  }

  const isGameMode = st.settings?.uiMode === 'game';

  return (
    <div className="app">
      <header className="app-header">
        <h1>SillyTavern Web</h1>
        <nav className="app-nav">
          <button onClick={() => setShowChats(true)}>
            Chats ({st.chats.length})
          </button>
          <button onClick={st.openLorebooks}>Lorebooks</button>
          <button onClick={st.openPresets}>Presets</button>
          <button onClick={st.openSettings}>Settings</button>
        </nav>
      </header>

      <main className="app-main">
        {isGameMode ? <GameView /> : <Chat />}
      </main>

      {st.showSettings && st.settings && (
        <SettingsModal
          settings={st.settings}
          updateSettings={st.updateSettings}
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
