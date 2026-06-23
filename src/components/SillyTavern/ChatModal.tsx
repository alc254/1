import { useState } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';

export function ChatModal({ onClose }: { onClose: () => void }) {
  const { chats, activeChat, createChat, selectChat, removeChat, settings } = useSillytavern();
  const [nameDraft, setNameDraft] = useState('');

  const handleCreate = async () => {
    const name = nameDraft.trim() || `${settings?.characterName ?? 'AI'} - 新对话 ${chats.length + 1}`;
    await createChat(name);
    setNameDraft('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 100 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 400,
          background: '#fff',
          color: '#333',
          overflowY: 'auto',
          padding: 16,
        }}
      >
        <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <strong>对话管理</strong>
          <button onClick={onClose}>×</button>
        </header>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="新对话名称 (可选)"
            style={{ flex: 1 }}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button onClick={handleCreate}>创建</button>
        </div>

        {chats.length === 0 && (
          <p style={{ color: '#888', textAlign: 'center' }}>暂无对话</p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {chats.map((chat) => (
            <div
              key={chat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                background: chat.id === activeChat?.id ? '#e3f2fd' : '#f5f5f5',
                borderRadius: 8,
                border: chat.id === activeChat?.id ? '2px solid #2196f3' : '1px solid #ddd',
              }}
            >
              <div
                style={{ flex: 1, cursor: 'pointer' }}
                onClick={() => {
                  selectChat(chat.id);
                  onClose();
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 14 }}>{chat.name}</div>
                <div style={{ fontSize: 12, color: '#888' }}>
                  {chat.messages.length} 条消息 · {new Date(chat.updatedAt).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  if (confirm(`删除对话 "${chat.name}"?`)) {
                    await removeChat(chat.id);
                  }
                }}
                style={{ color: '#c44', border: 'none', background: 'transparent', fontSize: 18, cursor: 'pointer', marginLeft: 12 }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
