import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: 'PD 分离',
    tex: String.raw`\mu_{\mathrm{PD}} = \min(\mu_P, \mu_D, B_{\mathrm{net}}/V_{\mathrm{KV}})`,
    shape: '3.02 → 4.55 req/s',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 8 章把单实例压到了 12 GiB 与 7 秒可行域',
      added: '把读长文（Prefill）与逐字吐（Decode）拆到异构卡池并核对链路',
      outShape: '1.51× 吞吐提升',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'AF 与复用',
    tex: String.raw`T_C(m) \ \text{vs}\  T_G(m)`,
    shape: '拐点 m=72 / 689',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '阶段已拆分，层内还可把 Attention 与 MoE 专家分开',
      added: '比较搬权重给 GPU 与 CPU 就地算两条路径的复用拐点',
      outShape: 'm=1 CPU 快 8.5×',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '大 EP 均衡',
    tex: String.raw`N_{\mathrm{pay}} = \left\lceil \frac{T_{\mathrm{copy}}}{\Delta t_{\mathrm{batch}}} \right\rceil`,
    shape: '3 批 vs 23 批',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '专家分散到更多卡能砍小每卡权重',
      added: '量化热点放大效应（EP256 达 4.0×）与冗余副本回本批数',
      outShape: 'V4.1 Prefill/Decode 反向',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '四级 KV 池',
    tex: String.raw`C \ge rT,\quad S_{\mathrm{buf}} = B(T_{\mathrm{read}}-T_{\mathrm{new}})`,
    shape: '14 层 · 30.9 ms',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '计算与专家放置已就绪，历史 KV 需要跨层复用',
      added: '设计 HBM/DRAM/SSD/远端四级缓存、逐层预加载与 SSD 寿命门禁',
      outShape: '准入 ≤ 3.15%',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '排空与选型',
    tex: String.raw`T_{\mathrm{drain}} = \frac{\lambda T_s}{\mu - \lambda}`,
    shape: 'μ ≥ 4.20 req/s',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐 PD、AF、大 EP 与多级缓存全部积木',
      added: '用启动积压排空、热迁移追赶与例 9.8 五方案总表拍板上线架构',
      outShape: 'PD 43.3 s 过线',
    },
  },
];

export default function Ch9FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch9 · PD 分离 → AF 复用 → 大 EP Skew → 四级 KV → 排空选型）</span>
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
