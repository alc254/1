import { useState, useEffect, useMemo } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';
import type { Persona } from '../../sillytavern/types';

export function PersonaModal({ onClose }: { onClose: () => void }) {
  const {
    personas,
    activePersona,
    addPersona,
    updatePersona,
    removePersona,
    setActivePersona,
    settings,
  } = useSillytavern();

  const [selectedId, setSelectedId] = useState<string | null>(
    activePersona?.id ?? personas[0]?.id ?? null,
  );
  const [draftName, setDraftName] = useState('');
  const [draftDescription, setDraftDescription] = useState('');

  const selectedPersona = useMemo(
    () => personas.find((p) => p.id === selectedId) ?? null,
    [personas, selectedId],
  );

  // Populate draft fields when selected persona changes
  useEffect(() => {
    if (selectedPersona) {
      setDraftName(selectedPersona.name);
      setDraftDescription(selectedPersona.description);
    } else {
      setDraftName('');
      setDraftDescription('');
    }
  }, [selectedPersona?.id]);

  const dirty = useMemo(() => {
    if (!selectedPersona) return false;
    return (
      draftName !== selectedPersona.name ||
      draftDescription !== selectedPersona.description
    );
  }, [draftName, draftDescription, selectedPersona]);

  const handleCreate = async () => {
    const name = draftName.trim() || '新角色';
    const persona: Persona = {
      id: crypto.randomUUID(),
      name,
      description: draftDescription.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await addPersona(persona);
    setSelectedId(persona.id);
  };

  const handleSave = async () => {
    if (!selectedPersona) return;
    const updated: Persona = {
      ...selectedPersona,
      name: draftName.trim() || selectedPersona.name,
      description: draftDescription.trim(),
      updatedAt: Date.now(),
    };
    await updatePersona(updated);
  };

  const handleDelete = async () => {
    if (!selectedPersona) return;
    if (!confirm(`确定删除角色 "${selectedPersona.name}"？`)) return;
    await removePersona(selectedPersona.id);
    const remaining = personas.filter((p) => p.id !== selectedPersona.id);
    const next = remaining[0] ?? null;
    setSelectedId(next?.id ?? null);
  };

  const handleSelect = (id: string) => {
    if (dirty && !confirm('当前角色有未保存修改，确定切换？')) return;
    setSelectedId(id);
  };

  const activePersonaId = settings?.activePersonaId ?? null;
  const isActive = selectedPersona?.id != null && selectedPersona.id === activePersonaId;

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
          width: 'min(900px, 95vw)',
          height: '85vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 6,
          overflow: 'hidden',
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
          }}
        >
          <strong>角色管理</strong>
          {selectedPersona && (
            <>
              <button
                onClick={handleSave}
                disabled={!dirty}
                style={{
                  padding: '6px 14px',
                  background: dirty ? '#2c8' : '#bbb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: dirty ? 'pointer' : 'not-allowed',
                }}
              >
                保存
              </button>
              <button
                onClick={() => setActivePersona(isActive ? null : selectedPersona.id)}
                style={{
                  padding: '6px 12px',
                  background: isActive ? '#e0e0e0' : '#1976d2',
                  color: isActive ? '#333' : '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                {isActive ? '取消激活' : '设为激活'}
              </button>
              <button
                onClick={handleDelete}
                style={{ padding: '6px 12px', color: '#c00', border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                删除
              </button>
            </>
          )}
          <span style={{ flex: 1 }} />
          <button onClick={onClose}>×</button>
        </header>

        {/* Body: left list + right editor */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left panel: persona list */}
          <aside
            style={{
              width: 200,
              borderRight: '1px solid #eee',
              overflowY: 'auto',
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <button
              onClick={handleCreate}
              style={{
                padding: '8px 12px',
                background: '#f0f0f0',
                border: '1px dashed #aaa',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 13,
                color: '#555',
              }}
            >
              + 新建
            </button>

            {personas.map((p) => (
              <div
                key={p.id}
                onClick={() => handleSelect(p.id)}
                style={{
                  padding: '8px 10px',
                  cursor: 'pointer',
                  background: p.id === selectedId ? '#e6f0ff' : 'transparent',
                  borderRadius: 4,
                  border: p.id === selectedId ? '1px solid #90caf9' : '1px solid transparent',
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activePersonaId === p.id ? '★ ' : ''}
                  {p.name}
                </div>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
                  {new Date(p.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))}

            {personas.length === 0 && (
              <div style={{ textAlign: 'center', color: '#888', padding: 24, fontSize: 13 }}>
                暂无角色
              </div>
            )}
          </aside>

          {/* Right panel: editor */}
          <main style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {!selectedPersona ? (
              <div style={{ textAlign: 'center', color: '#888', padding: 60 }}>
                选择左侧角色或新建一个
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Name */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>名称</span>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 4, border: '1px solid #ccc', fontSize: 14 }}
                    placeholder="角色名称"
                  />
                </label>

                {/* Description */}
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#555' }}>描述</span>
                  <textarea
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    style={{
                      flex: 1,
                      minHeight: 200,
                      padding: '8px 10px',
                      borderRadius: 4,
                      border: '1px solid #ccc',
                      fontSize: 14,
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      lineHeight: 1.6,
                    }}
                    placeholder="角色的描述信息..."
                  />
                </label>

                {/* Meta info */}
                <div style={{ fontSize: 12, color: '#aaa' }}>
                  创建于 {new Date(selectedPersona.createdAt).toLocaleString()}
                  {' · '}
                  更新于 {new Date(selectedPersona.updatedAt).toLocaleString()}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
