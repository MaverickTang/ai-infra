import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '分块与占用率',
    tex: String.raw`V(m,n) = \frac{N}{n}(2MK) + \frac{M}{m}(2KN) + 2MN`,
    shape: '少读 HBM vs 少占槽',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 4 章看清了片上 SRAM、寄存器和 Little 定律',
      added: '把矩阵切成 m×n 小块塞进 SM，用四维木桶检查 25% 占用率是否仍喂饱 HBM',
      outShape: '128² 省 4× 流量 · 2.15× 覆盖',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'Bank 与切分',
    tex: String.raw`\mathrm{Bank}(r,c) = c \oplus r`,
    shape: '32 路堵车 → 1 轮',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '把子块搬进了片上共享内存',
      added: '解决 32 个 Bank 同周期撞车，并看清 Split-K 切分的流量与 166 ULP 浮点漂移',
      outShape: 'XOR 零浪费 · 1 轮无冲突',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '融合与双缓冲',
    tex: String.raw`T_{\mathrm{pipe}} = t_m + (n-1)\max(t_m, t_c) + t_c`,
    shape: '流量 ≠ 峰值显存',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '单个矩阵乘已经跑顺',
      added: '合并 SwiGLU+FP8 消灭中间张量落盘，并用双缓冲把计算藏进搬运背后',
      outShape: '流量 −61.5% · 峰值只降 12 MiB',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: 'Online Softmax',
    tex: String.raw`r = \exp(m - m'),\ \ell' = r\ell + \sum p_j`,
    shape: 'FlashAttention 核心',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '普通算子融合只适用于逐元素运算',
      added: '给跨整行的 Softmax 装上修正因子 r，边扫 KV 块边滚账，不落盘 1 GiB 大矩阵',
      outShape: '1,032 → 404 MiB · 0 误差',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '运行时与 Graph',
    tex: String.raw`X^* = \frac{B \cdot \Delta T_{\mathrm{launch}}}{2}`,
    shape: 'Host-bound · 分桶',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '把单个 GPU 算子优化到极致',
      added: '拉远到 CPU 发射队列、CUDA Graph 拷贝拐点和动态形状分桶，避免假优化',
      outShape: 'X*=12.82 MiB · r=65.2/89.3',
    },
  },
];

export default function Ch5FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch5 · 分块 → Bank → 融合 → FlashAttention → 运行时）</span>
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
