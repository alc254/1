import { useState, useMemo } from 'react';
import { variablesToGameState } from '../../sillytavern/variables';
import type { GameState, CultivationState, EquipmentItem, RelationshipEntry, FactionEntry, LeadEntry } from '../../sillytavern/types';

/* ═══════════════════ Affinity Tier Config ═══════════════════ */
const AFFINITY_TIERS = [
  { key: 'ally', label: '同盟', range: [81, 100], cls: 'ally' },
  { key: 'trust', label: '信任', range: [61, 80], cls: 'trust' },
  { key: 'friend', label: '友善', range: [41, 60], cls: 'friend' },
  { key: 'notice', label: '留意', range: [21, 40], cls: 'notice' },
  { key: 'neutral', label: '中立', range: [0, 20], cls: 'neut' },
  { key: 'cold', label: '冷淡', range: [-20, -1], cls: 'cold' },
  { key: 'wary', label: '警惕', range: [-60, -21], cls: 'wary' },
  { key: 'hostile', label: '敌对', range: [-100, -61], cls: 'hostile' },
] as const;

const REP_TIERS = [
  { key: 'legend', label: '传奇人物', range: [81, 100] },
  { key: 'known', label: '全城皆知', range: [61, 80] },
  { key: 'local', label: '当地有名', range: [41, 60] },
  { key: 'tavern', label: '酒馆常客知道', range: [21, 40] },
  { key: 'heard', label: '有人听说过', range: [1, 20] },
  { key: 'nobody', label: '无名', range: [0, 0] },
] as const;

function getAffTier(val: number) {
  return AFFINITY_TIERS.find((t) => val >= t.range[0] && val <= t.range[1]) ?? AFFINITY_TIERS[4];
}
function getRepTier(val: number) {
  return REP_TIERS.find((t) => val >= t.range[0] && val <= t.range[1]) ?? REP_TIERS[5];
}

/* ═══════════════════ Tiny Progress Bar ═══════════════════ */
function TinyBar({ pct, color, label, detail }: { pct: number; color: string; label?: string; detail?: string }) {
  return (
    <div className="sb-tinybar" title={detail}>
      {label && <span className="sb-tinybar-label">{label}</span>}
      <div className="sb-tinybar-track">
        <div className={`sb-tinybar-fill ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
      </div>
      <span className="sb-tinybar-pct">{Math.round(pct)}%</span>
    </div>
  );
}

/* ═══════════════════ Section Collapsible ═══════════════════ */
function Sect({ title, icon, defaultOpen, children }: { title: string; icon?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <div className="sb-sect">
      <button className="sb-sect-header" onClick={() => setOpen(!open)}>
        <span className="sb-sect-arrow">{open ? '▾' : '▸'}</span>
        {icon && <span className="sb-sect-icon">{icon}</span>}
        <span className="sb-sect-title">{title}</span>
      </button>
      {open && <div className="sb-sect-body">{children}</div>}
    </div>
  );
}

/* ═══════════════════ Meridian Grid ═══════════════════ */
function MeridianGrid({ meridians }: { meridians: Record<string, string> }) {
  const entries = Object.entries(meridians);
  if (entries.length === 0) return <div className="sb-empty">经脉未感知</div>;
  return (
    <div className="sb-meridian-grid">
      {entries.map(([name, desc]) => {
        const pct = desc.includes('完全堵塞') || desc.includes('堵塞') ? 2 :
                    desc.includes('三成') ? 30 :
                    desc.includes('灼烧') ? 18 :
                    desc.includes('裂缝') || desc.includes('渗透') ? 6 : 5;
        return (
          <div key={name} className="sb-meridian-item">
            <div className="sb-meridian-name">{name}</div>
            <div className="sb-tinybar-track" style={{ height: 5 }}>
              <div
                className={`sb-tinybar-fill ${pct >= 20 ? 'amber' : 'dead'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="sb-meridian-desc">{desc}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════ Technique List ═══════════════════ */
function TechniqueList({
  unlocked,
  sealed,
}: {
  unlocked: Record<string, { proficiency: number; detail?: string }>;
  sealed: Record<string, string>;
}) {
  return (
    <div>
      {Object.keys(unlocked).length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div className="sb-subtitle sb-subtitle-green">── 已恢复 ──</div>
          {Object.entries(unlocked).map(([name, info]) => (
            <div key={name} className="sb-tech-item restored">
              <div className="sb-tech-head">
                <span>{name}</span>
                <span className="sb-tech-grade instinct">熟练 {info.proficiency}%</span>
              </div>
              {info.detail && <div className="sb-tech-desc">{info.detail}</div>}
            </div>
          ))}
        </div>
      )}
      {Object.keys(sealed).length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div className="sb-subtitle sb-subtitle-amber">── 封印中 ──</div>
          {Object.entries(sealed).map(([name, condition]) => (
            <div key={name} className="sb-tech-item sealed">
              <div className="sb-tech-head">
                <span>{name}</span>
                <span className="sb-tech-grade sealed">🔒 {condition}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════ Equipment List ═══════════════════ */
function EquipmentList({ current, removed }: { current: EquipmentItem[]; removed: EquipmentItem[] }) {
  return (
    <div>
      <div className="sb-subtitle sb-subtitle-sapphire">── 当前穿戴 ──</div>
      {current.length === 0 ? <div className="sb-empty">无</div> : current.map((item, i) => (
        <div key={i} className="sb-item-card">
          <div className="sb-item-head">
            <span>{item.name}</span>
            {item.slot && <span className="sb-item-slot">[{item.slot}]</span>}
          </div>
          <div className="sb-item-desc">{item.description}</div>
          {(item.condition || item.origin) && (
            <div className="sb-item-meta">
              {item.condition && <span><em>状态</em> {item.condition}</span>}
              {item.origin && <span><em>来源</em> {item.origin}</span>}
            </div>
          )}
        </div>
      ))}
      <div className="sb-subtitle sb-subtitle-muted" style={{ marginTop: 12 }}>── 已更换/丢弃 ──</div>
      {removed.length === 0 ? <div className="sb-empty">空</div> : removed.map((item, i) => (
        <div key={i} className="sb-item-card" style={{ opacity: 0.6 }}>
          <div className="sb-item-head">{item.name}</div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════ Inventory Summary ═══════════════════ */
function InventorySummary({ gs }: { gs: GameState }) {
  return (
    <div>
      {/* Flying Sword */}
      <Sect title="本命飞剑 · 碎霄" icon="⚔️" defaultOpen>
        <div className="sb-sword-card">
          <div className="sb-sword-cracks">
            <span style={{ color: 'var(--ink)' }}>裂纹</span>
            <span className="sb-crack-dots">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ color: i < gs.flyingSword.cracks ? 'var(--amber-bright)' : 'var(--ink-dim)', marginLeft: 2 }}>
                  ●
                </span>
              ))}
            </span>
            <span style={{ fontSize: 11, color: 'var(--ink-dim)', marginLeft: 6 }}>{gs.flyingSword.cracks}道天劫裂纹</span>
          </div>
          <TinyBar pct={gs.flyingSword.spiritAwakening} color="gold" label="剑灵苏醒度" />
          <div className="sb-sword-desc">{gs.flyingSword.description}</div>
          <div className="sb-sword-status">
            <div style={{ color: 'var(--emerald-bright)' }}>✅ 近战 —— 剑体材质碾压此世任何金属</div>
            <div style={{ color: 'var(--ruby-bright)' }}>❌ 御剑飞行 —— 灵力通路中断</div>
            <div style={{ color: 'var(--ruby-bright)' }}>❌ 外放剑气 —— 灵气无法通过裂纹完整传导</div>
          </div>
        </div>
      </Sect>

      {/* Spirit Stones */}
      <Sect title="灵石" icon="💎">
        <div className="sb-stone-row">
          <span className="sb-chip gold" /> ×{gs.spiritStones.low} <span className="sb-chip-label">下品 (5%/块)</span>
        </div>
        <div className="sb-stone-row">
          <span className="sb-chip gold" /> ×{gs.spiritStones.mid} <span className="sb-chip-label">中品 (20%/块)</span>
        </div>
        <div className="sb-warn">灵石不可补充 —— 用一块少一块。这个世界没有任何东西可以自然补充灵气。</div>
      </Sect>

      {/* Pills */}
      <Sect title="丹药" icon="💊">
        <div className="sb-stone-row">
          <span className="sb-chip jade" /> ×{gs.pills.bigu} <span className="sb-chip-label">辟谷丹 (七日/粒)</span>
        </div>
        <div className="sb-stone-row">
          <span className="sb-chip red" /> ×{gs.pills.xugu.count} <span className="sb-chip-label">续骨丹 · {gs.pills.xugu.efficacy}</span>
        </div>
      </Sect>

      {/* Talismans */}
      <Sect title="符箓" icon="✦">
        {Object.entries(gs.talismans).map(([name, has]) => has ? (
          <div key={name} className="sb-talisman">
            <span className="sb-tal-icon">✦</span>
            <span>{name}</span>
          </div>
        ) : null)}
      </Sect>

      {/* Hand Notes */}
      <Sect title="炼丹手札" icon="📜">
        <div className="sb-item-desc">{gs.handNotes.content}</div>
        <TinyBar pct={(gs.handNotes.pagesRead / gs.handNotes.totalPages) * 100} color="gold" label={`阅读进度 ${gs.handNotes.pagesRead}/${gs.handNotes.totalPages} 页`} />
      </Sect>

      {/* Currency */}
      <Sect title="货币" icon="🪙">
        <div className="sb-currency-row">
          <span>以太矿石 <strong>{gs.miscItems.some(m => m.includes('以太')) ? '?' : '无'}</strong></span>
          <span>金币 <strong>{gs.currency.gold}</strong></span>
          <span>银币 <strong>{gs.currency.silver}</strong></span>
          <span>铜币 <strong>{gs.currency.copper}</strong></span>
        </div>
        <div className="sb-warn">当前无任何本地货币。获取途径：以物易物、商会鉴定和拍卖、完成委托。</div>
      </Sect>

      {/* Storage Ring */}
      <Sect title="储物戒指" icon="💍">
        <div className="sb-item-desc">{gs.miscItems.find(m => m.includes('储物')) || '约一立方米可用空间'}</div>
      </Sect>
    </div>
  );
}

/* ═══════════════════ Relationships Panel ═══════════════════ */
function RelationshipsPanel({ relationships }: { relationships: Record<string, RelationshipEntry> }) {
  const entries = Object.entries(relationships);
  if (entries.length === 0) {
    return (
      <div className="sb-empty-state">
        <div className="sb-empty-icon">⚜</div>
        <div>第 0 天 · 尚未与任何人建立联系</div>
        <div className="sb-empty-hint">关系网将在冒险中逐步建立——</div>
      </div>
    );
  }
  return (
    <div>
      {entries.map(([name, rel]) => {
        const tier = getAffTier(rel.affinity);
        const isPositive = rel.affinity >= 1;
        const isNegative = rel.affinity <= -1;
        return (
          <div key={name} className="sb-person-card">
            <div className="sb-person-header">
              <span className="sb-person-name">{name}</span>
              <span className="sb-person-title">{rel.identity}</span>
            </div>
            <div className="sb-person-desc">
              <div>我的了解：{rel.myKnowledge || '未知'}</div>
              <div>对方知道：{rel.theirKnowledge || '未知'}</div>
            </div>
            <div className="sb-aff-bar">
              <span className="sb-aff-label">好感度</span>
              <div className="sb-aff-track">
                <div
                  className={`sb-aff-fill ${isPositive ? 'pos' : isNegative ? 'neg' : 'zero'}`}
                  style={{ width: `${Math.max(0, Math.min(100, rel.affinity))}%` }}
                />
              </div>
              <span className={`sb-aff-val ${isPositive ? 'pos' : isNegative ? 'neg' : 'zero'}`}>
                {rel.affinity > 0 ? '+' : ''}{rel.affinity}
              </span>
              <span className={`sb-aff-tier ${tier.cls}`}>{tier.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════ Factions Panel ═══════════════════ */
function FactionsPanel({ factions }: { factions: Record<string, FactionEntry> }) {
  const entries = Object.entries(factions);
  if (entries.length === 0) {
    return <div className="sb-empty-state"><div className="sb-empty-icon">🏛</div><div>暂无势力情报</div></div>;
  }
  return (
    <div>
      {entries.map(([name, fac]) => (
        <div key={name} className="sb-faction-card">
          <div className="sb-fc-header">
            <span className="sb-fc-name">{name}</span>
            <span className="sb-fc-stage">{fac.stage}</span>
          </div>
          <div className="sb-fc-desc">{fac.attitude}</div>
          {(fac.whatTheyKnow || fac.lastIntel) && (
            <div className="sb-fc-intel">
              {fac.whatTheyKnow && <div>已知：{fac.whatTheyKnow}</div>}
              {fac.lastIntel && <div>最后情报：{fac.lastIntel}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════ Reputation Panel ═══════════════════ */
function ReputationPanel({ reputation }: { reputation: Record<string, string> }) {
  const entries = Object.entries(reputation);
  if (entries.length === 0) {
    return <div className="sb-empty-state"><div className="sb-empty-icon">📯</div><div>暂无地区声望记录</div></div>;
  }
  return (
    <div>
      {entries.map(([place, repStr]) => {
        const val = parseInt(repStr) || 0;
        const tier = getRepTier(val);
        return (
          <div key={place} className="sb-faction-card">
            <div className="sb-fc-header">
              <span className="sb-fc-name">{place}</span>
            </div>
            <div className="sb-aff-bar">
              <span className="sb-aff-label">声望</span>
              <div className="sb-aff-track">
                <div className="sb-aff-fill pos" style={{ width: `${val}%` }} />
              </div>
              <span className="sb-aff-val pos">{val}</span>
              <span className="sb-aff-tier">{tier.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════ Leads Panel ═══════════════════ */
function LeadsPanel({ leads }: { leads: LeadEntry[] }) {
  if (leads.length === 0) {
    return <div className="sb-empty-state"><div className="sb-empty-icon">🔍</div><div>暂无已知线索</div></div>;
  }
  return (
    <div>
      {leads.map((lead) => (
        <div key={lead.id} className="sb-lead-card">
          <div className="sb-lead-header">
            {lead.icon && <span>{lead.icon}</span>}
            <span className="sb-lead-title">{lead.title}</span>
            <span className={`sb-lead-status ${lead.status}`}>{lead.status}</span>
          </div>
          <div className="sb-lead-desc">{lead.content}</div>
          <div className="sb-lead-meta">
            <span>来源：{lead.source}</span>
            {lead.acquiredDate && <span> · {lead.acquiredDate}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════ World Undercurrent ═══════════════════ */
function WorldUndercurrent({ gs }: { gs: GameState }) {
  const c = gs.cultivation;
  return (
    <div>
      <Sect title="以太退潮" icon="🌊" defaultOpen>
        <div className="sb-stat-row">
          <div className="sb-stat-label">退潮阶段</div>
          <TinyBar pct={10} color="purple" detail="早期低速期——矿脉纯度在下降但尚未恐慌" />
        </div>
        <div className="sb-ebb-info">
          <p>· 以太浓度在过去五十年持续下降，近年加速</p>
          <p>· 普通人感受不到——物价微涨被归因于战争和商路不稳</p>
          <p>· 术士开始抱怨魔力恢复比以前慢</p>
          <p>· 以太矿石价格在过去十年涨了约四成</p>
        </div>
        <div className="sb-subtitle sb-subtitle-purple">各势力反应</div>
        <div className="sb-ebb-info">
          <p><b>帝国</b> — 借"稳定矿石供应"之名向北扩张。根本动机是抢占剩余资源。</p>
          <p><b>星辉教会</b> — 神术不依赖以太浓度——退潮让神术优势放大。</p>
          <p><b>白鸦学院</b> — 疯狂研究退潮原因和替代能源。</p>
          <p><b>银叶商会</b> — 暗中囤积高纯度矿石。</p>
          <p><b>深渊教团</b> — 认为退潮是"深渊之主苏醒"的前兆。要加速它。</p>
        </div>
      </Sect>

      <Sect title="信号追踪" icon="📡">
        <div className="sb-ebb-info">
          <p><b>帝国法师协会</b>：以太监测网未触发。最近节点距此约400km。</p>
          <p><b>帝国第三军团</b>：巡逻范围未重叠。</p>
          <p><b>星辉教会</b>：教区巡视未覆盖。下次巡视约两个月后。</p>
          <p><b>白鸦学院</b>：莉迪亚的以太观测未检测到异常。</p>
        </div>
        <TinyBar pct={c.signalExposure * 10} color="amber" label={`信号暴露度 ${c.signalExposure}/10`} />
      </Sect>

      <Sect title="学习进度" icon="📚">
        <div className="sb-learn-grid">
          <div><span className="sb-learn-label">听力</span><TinyBar pct={c.languageMastery.listening} color="ice" /></div>
          <div><span className="sb-learn-label">口语</span><TinyBar pct={c.languageMastery.speaking} color="ice" /></div>
          <div><span className="sb-learn-label">识字</span><TinyBar pct={c.languageMastery.reading} color="ice" /></div>
        </div>
      </Sect>
    </div>
  );
}

/* ═══════════════════ MAIN STATUS BAR ═══════════════════ */
export function StatusBar({ variables }: { variables: Record<string, any> }) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'neishi' | 'wupin' | 'guanlian' | 'shijie'>('neishi');

  const gs = useMemo(() => {
    if (!variables || Object.keys(variables).length === 0) return null;
    try {
      return variablesToGameState(variables);
    } catch {
      return null;
    }
  }, [variables]);

  // Empty state
  if (!gs) {
    return (
      <div className="sb-root">
        <div className="sb-empty-strip">
          <span>⚜</span> 状态栏 — 开始游戏后数据将在此显示
        </div>
      </div>
    );
  }

  const c = gs.cultivation;

  return (
    <div className="sb-root">
      {/* ═══ L0 + L1 Compact Strip ═══ */}
      <div className="sb-compact-strip">
        {/* L0 Env */}
        <div className="sb-env-row">
          <span className="sb-env-item">📍 {gs.location}</span>
          <span className="sb-env-item">🌙 {gs.timeOfDay}</span>
          <span className="sb-env-item">
            {gs.weather} · {gs.temperature}°C
          </span>
          <span className="sb-env-item sb-env-date">📅 {gs.date}</span>
        </div>

        {/* L1 Body */}
        <div className="sb-body-row">
          <div className="sb-vital-compact">
            <span className="sb-vital-label">灵力</span>
            <div className="sb-vital-zones">
              <div className="sb-zone-safe" style={{ width: `${c.qiSafePercent}%` }} />
              <div className="sb-zone-over" style={{ width: `${Math.max(0, c.qiPoolPercent - c.qiSafePercent - 20)}%` }} />
              <div className="sb-zone-dead" style={{ flex: 1 }} />
            </div>
            <span className="sb-vital-feel">{c.qiPoolPercent}%</span>
          </div>
          <div className="sb-vital-compact">
            <span className="sb-vital-label">神识</span>
            <TinyBar pct={88} color="ice" />
          </div>
          <div className="sb-vital-compact">
            <span className="sb-vital-label">身体</span>
            <TinyBar pct={c.bodyStatus.includes('轻微') ? 93 : c.bodyStatus.includes('重') ? 40 : 75} color="jade" />
          </div>
          <div className="sb-vital-compact sb-vital-signal">
            <span className="sb-vital-label">📡 信号</span>
            <TinyBar pct={c.signalExposure * 10} color={c.signalExposure > 5 ? 'red' : 'amber'} />
            <span style={{ fontSize: 10, color: 'var(--ink-dim)' }}>
              {c.signalExposure <= 3 ? '微扰级' : c.signalExposure <= 6 ? '可感知' : '⚠ 暴露'}
            </span>
          </div>
        </div>

        {/* Expand Toggle */}
        <button className="sb-expand-toggle" onClick={() => setExpanded(!expanded)}>
          {expanded ? '▲ 收起状态栏' : '▼ 展开状态栏'}
        </button>
      </div>

      {/* ═══ Expanded Detail Panel ═══ */}
      {expanded && (
        <div className="sb-detail-panel">
          {/* L2 Tabs */}
          <div className="sb-l2-tabs">
            {([
              { key: 'neishi' as const, label: '内视自检', icon: '🔬' },
              { key: 'wupin' as const, label: '外物清点', icon: '🎒' },
              { key: 'guanlian' as const, label: '世间关联', icon: '🤝' },
              { key: 'shijie' as const, label: '世界暗流', icon: '🌍' },
            ]).map((t) => (
              <button
                key={t.key}
                className={`sb-l2-tab${tab === t.key ? ' active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="sb-tab-content">
            {/* ── 内视自检 ── */}
            {tab === 'neishi' && (
              <div>
                <Sect title="灵力详情" icon="⚡" defaultOpen>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">灵力池总储量</div>
                    <TinyBar pct={c.qiPoolPercent} color="gold" detail="约全盛期（仙帝级）的一半" />
                  </div>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">
                      安全调用区 <span className="sb-tag safe">安全线</span>
                    </div>
                    <TinyBar pct={c.qiSafePercent} color="jade" detail="约全盛期的十分之一" />
                    <div className="sb-stat-note">在此范围内使用灵力不会触发经脉反噬。强行调用超出 → 经脉剧痛 + 反噬。</div>
                  </div>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">灵力纯度</div>
                    <TinyBar pct={c.qiPurity} color="gold" detail="纯度越高 → 法术威力越大、消耗越低" />
                  </div>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">身体状态</div>
                    <div className="sb-stat-note">{c.bodyStatus}</div>
                  </div>
                  <div className="sb-warn">灵力不可自然恢复。恢复途径：吸收灵石（不可补充）或压缩以太转化（效率约 100:1，过程痛苦）。</div>
                </Sect>

                <Sect title="经脉状态" icon="🫀">
                  <MeridianGrid meridians={c.meridians} />
                  <div className="sb-warn" style={{ marginTop: 10 }}>
                    经脉恢复是缓慢的被动过程——不是吃药就能瞬间修复的。每次强行调用超出安全区的灵力，都可能进一步损伤经脉。
                  </div>
                </Sect>

                <Sect title="功法" icon="📖">
                  <TechniqueList unlocked={c.techniquesUnlocked} sealed={c.techniquesSealed} />
                  <div className="sb-subtitle sb-subtitle-muted">── 完全失灵（此世法则不支持）──</div>
                  <div className="sb-tech-item dead">
                    <div className="sb-tech-head">空间类法术</div>
                    <div className="sb-tech-desc">修仙界空间坐标体系在此世无参照</div>
                  </div>
                  <div className="sb-tech-item dead">
                    <div className="sb-tech-head">天道秘术 / 飞升相关</div>
                    <div className="sb-tech-desc">此世无天道——不存在可回应秘术请求的集体意识</div>
                  </div>
                </Sect>

                <Sect title="以太环境感知" icon="🌫️">
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">当前位置以太浓度</div>
                    <TinyBar pct={10} color="ice" detail={c.etherConcentration} />
                    <div className="sb-stat-note">{c.etherConcentration}</div>
                  </div>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">以太压缩转化效率</div>
                    <div className="sb-stat-note">约 100:1 —— 吸收约一百单位以太 → 产生一单位灵力</div>
                  </div>
                  <div className="sb-stat-row">
                    <div className="sb-stat-label">压缩体感</div>
                    <div className="sb-stat-note">经脉灼烧感——以太的频率与丹田不匹配，把以太强行压缩就像把沙子硬塞进设计给水的管道。</div>
                  </div>
                </Sect>
              </div>
            )}

            {/* ── 外物清点 ── */}
            {tab === 'wupin' && (
              <div>
                <Sect title="穿戴" icon="👘" defaultOpen>
                  <EquipmentList current={gs.equipment.current} removed={gs.equipment.removed} />
                </Sect>
                <InventorySummary gs={gs} />
              </div>
            )}

            {/* ── 世间关联 ── */}
            {tab === 'guanlian' && (
              <div>
                <Sect title="认识的人" icon="👥" defaultOpen>
                  <RelationshipsPanel relationships={gs.relationships} />
                  <div className="sb-hint">
                    💡 好感度为单向。改变需明确触发事件。<br />
                    示例：老佣兵科尔姆：连续三天帮推酒 → 5 → 20 → 45 | 铁匠卡兰：让他修飞剑 → 0 → 65
                  </div>
                </Sect>
                <Sect title="势力态度" icon="🏛">
                  <FactionsPanel factions={gs.factionAwareness} />
                  <div className="sb-hint">
                    📐 -100（死敌）← 0（未知/中立）→ +100（铁杆同盟）。态度变化需触发事件。
                  </div>
                </Sect>
                <Sect title="地区声望" icon="📯">
                  <ReputationPanel reputation={gs.reputation} />
                  <div className="sb-hint">
                    📐 0（无名）→ 100（传奇人物）。知名度是双刃剑——高声望带来机会也带来暴露。
                  </div>
                </Sect>
                <Sect title="已知线索" icon="🔍">
                  <LeadsPanel leads={gs.leads} />
                </Sect>
                <Sect title="到访地点" icon="🗺️">
                  {gs.visitedPlaces.length === 0 ? (
                    <div className="sb-empty-state"><div className="sb-empty-icon">🗺️</div><div>尚未到访任何有意义的地点</div></div>
                  ) : (
                    gs.visitedPlaces.map((p, i) => (
                      <div key={i} className="sb-lead-card">
                        <div className="sb-lead-header">
                          <span className="sb-lead-title">{p.name}</span>
                          <span>{p.firstVisitDate}</span>
                        </div>
                        <div className="sb-lead-desc">
                          遇见：{p.npcsMet.join('、') || '无'}
                        </div>
                      </div>
                    ))
                  )}
                </Sect>
              </div>
            )}

            {/* ── 世界暗流 ── */}
            {tab === 'shijie' && <WorldUndercurrent gs={gs} />}
          </div>
        </div>
      )}
    </div>
  );
}
