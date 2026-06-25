import { useState, useEffect } from 'react';
import { useSillytavern } from '../../hooks/useSillytavern';
import { BUILTIN_PLUGINS } from '../../sillytavern/plugin-system';
import { savePluginConfig } from '../../sillytavern/database';
import type { PluginConfig } from '../../sillytavern/types';

const PLUGIN_HELP: Record<string, string> = {
  'signal-tracker': '追踪主角的信号暴露度。被动积累：每次 AI 回复后 +0.3。主动检测：当你的输入包含灵力/法术/神识等关键词时额外 +2。信号暴露度满 10 意味着各势力已锁定你的位置。',
  'auto-continue': 'AI 回复后，如果没输出 <option> 标签，自动发送 [继续] 推动叙事。最多连续 3 次，一旦出现选项或空回复就停止。适合探索/赶路等没有选项的场景。',
  'spirit-recovery': '非战斗状态下每次 AI 回复恢复灵力 +1%，上限不超过安全调用占比的 2 倍。模拟丹田被动吸收以太的缓慢恢复过程。',
  'language-progress': '每次对话交流后缓慢提升语言掌握度：听力 +0.5%、口语 +0.3%、识字 +0.1%。上限 100%。',
  'weather-cycle': '根据当前时间（清晨/正午/黄昏/深夜）概率轮换天气，同时微调温度。30% 概率触发天气变化，模拟自然天气更替。',
};

export function PluginPanelModal({ onClose }: { onClose: () => void }) {
  const st = useSillytavern();
  const [localPlugins, setLocalPlugins] = useState<PluginConfig[]>([]);

  useEffect(() => {
    const pm = st.pluginManager?.();
    setLocalPlugins(pm?.configs ?? []);
  }, [st.pluginManager]);

  const handleToggle = async (pluginId: string) => {
    const pm = st.pluginManager?.();
    if (!pm) return;

    const config = pm.configs.find((c) => c.id === pluginId);
    if (!config) return;

    const updated = { ...config, enabled: !config.enabled, updatedAt: Date.now() };
    await savePluginConfig(updated);
    await pm.reload();
    setLocalPlugins([...pm.configs]);
  };

  const handleRefresh = async () => {
    const pm = st.pluginManager?.();
    if (pm) {
      await pm.reload();
      setLocalPlugins([...pm.configs]);
    }
  };

  const displayPlugins = localPlugins.length > 0 ? localPlugins : BUILTIN_PLUGINS;

  return (
    <div className="st-modal-overlay" onClick={onClose}>
      <div className="st-modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
        <div className="st-modal-header">
          <h2>🔌 插件管理</h2>
          <button className="st-close-btn" onClick={onClose}>✕</button>
        </div>

        <div style={{ padding: '8px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>
              {displayPlugins.filter((p) => p.enabled).length}/{displayPlugins.length} 个已启用
            </span>
            <button onClick={handleRefresh} style={{ fontSize: 12 }}>🔄 刷新</button>
          </div>

          {displayPlugins.map((plugin) => {
            const helpText = PLUGIN_HELP[plugin.id] ?? plugin.description ?? '';
            return (
              <div
                key={plugin.id}
                style={{
                  padding: '12px 14px',
                  marginBottom: 8,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: plugin.enabled ? 'var(--bg-card)' : 'transparent',
                  opacity: plugin.enabled ? 1 : 0.6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong>{plugin.name}</strong>
                    <span style={{ fontSize: 11, color: 'var(--ink-dim)', marginLeft: 8 }}>
                      v{plugin.version}
                    </span>
                  </div>
                  <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={plugin.enabled}
                      onChange={() => handleToggle(plugin.id)}
                    />
                    {plugin.enabled ? '已启用' : '已禁用'}
                  </label>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-dim)', marginTop: 6, lineHeight: 1.6 }}>
                  {helpText}
                </div>
                {/* Hook info */}
                <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {Object.entries(plugin.hooks).map(([hook, hc]) => (
                    <span
                      key={hook}
                      style={{
                        fontSize: 10,
                        padding: '1px 6px',
                        borderRadius: 3,
                        background: hc.enabled ? 'rgba(100,180,100,0.15)' : 'rgba(128,128,128,0.1)',
                        color: hc.enabled ? 'var(--emerald)' : 'var(--ink-dim)',
                      }}
                    >
                      {hook}
                    </span>
                  ))}
                  {Object.keys(plugin.hooks).length === 0 && (
                    <span style={{ fontSize: 10, color: 'var(--ink-dim)' }}>无钩子</span>
                  )}
                </div>
              </div>
            );
          })}

          <div style={{ marginTop: 16, padding: 10, background: 'var(--bg-card)', borderRadius: 4, fontSize: 12, color: 'var(--ink-dim)', lineHeight: 1.6 }}>
            <strong style={{ color: 'var(--ink)' }}>💡 关于插件系统</strong><br />
            插件基于钩子机制工作。每个插件在不同阶段（preSend, postApply, postPersist 等）注入逻辑。<br />
            当前为 <b>内置插件</b> 模式——所有插件逻辑已编译在代码中，这里只控制启用/禁用。<br />
            未来版本将支持自定义插件配置。
          </div>
        </div>
      </div>
    </div>
  );
}
