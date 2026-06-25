const ACTIONS = [
  { label: '⚡ 修炼', text: '[盘膝坐下，闭目凝神，运转丹田开始吸收周围以太，尝试将其压缩提纯为灵气]', title: '打坐修炼——吸收以太提纯为灵气' },
  { label: '🔍 神识感知', text: '[释放神识，仔细感知周围环境中的气息、能量波动和潜在危险]', title: '神识感知——探测周围环境和能量' },
  { label: '💤 休息', text: '[寻找安全的地方坐下休息，恢复体力和精神]', title: '休息——恢复体力和精神' },
  { label: '📋 检查状态', text: '[内视自检——感知丹田灵力余量、经脉通畅度、肉身状态]', title: '内视——检查自身状态' },
  { label: '🗣️ 尝试交流', text: '[尝试用肢体语言和简单发音与对方沟通]', title: '尝试交流' },
];

export function QuickActions({ onAction, disabled }: { onAction: (text: string) => void; disabled: boolean }) {
  return (
    <div className="st-quickactions">
      {ACTIONS.map((action) => (
        <button
          key={action.label}
          onClick={() => onAction(action.text)}
          disabled={disabled}
          title={action.title}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
