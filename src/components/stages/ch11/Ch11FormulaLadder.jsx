import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '任务面积账',
    tex: String.raw`\overline N_{\mathrm{env}} = \lambda \overline T_{\mathrm{env}}`,
    shape: '600 vs 358 GiB',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 10 章搞定了多卡训练与 RL 反馈循环',
      added: '进入共享平台：算清模型等待期白占的 GiB·s 面积',
      outShape: 'CPU 空 18 核却爆内存',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '沙箱生命周期',
    tex: String.raw`E[W] = P - h\min(P, L)`,
    shape: '600 → 180 GiB',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '等待期驻留直接撑爆 358 GiB 主机内存',
      added: '用只读共享、抢占暂停与每轮重建（SpecBox 预热）压平峰值',
      outShape: '预热 E[W] 2.0→0.5s',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '放置与 RL 调度',
    tex: String.raw`T_{\mathrm{all}} \ge \max\left(\frac{W}{B_{\mathrm{rx}}},\ \frac{nW}{B_{\mathrm{tx}}}\right)`,
    shape: '3.93 s · 剩余 90 s',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '单台沙箱已轻量化，开始拼成多机共享集群',
      added: '处理成组碎片、SMT 干扰、分发出口瓶颈与验证长尾',
      outShape: '干扰 +45%→+17%',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '路由与采购',
    tex: String.raw`F + Nv < Nc, \quad h^* = 79.5\% / 91.8\%`,
    shape: '241 万项交点',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '平台不仅要跑得通，还要算明白每单花多少钱',
      added: '对比思考预算、前缀缓存、大小模型路由与预留/按量交点',
      outShape: '10 轮缓存省 62.8%',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '恢复与终局选型',
    tex: String.raw`\overline C_{q,d} = \frac{C_{\mathrm{all}}}{N_{q,d}}, \quad G^* = 2.16\ \text{s}`,
    shape: '快速 + 重建 ★',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐容量、生命周期、调度与定价全部积木',
      added: '核算重试树按时成本、重建临界 G* 与例 11-9 四方案决选',
      outShape: '21s · 180 GiB ✓',
    },
  },
];

export default function Ch11FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch11 · 任务面积 → 沙箱周期 → 共享调度 → 路由采购 → 恢复选型）</span>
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
