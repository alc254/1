import { useState } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';
import type { MvuScript, MvuRule, MvuTrigger, MvuAction } from '../../sillytavern/types';

const EMPTY_RULE: MvuRule = {
  id: '',
  when: 'on_response',
  action: 'set',
  target: '',
  comment: '',
};

function makeNewScript(): MvuScript {
  return {
    id: '',
    name: '',
    rules: [],
    enabled: true,
    scope: 'global',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

const TRIGGER_LABELS: Record<MvuTrigger, string> = {
  on_response: 'AI 回复后',
  on_send: '玩家发送消息后',
  variable_changed: '变量改变时',
  message_contains: '消息包含关键词时',
  interval: '定时触发',
};

const ACTION_LABELS: Record<MvuAction, string> = {
  set: '设置',
  inc: '增加',
  dec: '减少',
  merge: '合并',
  push: '追加',
  toggle: '切换',
};

export function MvuEditorModal({ onClose }: { onClose: () => void }) {
  const st = useSillytavern();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [newName, setNewName] = useState('');

  const editingScript = editingId ? st.mvuScripts.find((s) => s.id === editingId) ?? null : null;

  const handleEdit = (script: MvuScript) => {
    setEditingId(script.id);
    setJsonText(JSON.stringify(script, null, 2));
    setJsonError('');
  };

  const handleSave = async () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed.id || !parsed.name || !Array.isArray(parsed.rules)) {
        setJsonError('脚本必须有 id, name 和 rules 数组');
        return;
      }
      parsed.updatedAt = Date.now();
      if (editingScript) {
        await st.updateMvuScript(parsed);
      } else {
        await st.addMvuScript(parsed);
      }
      setEditingId(null);
      setJsonText('');
      setJsonError('');
    } catch (e) {
      setJsonError('JSON 格式错误: ' + (e as Error).message);
    }
  };

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    const script = makeNewScript();
    script.id = crypto.randomUUID();
    script.name = name;
    script.createdAt = Date.now();
    script.updatedAt = Date.now();
    await st.addMvuScript(script);
    setNewName('');
    handleEdit(script);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除此 MVU 脚本？')) return;
    await st.removeMvuScript(id);
    if (editingId === id) {
      setEditingId(null);
      setJsonText('');
    }
  };

  return (
    <div className="st-modal-overlay" onClick={onClose}>
      <div className="st-modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
        <div className="st-modal-header">
          <h2>⚡ MVU 脚本引擎</h2>
          <button className="st-close-btn" onClick={onClose}>✕</button>
        </div>

        <div style={{ display: 'flex', gap: 16, minHeight: 400 }}>
          {/* Left: script list */}
          <div style={{ width: 200, borderRight: '1px solid var(--border)', paddingRight: 12 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="新脚本名称…"
                style={{ flex: 1, fontSize: 12 }}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
              <button onClick={handleCreate} disabled={!newName.trim()} style={{ fontSize: 12 }}>+</button>
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-dim)', marginBottom: 8 }}>
              {st.mvuScripts.length} 个脚本
            </div>
            {st.mvuScripts.map((s) => (
              <div
                key={s.id}
                style={{
                  padding: '6px 8px',
                  marginBottom: 4,
                  borderRadius: 4,
                  cursor: 'pointer',
                  background: editingId === s.id ? 'var(--bg-hover)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 13,
                }}
                onClick={() => handleEdit(s)}
              >
                <span style={{ opacity: s.enabled ? 1 : 0.4 }}>{s.name}</span>
                <span style={{ fontSize: 10, color: 'var(--ink-dim)' }}>
                  {s.rules.length} 规则 · {s.scope === 'global' ? '全局' : '当前'}
                </span>
              </div>
            ))}
          </div>

          {/* Right: editor */}
          <div style={{ flex: 1 }}>
            {editingScript ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <button
                    onClick={() => st.toggleMvuScript(editingScript.id)}
                    style={{ fontSize: 12 }}
                  >
                    {editingScript.enabled ? '✅ 已启用' : '⏸ 已禁用'}
                  </button>
                  <span style={{ flex: 1, fontWeight: 'bold' }}>{editingScript.name}</span>
                  <button onClick={() => handleDelete(editingScript.id)} style={{ color: 'var(--ruby)', fontSize: 12 }}>
                    🗑 删除
                  </button>
                </div>
                <textarea
                  value={jsonText}
                  onChange={(e) => { setJsonText(e.target.value); setJsonError(''); }}
                  style={{
                    width: '100%',
                    height: 280,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    resize: 'vertical',
                  }}
                />
                {jsonError && (
                  <div style={{ color: 'var(--ruby)', fontSize: 12, marginTop: 4 }}>{jsonError}</div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button onClick={handleSave}>💾 保存</button>
                  <button onClick={() => { setEditingId(null); setJsonText(''); setJsonError(''); }}>取消</button>
                </div>
              </>
            ) : (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--ink-dim)', lineHeight: 1.8 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>⚡</div>
                <div>选择一个脚本编辑，或新建一个</div>
                <div style={{ fontSize: 12, marginTop: 16, textAlign: 'left', lineHeight: 1.6 }}>
                  <p style={{ fontWeight: 'bold', color: 'var(--ink)' }}>MVU 规则格式：</p>
                  <pre style={{ fontSize: 11, background: 'var(--bg-card)', padding: 8, borderRadius: 4 }}>
{`{
  "when": "on_response",
  "action": "inc",
  "target": "信号暴露度",
  "payload": 0.3
}`}
                  </pre>
                  <p style={{ marginTop: 8 }}>
                    <b>触发时机 (when)：</b> {Object.entries(TRIGGER_LABELS).map(([k, v]) => `${k}=${v}`).join(', ')}
                  </p>
                  <p>
                    <b>动作 (action)：</b> {Object.entries(ACTION_LABELS).map(([k, v]) => `${k}=${v}`).join(', ')}
                  </p>
                  <p>
                    <b>目标 (target)：</b> 变量名，支持点号路径（如 "语言.听力"）
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
