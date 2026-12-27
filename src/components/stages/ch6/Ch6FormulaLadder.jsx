import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '并行与原语',
    tex: String.raw`\mathrm{AR}(M) \equiv \mathrm{RS}(M) + \mathrm{AG}(M)`,
    shape: '6 维切分套娃',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '前 5 章把单张卡内部的算子榨到了极限',
      added: '当单卡装不下 470 GB 大模型时，把张量按 6 个维度拆给多卡并认清四大通信原语',
      outShape: 'TP8 装下 235B (61.5 GB)',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'TP 与通信交点',
    tex: String.raw`T(p) = \frac{T_{\mathrm{local}}(1)}{p} + 128\,T_{\mathrm{AR}}(p)`,
    shape: 'Ring vs Tree · 680 KiB',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '以为多加一倍卡就能快一倍',
      added: '把本地读取变快和跨卡通信变慢同时写进公式，找到 680 KiB 与 TP16 反转',
      outShape: 'TP8 5.15 ms < TP16 6.67 ms',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: 'CP/PP 与 MoE',
    tex: String.raw`\mathbb{E}[E_{\mathrm{act}}] = E\!\left[1 - \left(1-\frac{k}{E}\right)^m\right]`,
    shape: 'Zig-Zag · 气泡比例',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: 'TP 严格锁在单机高速互连内',
      added: '向外展开 CP 配平（18:18）、PP 气泡（(q−1)/(q+b−1)）与 MoE 专家命中率',
      outShape: 'm=64 命中 125.9/128 专家',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '拓扑与 UB',
    tex: String.raw`S_{\mathrm{UB}} = 52A + 56(H-1)`,
    shape: '液冷 · 内存池窗口',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '知道逻辑上怎么切分',
      added: '看清物理机柜 40 kW 红线、UB 线性解耦连接状态与远端内存池在途窗口 u',
      outShape: 'UB 省 563× · u ≥ 1,469',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '规模寻优',
    tex: String.raw`\text{吞吐} \propto \frac{B_{\max}(N)}{T_{\mathrm{step}}(N)}`,
    shape: '4×TP2 · 倒 U 曲线',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '集齐并行、通信、拓扑全部账本',
      added: '学会决定“超节点到底做多大”，用 7.38× 暴涨和 256 卡倒退收官第 6 章',
      outShape: '64 卡甜点 19,420 tok/s',
    },
  },
];

export default function Ch6FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch6 · 并行原语 → TP 反转 → CP/PP/MoE → UB 拓扑 → 规模甜点）</span>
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
