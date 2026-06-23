import { useState, useMemo, useRef } from 'react';
import type { CharacterCard } from '../../sillytavern/types';
import { parseCharacterPng, parseCharacterJson, fileToDataUrl } from '../../sillytavern/character';
import { useSillytavern } from '../../hooks/useSillytavern';

function tagString(arr: string[]): string {
  return arr.join(', ');
}

function parseTags(str: string): string[] {
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function CharacterModal({ onClose }: { onClose: () => void }) {
  const {
    characters,
    activeCharacter,
    addCharacter,
    updateCharacter,
    removeCharacter,
    setActiveCharacter,
    showToast,
  } = useSillytavern();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CharacterCard | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const jsonRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => characters.find((c) => c.id === selectedId) ?? null,
    [characters, selectedId],
  );

  const dirty = useMemo(() => {
    if (!draft || !selected) return false;
    const orig = selected;
    return (
      draft.name !== orig.name ||
      draft.description !== orig.description ||
      draft.personality !== orig.personality ||
      draft.scenario !== orig.scenario ||
      draft.firstMessage !== orig.firstMessage ||
      tagString(draft.tags) !== tagString(orig.tags) ||
      draft.avatar !== orig.avatar
    );
  }, [draft, selected]);

  const handleSelect = (id: string) => {
    if (dirty && !confirm('放弃未保存的修改?')) return;
    const card = characters.find((c) => c.id === id);
    setSelectedId(id);
    setDraft(card ? { ...card } : null);
  };

  const handleImportPng = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const result = await parseCharacterPng(file);
      let avatar: string | undefined;
      try {
        avatar = await fileToDataUrl(file);
      } catch {
        // avatar is optional
      }
      const card: CharacterCard = {
        id: crypto.randomUUID(),
        ...result.card,
        avatar,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addCharacter(card);
      setSelectedId(card.id);
      setDraft({ ...card });
      showToast(`已导入: ${card.name} (${card.specVersion})`);
    } catch (err) {
      showToast('导入失败: ' + (err as Error).message);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      let parsed = json;
      // If single top-level key maps to a character object (common SillyTavern format)
      const keys = Object.keys(json);
      if (keys.length === 1 && typeof json[keys[0]] === 'object' && json[keys[0]].name) {
        parsed = json[keys[0]];
      }
      const result = await parseCharacterJson(parsed);
      const card: CharacterCard = {
        id: crypto.randomUUID(),
        ...result.card,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addCharacter(card);
      setSelectedId(card.id);
      setDraft({ ...card });
      showToast(`已导入: ${card.name} (${card.specVersion})`);
    } catch (err) {
      showToast('导入失败: ' + (err as Error).message);
    } finally {
      setImporting(false);
      if (jsonRef.current) jsonRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    try {
      await updateCharacter({
        ...draft,
        tags: parseTags(tagString(draft.tags)),
      });
      showToast('已保存');
    } catch (err) {
      showToast('保存失败: ' + (err as Error).message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定删除角色 "${name}"? 此操作不可撤销。`)) return;
    try {
      await removeCharacter(id);
      if (selectedId === id) {
        setSelectedId(null);
        setDraft(null);
      }
      showToast('已删除');
    } catch (err) {
      showToast('删除失败: ' + (err as Error).message);
    }
  };

  const handleSetActive = async (id: string) => {
    try {
      await setActiveCharacter(id);
      showToast('已设为当前角色');
    } catch (err) {
      showToast('操作失败: ' + (err as Error).message);
    }
  };

  const handleNew = () => {
    if (dirty && !confirm('放弃未保存的修改?')) return;
    const card: CharacterCard = {
      id: crypto.randomUUID(),
      name: '新角色',
      description: '',
      personality: '',
      scenario: '',
      firstMessage: '',
      alternativeGreetings: [],
      creatorNotes: '',
      tags: [],
      avatar: undefined,
      specVersion: 'v3',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    addCharacter(card);
    setSelectedId(card.id);
    setDraft({ ...card });
  };

  const activeId = activeCharacter?.id ?? null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.5)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          width: 'min(1100px, 95vw)',
          height: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 6,
          overflow: 'hidden',
          color: '#222',
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #eee',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <strong>角色卡管理</strong>
          <button
            onClick={handleNew}
            style={{
              padding: '6px 12px',
              background: '#f0f0f0',
              border: '1px solid #ccc',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            + 新建
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            style={{
              padding: '6px 12px',
              background: importing ? '#eee' : '#e8f0fe',
              border: '1px solid #aac',
              borderRadius: 4,
              cursor: importing ? 'not-allowed' : 'pointer',
              fontSize: 13,
            }}
          >
            {importing ? '导入中...' : '导入 PNG'}
          </button>
          <button
            onClick={() => jsonRef.current?.click()}
            disabled={importing}
            style={{
              padding: '6px 12px',
              background: importing ? '#eee' : '#e8f0fe',
              border: '1px solid #aac',
              borderRadius: 4,
              cursor: importing ? 'not-allowed' : 'pointer',
              fontSize: 13,
            }}
          >
            导入 JSON
          </button>
          <div style={{ flex: 1 }} />
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: 20,
              cursor: 'pointer',
              lineHeight: 1,
              color: '#666',
            }}
          >
            x
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".png"
            style={{ display: 'none' }}
            onChange={handleImportPng}
          />
          <input
            ref={jsonRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleImportJson}
          />
        </header>

        {/* Body: list + editor */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Character list sidebar */}
          <aside
            style={{
              width: 260,
              borderRight: '1px solid #eee',
              overflowY: 'auto',
              padding: 8,
              flexShrink: 0,
            }}
          >
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {characters.map((c) => (
                <li
                  key={c.id}
                  onClick={() => handleSelect(c.id)}
                  style={{
                    padding: '8px 10px',
                    cursor: 'pointer',
                    background: c.id === selectedId ? '#e6f0ff' : 'transparent',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    marginBottom: 2,
                  }}
                >
                  {/* Avatar thumbnail */}
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 4,
                      background: c.avatar ? 'transparent' : '#ddd',
                      flexShrink: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {c.avatar ? (
                      <img
                        src={c.avatar}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: 14, color: '#999' }}>?</span>
                    )}
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div
                      style={{
                        fontWeight: c.id === activeId ? 700 : 400,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {c.id === activeId && (
                        <span style={{ color: '#f0a020', fontSize: 14 }}>*</span>
                      )}
                      {c.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#888' }}>
                      {c.specVersion} | {c.tags.length} 标签
                    </div>
                  </div>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDelete(c.id, c.name);
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#c00',
                      cursor: 'pointer',
                      fontSize: 16,
                      flexShrink: 0,
                      lineHeight: 1,
                    }}
                    title="删除"
                  >
                    x
                  </button>
                </li>
              ))}
            </ul>
            {characters.length === 0 && (
              <div style={{ textAlign: 'center', color: '#888', padding: 24, fontSize: 13 }}>
                暂无角色,点击上方按钮导入或新建
              </div>
            )}
          </aside>

          {/* Editor pane */}
          <main style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {selected && draft ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%' }}>
                {/* Action bar */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    onClick={handleSave}
                    disabled={!dirty}
                    style={{
                      padding: '6px 16px',
                      background: dirty ? '#2c8' : '#bbb',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      cursor: dirty ? 'pointer' : 'not-allowed',
                      fontSize: 13,
                    }}
                  >
                    保存
                  </button>
                  <button
                    onClick={() => handleSetActive(draft.id)}
                    style={{
                      padding: '6px 16px',
                      background: activeId === draft.id ? '#f0a020' : '#f8f8f8',
                      border: `1px solid ${activeId === draft.id ? '#d09010' : '#ccc'}`,
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 13,
                      color: activeId === draft.id ? '#fff' : '#333',
                    }}
                  >
                    {activeId === draft.id ? '* 当前角色' : '设为当前角色'}
                  </button>
                  <button
                    onClick={() => handleDelete(draft.id, draft.name)}
                    style={{
                      padding: '6px 16px',
                      background: '#fff',
                      border: '1px solid #c00',
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 13,
                      color: '#c00',
                    }}
                  >
                    删除
                  </button>
                  <span style={{ fontSize: 12, color: '#888' }}>
                    {draft.specVersion} | {draft.tags.length} 标签
                  </span>
                </div>

                {/* Avatar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 6,
                      background: draft.avatar ? 'transparent' : '#eee',
                      overflow: 'hidden',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {draft.avatar ? (
                      <img
                        src={draft.avatar}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ color: '#aaa' }}>无头像</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#888' }}>
                    头像通过导入 PNG 角色卡时自动提取
                  </div>
                </div>

                {/* Name */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>名称</span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 14,
                    }}
                  />
                </label>

                {/* Description */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>描述</span>
                  <textarea
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, description: e.target.value } : prev))
                    }
                    rows={4}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 13,
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />
                </label>

                {/* Personality */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>性格</span>
                  <textarea
                    value={draft.personality}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, personality: e.target.value } : prev))
                    }
                    rows={4}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 13,
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />
                </label>

                {/* Scenario */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>场景</span>
                  <textarea
                    value={draft.scenario}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, scenario: e.target.value } : prev))
                    }
                    rows={3}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 13,
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />
                </label>

                {/* First Message */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>首次消息</span>
                  <textarea
                    value={draft.firstMessage}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, firstMessage: e.target.value } : prev))
                    }
                    rows={4}
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 13,
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                  />
                </label>

                {/* Tags */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>
                    标签 (逗号分隔)
                  </span>
                  <input
                    type="text"
                    value={tagString(draft.tags)}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, tags: parseTags(e.target.value) } : prev,
                      )
                    }
                    placeholder="roleplay, fantasy, female"
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #ddd',
                      borderRadius: 4,
                      fontSize: 13,
                    }}
                  />
                </label>
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: '#888', padding: 60, fontSize: 14 }}>
                选择左侧角色或导入/新建一个角色卡
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
