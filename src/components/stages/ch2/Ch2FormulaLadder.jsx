import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '单层计算账',
    tex: String.raw`F_{\mathrm{lin}} = 2 m k n`,
    shape: 'FFN 占参数 78.3%',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 1 章用 F ≈ 2BN 把模型当整块黑盒估粗账',
      added: '拆开 Qwen3-8B 单层：线性投影 2mkn + 随上下文变化的注意力打分 4 n_Q d_h N_pair',
      outShape: '8K Prefill 133.59 TFLOPs vs Decode 19.97 GFLOPs',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'KV 累计搬运',
    tex: String.raw`c_{\mathrm{KV}} = 2 L n_{\mathrm{KV}} d_h b_{\mathrm{KV}}`,
    shape: 'Qwen3-8B: 144 KiB/tok',
    tone: '#4fd1c5',
    bg: 'rgba(79,209,197,0.12)',
    border: 'rgba(79,209,197,0.42)',
    delta: {
      kept: '只存历史 K/V 不存 Q，避免重复算前文投影和 FFN',
      added: '算出每词占多少 KV、何时读 KV 超读权重，以及生成 1024 步累计重读 ~967 倍',
      outShape: '容量 + 带宽的双重杀手',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '状态压缩',
    tex: String.raw`M_{\mathrm{state}}(H) = M_{\mathrm{fixed}} + c_{\mathrm{state}} H`,
    shape: '交点 H* = M_fixed / c',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '传统 KV 随对话长度 H 线性狂涨，1M 时撑爆显存',
      added: '引入 GQA 共享、MLA 潜变量吸收、KDA 定长矩阵与 CED 跨层共享',
      outShape: '1M 状态从 144 GiB 压到 3.14 GiB',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: 'MoE 路由并集',
    tex: String.raw`R_{\mathrm{expert}} = b_W \cdot N_e \cdot U`,
    shape: 'U ∈ [k_top, E]（差 32×）',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.44)',
    delta: {
      kept: '状态压缩治好了 KV 膨胀，下一个大头是权重本身',
      added: 'MoE 把“总参数容量”和“单词计算量”拆开，但读取量取决于批内命中的不同专家数 U',
      outShape: '相同 FLOPs，读取量可相差 32 倍',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '并发上限',
    tex: String.raw`B_{\max} = \left\lfloor \dfrac{M_{\mathrm{free}}}{M_{\mathrm{state/req}}} \right\rfloor`,
    shape: '正推并发 / 反推参数',
    tone: '#63d48c',
    bg: 'rgba(99,212,140,0.12)',
    border: 'rgba(99,212,140,0.44)',
    delta: {
      kept: '手里已有精确权重体积 M_W 与单条请求状态 M_state/req',
      added: '扣掉权重和工作区，用向下取整 ⌊·⌋ 算出单卡最多能同时接待几条完整请求',
      outShape: '4090 跑 8B(8K) 最多 4 条；H100 跑 70B 4-bit 14 条',
    },
  },
];

export default function Ch2FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch2 · 单层 → KV → 压缩 → MoE → 并发上限）</span>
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
