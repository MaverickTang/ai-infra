import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 3,
    tag: '第 3 步',
    name: '显存容量',
    tex: String.raw`M_W + M_{\mathrm{state}} + M_{\mathrm{work}} \le M_{\mathrm{cap}}`,
    shape: '单位：Bytes / GB / GiB',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '前 2 步建立的硬件直觉：大仓库装不下，机器连启动都启动不了',
      added: '把显存拆成 3 笔账：模型权重 + 历史 KV 缓存 + 临时工作区，拿总和去比显卡容量 M_cap',
      outShape: '可行 / 爆显存 OOM（以及还剩多少余量）',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '时间下界',
    tex: String.raw`T_{\mathrm{step}} \ge \max\!\left(\frac{F}{\Pi},\;\frac{R}{\beta}\right)`,
    shape: '单位：ms（毫秒）',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.44)',
    delta: {
      kept: '确认显存装得下之后，开始追问“跑一步最少要几毫秒？”',
      added: '分别算做算术的时间 F/Π 与搬数据的时间 R/β，理想重叠时取较慢的那个短板',
      outShape: 'Memory-Bound（卡搬运）还是 Compute-Bound（卡算力）',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '批处理转折点',
    tex: String.raw`B_* = \frac{b_W\,\Pi}{2\,\beta}`,
    shape: 'FLOPs/Byte → 拐点 B*',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '单用户 Decode 搬一次权重只算 1 份，算术时间比搬运快 148 倍',
      added: '把 B 个用户拼成一批共享 1 次权重读取，算出“算术刚好追上搬运”的拐点 B*',
      outShape: 'Roofline 屋顶线上的工作点与吞吐天花板',
    },
  },
  {
    id: 6,
    tag: '第 6 步',
    name: '实测校准',
    tex: String.raw`\mathrm{MBU} = \frac{R}{\beta \cdot T_{\mathrm{actual}}}`,
    shape: '0% ～ 100% 真实效率',
    tone: '#63d48c',
    bg: 'rgba(99,212,140,0.12)',
    border: 'rgba(99,212,140,0.44)',
    delta: {
      kept: '前面算出来的都是“物理天花板”，真实代码一定会更慢一点',
      added: '用 MFU / MBU 量出真实速度离天花板多远，再用两步法排查是漏算了东西还是软件拖后腿',
      outShape: '区分“模型漏项”与“可消灭的系统开销”',
    },
  },
];

export default function Ch1FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch1 · 装得下 → 算下界 → 找拐点 → 验实测）</span>
        <span style={{ color: current.tone, fontWeight: 600 }}>{`当前进度：${current.tag} / 6`}</span>
      </div>

      <div className="ch1-ladder-grid">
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
        <strong style={{ color: current.tone }}>本步递进拆解：</strong>
        <span>保留 </span>
        <span style={{ color: '#f2efe9' }}>{current.delta.kept}</span>
        <span>；</span>
        <strong style={{ color: current.tone }}>新加 </strong>
        <span style={{ color: '#f2efe9' }}>{current.delta.added}</span>
        <span> → </span>
        <span className="mono" style={{ fontSize: '0.8rem', color: '#63d48c' }}>{current.delta.outShape}</span>
      </div>
    </div>
  );
}
