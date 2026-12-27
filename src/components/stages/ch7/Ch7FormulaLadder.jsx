import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '胖树与分层',
    tex: String.raw`N_3 = \frac{k^3}{4},\ T \ge \frac{V_{\mathcal{C}}}{B_{\mathcal{C}}}`,
    shape: '多轨 · SHARP',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 6 章讲完了单机柜超节点内部的协作',
      added: '走出机柜看 Clos 胖树、多轨对齐与分层 AllReduce（快 5.83×）',
      outShape: '6.5 万卡 · 7.57 → 1.30 ms',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '三重吞吐墙',
    tex: String.raw`B_{\mathrm{eff}} \le \min\!\left(B_{\mathrm{path}}, \frac{Nm}{T}, \frac{m}{\delta}\right)`,
    shape: '延迟 2222 → 419 ns',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '宏观拓扑链路已铺平',
      added: '钻进单次 64 B 远程读路径，抓出 PCIe 5 次横穿、Tag 耗尽与发射率瓶颈',
      outShape: 'RoCE 13.76 vs UB 41.29 GB/s',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '拥塞与喷洒',
    tex: String.raw`Q_{\max} = (\lambda - B)\Delta t`,
    shape: 'PFC · DCQCN · ECMP',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '单条流能跑满线速',
      added: '多任务共享网络引发相位对齐积压、Incast 与 ECMP 哈希碰撞掉速至 28.3%',
      outShape: 'PFC+DCQCN · 喷洒快 5.8×',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '重叠与顺序',
    tex: String.raw`T_{\mathrm{step}} = \max(20, t_{\mathrm{ready}}+T_n) + 2`,
    shape: '慢卡 · 缓存溢出',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '网络本身尽量快且不堵',
      added: '看通信怎样藏进反向计算背后，以及 RoCE 仅 23 节点就爆网卡缓存的隐患',
      outShape: '分层 100% 隐藏通信',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '千卡与存档',
    tex: String.raw`I^* = \sqrt{2 \cdot C \cdot \mathrm{MTBF}}`,
    shape: 'Young-Daly 公式',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '从单包到整步的通信与重叠',
      added: '拉远到千卡超节点扩展与万卡故障最优存档间隔，收官第二幕「芯片与集群」',
      outShape: '+36.1% 吞吐 · 44.7 min',
    },
  },
];

export default function Ch7FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch7 · 胖树分层 → 三重墙 → 拥塞喷洒 → 重叠缓存 → 容错存档）</span>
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
