import MathTex from '../../MathTex.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '端到端与端侧',
    tex: String.raw`T = \frac{S_u}{B_u} + R + T_c + \frac{S_d}{B_d}`,
    shape: '12.8 s · 84.8 GB/s',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '前 11 章打通了云端芯片、集群、训推与沙箱平台',
      added: '拉回用户视角：算清传输、语音缓冲与手机 LPDDR5X 下界',
      outShape: '上传占 94% 时间',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '切分与迁移',
    tex: String.raw`G(N) = N\Delta t - M`,
    shape: 'EC 10.2s · 20 轮',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '直接传原图慢，能否在端侧先切一部分计算？',
      added: '比较视觉特征膨胀、会话迁移回本轮数与 Wi-Fi TP 同步墙',
      outShape: 'Wi-Fi TP=2 19.3 ms',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '广域网传输',
    tex: String.raw`B_{\mathrm{TCP}} \le \frac{\mathrm{MSS}}{R}\frac{C}{\sqrt{p}}`,
    shape: 'BBR 快 1,850×',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '跨地域随机丢包会被传统 TCP 误判为拥塞',
      added: '用 BBR 直接测带宽 + 自适应 FEC 消尾部 + Queqiao 实测复盘',
      outShape: 'FEC 241 ms vs 1.24s',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '无线与多路径',
    tex: String.raw`p_{\mathrm{fail}} = q + (1-q)p_1 p_2`,
    shape: '空口 13.4s · 2.49%',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '最后几米无线接入和双网切换藏着隐藏瓶颈',
      added: '算清 OFDM 固定开销、双路分流共同出口与共同故障域',
      outShape: '省半数 ACK 2.06s',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '端边云大收官',
    tex: String.raw`T_{\mathrm{cloud}}(b) = 11.6 + \frac{128}{b}`,
    shape: '12/12 全书收官 ★',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐全书 12 章从芯片物理到端边云的全部尺子',
      added: '联合决选 20 轮截图 Agent，串联全书三幕定量法则',
      outShape: '云 31.6s / 边 11.0s',
    },
  },
];

export default function Ch12FormulaLadder({ activeStage }) {
  const current = STAGES.find((s) => s.id === activeStage) || STAGES[0];

  return (
    <div className="ch1-ladder">
      <div className="ch1-ladder-head mono">
        <span>公式递进阶梯（Ch12 · 端到端 → 切分迁移 → 广域网 → 无线多路 → 12 章大收官）</span>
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
