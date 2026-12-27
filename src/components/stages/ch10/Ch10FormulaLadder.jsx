import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '状态与扩缩',
    tex: String.raw`M = 16N, \quad B_{\mathrm{crit}} \approx B_{\mathrm{noise}}`,
    shape: '131.1 GB · 1.64×',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 9 章搞定了多机推理服务的阶段拆分与排空',
      added: '切入训练系统：算清 8× 权重状态账与弱扩加速天花板',
      outShape: '67.9 s/步预算',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '分片与卸载',
    tex: String.raw`M_3 = \frac{16N}{d}, \quad B^* \approx 147\ \text{GB/s}`,
    shape: '15.3 GiB · CPU/GPU',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '单卡根本装不下 122.1 GiB 常驻训练状态',
      added: '用 ZeRO/FSDP 分片、选择性重计算与卸载拐点压下显存峰值',
      outShape: '48 卡仅 12.5 GiB',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '流水与不均',
    tex: String.raw`u = \frac{m}{m+p-1}, \quad \text{cap} = \left\lfloor c \frac{Tk}{E} \right\rfloor`,
    shape: 'ZB-H1 283 ms',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '显存已经装下，下一步压榨时间线与并行效率',
      added: '比较 5 种流水调度、MoE 丢弃/补零与不等长注意力膨胀',
      outShape: '不等长 +56.2%',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '容错与抖动',
    tex: String.raw`\tau^* = \sqrt{\frac{2c}{\lambda}}, \quad P = 1 - (1-p)^N`,
    shape: 'τ* = 965 s',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '千卡连跑数周，故障和掉队变成日常事件',
      added: '用异步提交、Young-Daly 最优周期与绑核防住 55.9% 同步抖动',
      outShape: '重做 30s → 10s',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: 'RL 与终局选型',
    tex: String.raw`q > \frac{44}{60}, \quad T = T_0 + S t_s(1+L)`,
    shape: '48 卡 24.6 天 ✓',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐显存、调度、容错与反馈循环全部积木',
      added: '拍板 RL 异步保留率与 32 vs 48 卡 30 天工期，外推 1T 边界',
      outShape: 'B200 MFU 50% ✓',
    },
  },
];

export default function Ch10FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch10 · 状态扩缩 → 分片卸载 → 流水不均 → 容错抖动 → RL 与选型）</span>
        <span style={{ color: current.tone, fontWeight: 600 }}>{`当前进度：${current.tag} / 5`}</span>
      </div>

      <div className="ch1-ladder-grid ch2-ladder-grid">
        {STAGES.map((st) => {
          const isDone = st.id < activeStage;
          const isCur = st.id === activeStage;
          return (
            <div
              key={st.id}
              className="ch1-ladder-card"
              style={{
                background: isCur ? st.bg : isDone ? '#141418' : '#0f0f11',
                borderColor: isCur ? st.border : isDone ? 'rgba(99,212,140,0.3)' : 'rgba(255,255,255,0.08)',
                opacity: !isCur && !isDone ? 0.6 : 1,
              }}
            >
              <div className="ch1-ladder-card-top mono">
                <span style={{ color: isCur ? st.tone : isDone ? '#63d48c' : 'var(--ink-subtle)', fontWeight: isCur ? 700 : 500 }}>
                  {`${st.tag} · ${st.name}`}
                </span>
                <span style={{ color: isCur ? st.tone : isDone ? '#63d48c' : 'var(--ink-subtle)', fontSize: '0.68rem' }}>
                  {isCur ? '★ 新加' : isDone ? '✓ 已有' : '待加'}
                </span>
              </div>
              <div className="formula-ladder-tex" style={{ color: isCur ? '#f2efe9' : 'var(--ink-muted)' }}>
                <MathTex tex={st.tex} />
              </div>
              <div className="mono ch1-ladder-shape">{st.shape}</div>
            </div>
          );
        })}
      </div>

      <div className="ch1-ladder-delta">
        <span><strong style={{ color: 'var(--ink-muted)' }}>承接：</strong>{current.delta.kept}</span>
        <span><strong style={{ color: current.tone }}>新增：</strong>{current.delta.added}</span>
        <span className="mono" style={{ color: '#f2efe9' }}>{`结果：${current.delta.outShape}`}</span>
      </div>
    </div>
  );
}
