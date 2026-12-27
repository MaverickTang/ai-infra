import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '批处理与分块',
    tex: String.raw`b_{\mathrm{KV}} = \left\lceil \frac{D_w}{Lk} \right\rceil`,
    shape: '2K→51 · 8K→13',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '前 7 章打通了芯片、算子、超节点与网络底座',
      added: '回到单实例线上服务：拼批摊薄权重、连续批处理与 Chunked Prefill 控停顿',
      outShape: '停顿 376 → 133 ms',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '分页与共享',
    tex: String.raw`M_{\mathrm{KV}} = 864 + 324b`,
    shape: '18.56 → 5.91 GiB',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '请求拼成了一批但显存很快爆掉',
      added: 'PagedAttention 砍掉预留碎片，前缀共享 + CoW 把 16 条长请求塞进 12 GiB',
      outShape: '上限 10 → 35 条',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '压缩与卸载',
    tex: String.raw`\Delta T = \frac{\Delta D}{\beta} - T_c`,
    shape: 'q8_0 · 卸载链路',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '去重之后每条请求仍有私有状态',
      added: '给 KV 瘦身并检验反量化净收益，再算清权重卸载走 PCIe 还是 NVLink-C2C',
      outShape: 'q8_0 16 条 9.86 GiB',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '推测解码',
    tex: String.raw`\mathbb{E}[N] = 1 + a + a^2 + a^3 + a^4`,
    shape: '无损接受/拒绝',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '空间够了但 255 轮 Decode 仍要 6.97 s',
      added: '用草稿 + 并行验证砍掉 2/3 轮次，并按位置置信度挑最优长度 k=4',
      outShape: '85 轮完成 · 8.64 ms/tok',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '有效吞吐',
    tex: String.raw`R_{\mathrm{good}} = \frac{\sum Q_i D_i}{T_{\mathrm{obs}}}`,
    shape: '12 GiB × 7s 决选',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐调度、显存、压缩与推测全部武器',
      added: '用正确且按期的 Goodput 在可行域图上决选 A/B/C/D，拍板方案 D',
      outShape: '9.02 GiB · 4.56 s',
    },
  },
];

export default function Ch8FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch8 · 拼批 → 分页共享 → 压缩卸载 → 推测解码 → Goodput）</span>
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
