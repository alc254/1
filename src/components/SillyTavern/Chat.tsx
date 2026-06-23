import { useState, useRef, useEffect } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';

export function Chat() {
  const {
    activeChat,
    sendMessage,
    editMessage,
    rollbackTo,
    createChat,
    setChatVariables,
  } = useSillytavern();

  const [input, setInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [showVars, setShowVars] = useState(false);
  const [varDraft, setVarDraft] = useState<Record<string, string>>({});

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    await sendMessage(input.trim());
    setInput('');
  };

  const startEdit = (msg: { id: string; content: string }) => {
    setEditingId(msg.id);
    setEditDraft(msg.content);
  };

  const confirmEdit = async () => {
    if (!editingId || !editDraft.trim()) return;
    await editMessage(editingId, editDraft.trim());
    setEditingId(null);
    setEditDraft('');
  };

  const openVarEditor = () => {
    const vars = activeChat?.variables ?? {};
    setVarDraft(Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, String(v)])));
    setShowVars(true);
  };

  const saveVars = async () => {
    const updates: Record<string, any> = {};
    for (const [k, v] of Object.entries(varDraft)) {
      if (!k.trim()) continue;
      const num = Number(v);
      updates[k.trim()] = Number.isNaN(num) ? v : num;
    }
    await setChatVariables(updates);
    setShowVars(false);
  };

  if (!activeChat) {
    return (
      <div className="chat-empty" style={{ padding: 40, textAlign: 'center', color: '#888' }}>
        <p>选择一个聊天或创建新对话</p>
        <button
          onClick={() => createChat('新对话')}
          style={{ marginTop: 16, padding: '8px 20px' }}
        >
          创建新对话
        </button>
      </div>
    );
  }

  return (
    <div className="chat" style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <strong>{activeChat.name}</strong>
        <button onClick={openVarEditor} style={{ fontSize: 12 }}>
          变量 ({Object.keys(activeChat.variables ?? {}).length})
        </button>
      </div>

      {showVars && (
        <div style={{ marginBottom: 12, padding: 12, background: 'var(--bg-secondary)', borderRadius: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>变量编辑</strong>
            <button onClick={() => setShowVars(false)}>×</button>
          </div>
          {Object.entries(varDraft).map(([key, value], idx) => (
            <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <input
                value={key}
                onChange={(e) => {
                  const next = { ...varDraft };
                  const old = Object.keys(varDraft)[idx];
                  delete next[old];
                  next[e.target.value] = value;
                  setVarDraft(next);
                }}
                placeholder="名称"
                style={{ flex: 1 }}
              />
              <input
                value={value}
                onChange={(e) => setVarDraft({ ...varDraft, [key]: e.target.value })}
                placeholder="值"
                style={{ flex: 2 }}
              />
              <button onClick={() => {
                const next = { ...varDraft };
                delete next[key];
                setVarDraft(next);
              }}>删除</button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setVarDraft({ ...varDraft, '': '' })}>+ 添加</button>
            <button onClick={saveVars}>保存</button>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 12 }}>
        {activeChat.messages.length === 0 && (
          <p style={{ textAlign: 'center', color: '#888', marginTop: 40 }}>开始对话...</p>
        )}
        {activeChat.messages.map((msg) => (
          <div key={msg.id} style={{ marginBottom: 16 }}>
            {editingId === msg.id ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  style={{ flex: 1 }}
                  onKeyDown={(e) => e.key === 'Enter' && confirmEdit()}
                />
                <button onClick={confirmEdit}>重新生成</button>
                <button onClick={() => setEditingId(null)}>取消</button>
              </div>
            ) : (
              <>
                <div style={{
                  padding: '10px 14px',
                  background: msg.role === 'user' ? 'var(--bg-card)' : 'var(--bg-secondary)',
                  borderRadius: 8,
                  whiteSpace: 'pre-wrap',
                  fontSize: 14,
                  lineHeight: 1.6,
                }}>
                  {msg.content}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, fontSize: 12 }}>
                  <span style={{ color: '#888' }}>
                    {msg.role} · {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                  {msg.role === 'user' && (
                    <button
                      onClick={() => startEdit(msg)}
                      style={{ fontSize: 11, padding: '1px 6px' }}
                    >
                      编辑并重新生成
                    </button>
                  )}
                  <button
                    onClick={() => rollbackTo(msg.id)}
                    style={{ fontSize: 11, padding: '1px 6px' }}
                  >
                    删除后续
                  </button>
                  {msg.parsed && (
                    <span style={{ color: '#2c8' }}>变量: {JSON.stringify(msg.parsed.varsCommands?.merge)}</span>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="输入消息..."
          style={{ flex: 1 }}
        />
        <button onClick={handleSend} style={{ padding: '8px 24px' }}>
          发送
        </button>
      </div>
    </div>
  );
}
