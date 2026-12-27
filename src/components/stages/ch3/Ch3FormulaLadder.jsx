import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '流体排队',
    tex: String.raw`Q_{k+1} = \max(0, Q_k + A_k - \mu\Delta t)`,
    shape: '闲时算力存不住',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '前 2 章算清了“静止拍照片”下单次请求吃多少资源',
      added: '加上时间轴：对比到达率与处理率 μ，算出偏斜扎堆时的积压与排空时间',
      outShape: 'Q(120s)=112,792 步 · 排空 20.17s',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '占坑与成功成本',
    tex: String.raw`C_{\mathrm{success}} = \frac{c}{p}`,
    shape: 'GiB·s · 杰文斯悖论',
    tone: '#4fd1c5',
    bg: 'rgba(79,209,197,0.12)',
    border: 'rgba(79,209,197,0.42)',
    delta: {
      kept: '单轮问答的排队模型',
      added: '引入多轮 Agent：工具等待期间的显存面积 A_M 与除以成功率的真实成本',
      outShape: '并行省 37.5% 面积 · Jev 快 75×',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '多模态膨胀',
    tex: String.raw`n_v = \frac{H W}{p^2 r^2}`,
    shape: '0.8MB → 56.25 MiB',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '纯文本 Token 的缓存与计算模型',
      added: '视觉切片 Token 化：分清原图、EC 编码缓存与娇贵的语言 KV 缓存',
      outShape: '4 图+400 字 = 281.25 MiB KV',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '训练 6ND & 18B',
    tex: String.raw`F_{\mathrm{train}} \approx 6 N D`,
    shape: '3× 算力 · 9× 显存',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '推理前向只做 1 趟矩阵乘 2mkn、只存 BF16 权重',
      added: '训练多出 dX 与 dW 两趟反向传播，还要维护 Adam 的 5 份静态状态',
      outShape: '8B 静态训练状态 147.43 GB',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '盈亏平衡 Q*',
    tex: String.raw`Q_* = \frac{\Delta C_0}{\Delta c}`,
    shape: '训推全生命周期',
    tone: '#63d48c',
    bg: 'rgba(99,212,140,0.12)',
    border: 'rgba(99,212,140,0.44)',
    delta: {
      kept: '既会算一次性训练贵多少，也会算单次推理省多少',
      added: '合算总账解释“为什么小模型宁愿多训 225 倍数据”',
      outShape: '第一幕完结 → 迈入芯片硬件',
    },
  },
];

export default function Ch3FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch3 · 排队 → Agent → 多模态 → 训练/RL → 经济学）</span>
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
