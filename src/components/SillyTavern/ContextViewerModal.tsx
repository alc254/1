import { useState, useMemo } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';
import { estimateTokens } from '../../sillytavern/character';

export function ContextViewerModal({ onClose }: { onClose: () => void }) {
  const { buildContext } = useSillytavern();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  const { messages, systemPrompt, matchedEntries } = buildContext ?? {
    messages: [],
    systemPrompt: '',
    matchedEntries: [],
  };

  const totalTokens = useMemo(() => {
    let tokens = 0;
    if (systemPrompt) tokens += estimateTokens(systemPrompt);
    for (const m of messages) tokens += estimateTokens(m.content);
    return tokens;
  }, [messages, systemPrompt]);

  const toggle = (idx: number) => {
    setExpandedIdx((prev) => (prev === idx ? null : idx));
  };

  const roleBadgeColor = (role: string) => {
    switch (role) {
      case 'system':
        return { bg: '#e8f0fe', text: '#1967d2' };
      case 'user':
        return { bg: '#e6f4ea', text: '#137333' };
      case 'assistant':
        return { bg: '#fce8e6', text: '#c5221f' };
      default:
        return { bg: '#f1f3f4', text: '#5f6368' };
    }
  };

  const roleLabel = (role: string) => {
    switch (role) {
      case 'system':
        return '系统';
      case 'user':
        return '用户';
      case 'assistant':
        return 'AI';
      default:
        return role;
    }
  };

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
          width: 'min(720px, 95vw)',
          maxHeight: '85vh',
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
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <strong style={{ color: '#222' }}>上下文预览</strong>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 20,
              lineHeight: 1,
              cursor: 'pointer',
              color: '#666',
              padding: '0 4px',
            }}
          >
            ×
          </button>
        </header>

        {/* Summary bar */}
        <div
          style={{
            padding: '10px 16px',
            background: '#f8f9fa',
            borderBottom: '1px solid #eee',
            display: 'flex',
            gap: 20,
            fontSize: 13,
            color: '#555',
          }}
        >
          <span>
            消息总数: <strong>{messages.length}</strong>
          </span>
          <span>
            预估 Token: <strong>{totalTokens}</strong>
          </span>
          {systemPrompt && (
            <span>
              系统提示词: <strong>{estimateTokens(systemPrompt)} tokens</strong>
            </span>
          )}
          {matchedEntries.length > 0 && (
            <span>
              世界书匹配: <strong>{matchedEntries.length} 条</strong>
            </span>
          )}
        </div>

        {/* Content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 0 }}>
          {!buildContext ? (
            <div style={{ padding: 60, textAlign: 'center', color: '#888' }}>
              请先创建或选择一个对话
            </div>
          ) : messages.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center', color: '#888' }}>
              暂无上下文消息
            </div>
          ) : (
            <div>
              {/* System prompt section */}
              {systemPrompt && (
                <MessageRow
                  idx={-1}
                  label="系统提示词 (完整)"
                  role="system"
                  content={systemPrompt}
                  expanded={expandedIdx === -1}
                  onToggle={() => toggle(-1)}
                />
              )}

              {/* Messages */}
              {messages.map((msg, i) => (
                <MessageRow
                  key={i}
                  idx={i}
                  label={roleLabel(msg.role)}
                  role={msg.role}
                  content={msg.content}
                  expanded={expandedIdx === i}
                  onToggle={() => toggle(i)}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function MessageRow({
  idx,
  label,
  role,
  content,
  expanded,
  onToggle,
}: {
  idx: number;
  label: string;
  role: string;
  content: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const tokens = estimateTokens(content);
  const colors = roleBadgeColor(role);
  const preview = content.length > 200 && !expanded ? content.slice(0, 200) + '…' : content;

  return (
    <div
      onClick={onToggle}
      style={{
        borderBottom: '1px solid #f0f0f0',
        cursor: 'pointer',
        transition: 'background 0.15s',
        background: expanded ? '#fafafa' : 'transparent',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 16px',
        }}
      >
        {/* Expand arrow */}
        <span
          style={{
            display: 'inline-block',
            transition: 'transform 0.15s',
            transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
            fontSize: 12,
            color: '#999',
            width: 16,
            textAlign: 'center',
          }}
        >
          ▶
        </span>

        {/* Role badge */}
        <span
          style={{
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: 10,
            fontSize: 11,
            fontWeight: 600,
            background: colors.bg,
            color: colors.text,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>

        {/* Token count */}
        <span
          style={{
            fontSize: 11,
            color: '#999',
            whiteSpace: 'nowrap',
          }}
        >
          ~{tokens} tokens
        </span>

        {/* Content preview */}
        <span
          style={{
            flex: 1,
            fontSize: 12,
            color: '#666',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
        >
          {expanded ? '' : content.slice(0, 80).replace(/\n/g, ' ')}
        </span>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div
          style={{
            padding: '10px 16px 14px 44px',
            fontSize: 13,
            lineHeight: 1.65,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            color: '#333',
            fontFamily: 'var(--font-mono)',
            maxHeight: 360,
            overflowY: 'auto',
            background: '#fdfdfd',
            borderTop: '1px solid #f5f5f5',
          }}
        >
          {content || <span style={{ color: '#bbb', fontStyle: 'italic' }}>(空)</span>}
        </div>
      )}
    </div>
  );
}

function roleBadgeColor(role: string) {
  switch (role) {
    case 'system':
      return { bg: '#e8f0fe', text: '#1967d2' };
    case 'user':
      return { bg: '#e6f4ea', text: '#137333' };
    case 'assistant':
      return { bg: '#fce8e6', text: '#c5221f' };
    default:
      return { bg: '#f1f3f4', text: '#5f6368' };
  }
}
