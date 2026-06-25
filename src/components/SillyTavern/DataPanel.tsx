import { useState } from 'react';
import type { AppSettings, ChatPreset, CharacterCard, Persona, Lorebook } from '../../sillytavern/types';

export interface DataPanelProps {
  settings: AppSettings | null;
  activeCharacter: CharacterCard | null;
  activePersona: Persona | null;
  activePreset: ChatPreset | null;
  lorebooks: Lorebook[];
  contextTokens: number;
  messageCount: number;
  variableCount: number;
  isStreaming: boolean;
  chatName?: string;
}

export function DataPanel({
  settings,
  activeCharacter,
  activePersona,
  activePreset,
  lorebooks,
  contextTokens,
  messageCount,
  variableCount,
  isStreaming,
  chatName,
}: DataPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'context' | 'api' | 'lorebooks' | 'stats'>('context');
  const [tertiary, setTertiary] = useState<'authorNote' | 'tags' | null>(null);

  const activeLorebooks = lorebooks.filter((l) => settings?.activeLorebookIds?.includes(l.id) ?? false);
  const hasApiKey = !!(settings?.api?.apiKey && settings.api.apiKey.trim().length > 0);
  const apiMode = settings?.apiMode ?? 'single';

  return (
    <div className="st-statusbar">
      {/* ═══ Primary Row 1 ═══ */}
      <div className="st-statusbar-row">
        <span className="st-statusbar-item">
          <span className="st-statusbar-icon">👤</span>
          <span className="st-statusbar-label">角色</span>
          <span className={`st-statusbar-value${activeCharacter ? '' : ' muted'}`}>
            {activeCharacter?.name ?? '未选择'}
          </span>
        </span>
        <span className="st-statusbar-item">
          <span className="st-statusbar-icon">🎭</span>
          <span className="st-statusbar-label">人设</span>
          <span className={`st-statusbar-value${activePersona ? '' : ' muted'}`}>
            {activePersona?.name ?? '未选择'}
          </span>
        </span>
        <span className="st-statusbar-item" style={{ marginLeft: 'auto' }}>
          <span className="st-statusbar-icon">✦</span>
          <span className="st-statusbar-label">预设</span>
          <span className={`st-statusbar-value${activePreset ? '' : ' muted'}`}>
            {activePreset?.name ?? '默认'}
          </span>
        </span>
        {settings?.uiMode === 'game' && (
          <span className="st-statusbar-item">
            <span className="st-statusbar-icon">📊</span>
            <span className="st-statusbar-label">变量</span>
            <span className="st-statusbar-value">{variableCount}</span>
          </span>
        )}
      </div>

      {/* ═══ Primary Row 2 ═══ */}
      <div className="st-statusbar-row">
        <span className="st-statusbar-item">
          <span className="st-statusbar-icon">📖</span>
          <span className="st-statusbar-label">世界书</span>
          <span className="st-statusbar-value">
            {activeLorebooks.length}/{lorebooks.length}
          </span>
        </span>
        <span className="st-statusbar-item">
          <span className="st-statusbar-icon">📋</span>
          <span className="st-statusbar-label">上下文</span>
          <span className="st-statusbar-value">{contextTokens.toLocaleString()} tokens</span>
        </span>
        <span className="st-statusbar-item" style={{ marginLeft: 'auto' }}>
          <span className="st-statusbar-icon">💬</span>
          <span className="st-statusbar-label">消息</span>
          <span className="st-statusbar-value">{messageCount}</span>
        </span>
        <span className="st-statusbar-item">
          <span className="st-statusbar-icon">🔌</span>
          <span className="st-statusbar-label">API</span>
          <span
            className="st-statusbar-value"
            style={{ color: hasApiKey ? 'var(--success)' : 'var(--danger)' }}
          >
            {hasApiKey ? '已配置' : '未配置密钥'}
          </span>
          {isStreaming && (
            <span className="st-statusbar-badge" style={{ marginLeft: 4, fontSize: 10, color: 'var(--accent)' }}>
              流式输出中…
            </span>
          )}
        </span>
      </div>

      {/* ═══ Expand Toggle ═══ */}
      <button className="st-statusbar-toggle" onClick={() => setExpanded(!expanded)}>
        {expanded ? '▲ 收起面板' : '▼ 展开详情'}
      </button>

      {/* ═══ Secondary Panel ═══ */}
      {expanded && (
        <div className="st-statusbar-secondary">
          <div className="st-statusbar-tabs">
            {(['context', 'api', 'lorebooks', 'stats'] as const).map((t) => (
              <button
                key={t}
                className={`st-statusbar-tab${tab === t ? ' active' : ''}`}
                onClick={() => setTab(t)}
              >
                {{
                  context: '📋 上下文',
                  api: '⚙️ API',
                  lorebooks: '📖 世界书',
                  stats: '📊 统计',
                }[t]}
              </button>
            ))}
          </div>

          <div className="st-statusbar-content">
            {tab === 'context' && <ContextPanel settings={settings} activeLorebooks={activeLorebooks} contextTokens={contextTokens} messageCount={messageCount} />}
            {tab === 'api' && <ApiPanel settings={settings} />}
            {tab === 'lorebooks' && <LorebooksPanel lorebooks={lorebooks} activeIds={settings?.activeLorebookIds ?? []} />}
            {tab === 'stats' && <StatsPanel character={activeCharacter} persona={activePersona} preset={activePreset} messageCount={messageCount} chatName={chatName} settings={settings} />}
          </div>

          {/* ═══ Tertiary Toggles ═══ */}
          <div className="st-statusbar-tertiary-toggles">
            <button
              className={`st-statusbar-tertiary-btn${tertiary === 'authorNote' ? ' active' : ''}`}
              onClick={() => setTertiary(tertiary === 'authorNote' ? null : 'authorNote')}
            >
              📝 作者注
            </button>
            <button
              className={`st-statusbar-tertiary-btn${tertiary === 'tags' ? ' active' : ''}`}
              onClick={() => setTertiary(tertiary === 'tags' ? null : 'tags')}
            >
              🏷️ 角色标签
            </button>
          </div>

          {/* ═══ Tertiary Panel ═══ */}
          {tertiary === 'authorNote' && <AuthorNotePanel settings={settings} />}
          {tertiary === 'tags' && <TagsPanel character={activeCharacter} />}
        </div>
      )}
    </div>
  );
}

/* ═══════ Secondary Panels ═══════ */

function ContextPanel({
  settings,
  activeLorebooks,
  contextTokens,
  messageCount,
}: {
  settings: AppSettings | null;
  activeLorebooks: Lorebook[];
  contextTokens: number;
  messageCount: number;
}) {
  const totalLorebookEntries = activeLorebooks.reduce((sum, l) => sum + l.entries.length, 0);
  const noteEnabled = settings?.authorNote?.enabled ?? false;

  return (
    <div>
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">上下文概况</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">组装后 Token 数</span>
          <span className="st-statusbar-kv-val">{contextTokens.toLocaleString()}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">当前聊天消息数</span>
          <span className="st-statusbar-kv-val">{messageCount}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">UI 模式</span>
          <span className="st-statusbar-kv-val">{settings?.uiMode === 'game' ? '游戏模式' : '聊天模式'}</span>
        </div>
      </div>

      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">已激活世界书</div>
        {activeLorebooks.length === 0 ? (
          <div className="st-statusbar-empty">未激活任何世界书</div>
        ) : (
          <>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">激活数量</span>
              <span className="st-statusbar-kv-val">{activeLorebooks.length} 本</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">总条目数</span>
              <span className="st-statusbar-kv-val">{totalLorebookEntries}</span>
            </div>
            {activeLorebooks.map((l) => (
              <div className="st-statusbar-kv" key={l.id}>
                <span className="st-statusbar-kv-key">{l.name}</span>
                <span className="st-statusbar-kv-val">{l.entries.length} 条</span>
              </div>
            ))}
          </>
        )}
      </div>

      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">作者注</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">状态</span>
          <span className={`st-statusbar-kv-val${noteEnabled ? '' : ' muted'}`}>
            {noteEnabled ? '🟢 已启用' : '⚫ 已禁用'}
          </span>
        </div>
        {noteEnabled && (
          <>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">插入深度</span>
              <span className="st-statusbar-kv-val">{settings?.authorNote?.depth ?? '-'}</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">插入位置</span>
              <span className="st-statusbar-kv-val">
                {settings?.authorNote?.position === 'before_char' ? '角色描述之前' : '角色描述之后'}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ApiPanel({ settings }: { settings: AppSettings | null }) {
  const api = settings?.api;
  const hasKey = !!(api?.apiKey && api.apiKey.trim().length > 0);
  const secondaryEnabled = api?.secondary?.enabled ?? false;

  return (
    <div>
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">API 连接</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">模式</span>
          <span className="st-statusbar-kv-val">
            {settings?.apiMode === 'dual' ? '🔀 双 API 模式' : '🔗 单 API 模式'}
          </span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">API 密钥</span>
          <span className="st-statusbar-kv-val" style={{ color: hasKey ? 'var(--success)' : 'var(--danger)' }}>
            {hasKey ? '已配置' : '未配置'}
          </span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">超时</span>
          <span className="st-statusbar-kv-val">{(api?.timeout ?? 60000) / 1000}s</span>
        </div>
      </div>

      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">主 API — 故事生成</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">端点</span>
          <span className="st-statusbar-kv-val" style={{ fontSize: 11, fontFamily: 'monospace' }}>
            {api?.baseUrl || '未设置'}
          </span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">模型</span>
          <span className="st-statusbar-kv-val" style={{ fontFamily: 'monospace' }}>
            {api?.model || '-'}
          </span>
        </div>
      </div>

      {secondaryEnabled && (
        <div className="st-statusbar-section">
          <div className="st-statusbar-section-title">副 API — 变量解析</div>
          <div className="st-statusbar-kv">
            <span className="st-statusbar-kv-key">端点</span>
            <span className="st-statusbar-kv-val" style={{ fontSize: 11, fontFamily: 'monospace' }}>
              {api?.secondary?.baseUrl || '-'}
            </span>
          </div>
          <div className="st-statusbar-kv">
            <span className="st-statusbar-kv-key">模型</span>
            <span className="st-statusbar-kv-val" style={{ fontFamily: 'monospace' }}>
              {api?.secondary?.model || '-'}
            </span>
          </div>
          <div className="st-statusbar-kv">
            <span className="st-statusbar-kv-key">Temperature</span>
            <span className="st-statusbar-kv-val">{api?.secondary?.temperature ?? '-'}</span>
          </div>
          <div className="st-statusbar-kv">
            <span className="st-statusbar-kv-key">Max Tokens</span>
            <span className="st-statusbar-kv-val">{api?.secondary?.maxTokens ?? '-'}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function LorebooksPanel({
  lorebooks,
  activeIds,
}: {
  lorebooks: Lorebook[];
  activeIds: string[];
}) {
  const activeSet = new Set(activeIds);
  const totalEntries = lorebooks.reduce((sum, l) => sum + l.entries.length, 0);

  return (
    <div>
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">世界书总览</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">总数</span>
          <span className="st-statusbar-kv-val">{lorebooks.length} 本</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">激活</span>
          <span className="st-statusbar-kv-val" style={{ color: activeIds.length > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
            {activeIds.length} 本
          </span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">总条目</span>
          <span className="st-statusbar-kv-val">{totalEntries}</span>
        </div>
      </div>

      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">全部世界书</div>
        {lorebooks.length === 0 ? (
          <div className="st-statusbar-empty">未创建任何世界书</div>
        ) : (
          <ul className="st-statusbar-list">
            {lorebooks.map((l) => {
              const isActive = activeSet.has(l.id);
              return (
                <li key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    <span style={{ marginRight: 6 }}>{isActive ? '🟢' : '⚫'}</span>
                    <strong>{l.name}</strong>
                    {l.description && (
                      <span style={{ color: 'var(--text-muted)', marginLeft: 6, fontSize: 11 }}>
                        — {l.description.length > 40 ? l.description.slice(0, 40) + '…' : l.description}
                      </span>
                    )}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11, flexShrink: 0 }}>
                    {l.entries.length} 条
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatsPanel({
  character,
  persona,
  preset,
  messageCount,
  chatName,
  settings,
}: {
  character: CharacterCard | null;
  persona: Persona | null;
  preset: ChatPreset | null;
  messageCount: number;
  chatName?: string;
  settings: AppSettings | null;
}) {
  const charDescLen = character?.description?.length ?? 0;
  const charPersonLen = character?.personality?.length ?? 0;
  const personaDescLen = persona?.description?.length ?? 0;
  const presetSettingsCount = Object.keys(preset?.settings ?? {}).length;

  return (
    <div>
      {/* Character */}
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">当前角色</div>
        {character ? (
          <>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">名称</span>
              <span className="st-statusbar-kv-val">{character.name}</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">规格版本</span>
              <span className="st-statusbar-kv-val">{character.specVersion}</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">描述长度</span>
              <span className="st-statusbar-kv-val">{charDescLen.toLocaleString()} 字符</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">性格长度</span>
              <span className="st-statusbar-kv-val">{charPersonLen.toLocaleString()} 字符</span>
            </div>
          </>
        ) : (
          <div className="st-statusbar-empty">未选择角色</div>
        )}
      </div>

      {/* Persona */}
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">当前人设</div>
        {persona ? (
          <>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">名称</span>
              <span className="st-statusbar-kv-val">{persona.name}</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">描述长度</span>
              <span className="st-statusbar-kv-val">{personaDescLen.toLocaleString()} 字符</span>
            </div>
          </>
        ) : (
          <div className="st-statusbar-empty">未选择人设</div>
        )}
      </div>

      {/* Preset */}
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">当前预设</div>
        {preset ? (
          <>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">名称</span>
              <span className="st-statusbar-kv-val">{preset.name}</span>
            </div>
            <div className="st-statusbar-kv">
              <span className="st-statusbar-kv-key">配置项数</span>
              <span className="st-statusbar-kv-val">{presetSettingsCount}</span>
            </div>
          </>
        ) : (
          <div className="st-statusbar-empty">使用系统默认</div>
        )}
      </div>

      {/* Chat */}
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">聊天会话</div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">会话名称</span>
          <span className="st-statusbar-kv-val">{chatName ?? '-'}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">消息总数</span>
          <span className="st-statusbar-kv-val">{messageCount}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">用户名</span>
          <span className="st-statusbar-kv-val">{settings?.userName ?? '-'}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">AI 角色名</span>
          <span className="st-statusbar-kv-val">{settings?.characterName ?? '-'}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">Thinking 显示</span>
          <span className="st-statusbar-kv-val">{settings?.thinkingDisplay ?? '-'}</span>
        </div>
      </div>
    </div>
  );
}

/* ═══════ Tertiary Panels ═══════ */

function AuthorNotePanel({ settings }: { settings: AppSettings | null }) {
  const note = settings?.authorNote;

  if (!note?.enabled) {
    return (
      <div className="st-statusbar-tertiary">
        <div className="st-statusbar-empty">作者注未启用</div>
      </div>
    );
  }

  return (
    <div className="st-statusbar-tertiary">
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">作者注内容</div>
        <div
          style={{
            whiteSpace: 'pre-wrap',
            fontSize: 13,
            lineHeight: 1.6,
            color: 'var(--text-primary)',
            background: 'rgba(0,0,0,0.15)',
            padding: 10,
            borderRadius: 8,
            maxHeight: 200,
            overflowY: 'auto',
          }}
        >
          {note.content || '(内容为空)'}
        </div>
      </div>
      <div className="st-statusbar-section" style={{ marginTop: 8 }}>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">插入深度</span>
          <span className="st-statusbar-kv-val">{note.depth}</span>
        </div>
        <div className="st-statusbar-kv">
          <span className="st-statusbar-kv-key">插入位置</span>
          <span className="st-statusbar-kv-val">
            {note.position === 'before_char' ? '角色前' : '角色后'}
          </span>
        </div>
      </div>
    </div>
  );
}

function TagsPanel({ character }: { character: CharacterCard | null }) {
  if (!character) {
    return (
      <div className="st-statusbar-tertiary">
        <div className="st-statusbar-empty">未选择角色，无标签信息</div>
      </div>
    );
  }

  if (!character.tags || character.tags.length === 0) {
    return (
      <div className="st-statusbar-tertiary">
        <div className="st-statusbar-empty">该角色无标签</div>
      </div>
    );
  }

  return (
    <div className="st-statusbar-tertiary">
      <div className="st-statusbar-section">
        <div className="st-statusbar-section-title">角色标签</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {character.tags.map((tag) => (
            <span
              key={tag}
              style={{
                display: 'inline-block',
                padding: '2px 10px',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                borderRadius: 12,
                fontSize: 12,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
