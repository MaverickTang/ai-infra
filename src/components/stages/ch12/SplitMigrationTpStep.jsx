import { useState } from 'react';
import {
  calcEncoderSplit,
  calcSessionMigration,
  calcTpWifiSync,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function SplitMigrationTpStep() {
  const [linkMode, setLinkMode] = useState('wan'); // 'wan' (6.4 Mbps) | 'cx7' (400 Gbps)
  const [restoreS, setRestoreS] = useState(1);
  const [rounds, setRounds] = useState(20);

  const enc = calcEncoderSplit({ upMbps: linkMode === 'wan' ? 6.4 : 400000 });
  const mig = calcSessionMigration({ restoreS, rounds });
  const tpNv = calcTpWifiSync({ alphaUs: 2 });
  const tpWifi = calcTpWifiSync({ alphaUs: 134 });

  // SVG Session Migration G(N) = N * 0.4 - M (N: 0 -> 40 rounds)
  const padL = 56;
  const padR = 24;
  const padT = 32;
  const padB = 36;
  const W = 740 - padL - padR;
  const H = 196 - padT - padB;
  const sx = (n) => padL + (n / 40) * W;
  const sy = (g) => padT + H - ((g + 10) / 20) * H; // range -10 -> +10 s
  const mig1 = calcSessionMigration({ restoreS: 1, rounds: 40 });
  const mig2 = calcSessionMigration({ restoreS: 2, rounds: 40 });

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          想把计算留在端侧省流量，先查特征有没有膨胀：<code>Qwen3-VL-4B</code> 的完整视觉特征高达 <strong>8.192 MB</strong>，是压缩原图（0.8 MB）的 <strong>10×</strong>，慢网上先算反而更惨。而把会话迁到更快的设备需要 <strong>20 轮</strong>才能赚回传输与恢复成本；跨 Wi-Fi 强行跑 <code>TP=2</code> 更会撞上每 token 144 次同步启动的延迟墙。
        </p>
        <div className="step-lead-meta">
          <span><code>WAN</code>（Wide Area Network，广域网）/ <code>CX-7</code>（ConnectX-7 400G 网卡）</span>
          <span><code>Split Computing</code>（端云切分计算）/ <code>Session Migration</code>（会话热迁移）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何“先在手机上算一半”反而更慢？</strong>
          <p>JPEG/WebP 压缩后的原图只有 <code>0.8 MB</code>，但过完视觉编码器后的浮点特征张量往往膨胀到 <code>8.192 MB</code>（整整 <strong>10 倍</strong>）。在弱网下先算再传，不仅多耗手机电量，还要多堵 10 倍上传时间。同理，张量并行（TP=2）每吐 1 个词要同步 144 次，把 Wi-Fi 的 <code>134 μs</code> 延迟放大成灾难。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>判断端云切分永远先比较“原图体积 vs 中间特征体积”；判断要不要把长对话迁移到更快设备，则用<strong>回本轮数 <code>N* = ⌈M / Δt⌉</code></strong>（一次性搬运费 ÷ 每轮省下的秒数）——短对话（&lt; 20 轮）原地跑完最划算，长对话才值得迁移。</p>
        </div>
      </div>

      {/* Lab A: Encoder Split Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">结构对照 · 视觉编码器放哪边？（原图 0.8 MB vs 完整 DeepStack 特征 8.192 MB）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${linkMode === 'wan' ? 'active' : ''}`} onClick={() => setLinkMode('wan')}>
            慢速广域网 (6.4 Mbit/s)
          </button>
          <button type="button" className={`seg-btn ${linkMode === 'cx7' ? 'active' : ''}`} onClick={() => setLinkMode('cx7')}>
            机房内 400G CX-7 (50 GB/s)
          </button>
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">远端编码（传压缩图）</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>
              {linkMode === 'wan' ? `${enc.remoteS.toFixed(2)} s` : `${(enc.remoteS * 1000).toFixed(2)} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">端侧编码（传 8.19MB 特征）</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>
              {linkMode === 'wan' ? `${enc.localS.toFixed(2)} s` : `${(enc.localS * 1000).toFixed(2)} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">纯传输耗时差额</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>
              {linkMode === 'wan' ? `${(enc.txGapMs / 1000).toFixed(2)} s` : `${enc.txGapMs.toFixed(2)} ms`}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div className="mono panel-kicker" style={{ marginBottom: 8 }}>
            独立基准对照 · 跨 Wi-Fi 跑 TP=2 张量并行同步墙（36 层 × 每 token 144 次启动 · 与上方 WAN / CX-7 切换无关）
          </div>
          <div className="vlm-kpi-grid">
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">机内 NVLink (α = 2 μs)</div>
              <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${tpNv.totalMs.toFixed(2)} ms / tok`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">跨 Wi-Fi (α = 134 μs)</div>
              <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${tpWifi.totalMs.toFixed(1)} ms / tok`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">同步启动开销倍率</div>
              <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${Math.round(tpWifi.totalMs / tpNv.totalMs)}×`}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: Session Migration Breakeven SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 会话迁移净收益曲线 G(N) = N × 0.4 − M（64 MiB · 80 Mbit/s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${restoreS === 1 ? 'active' : ''}`} onClick={() => setRestoreS(1)}>
            恢复耗时 1 s（20 轮回本）
          </button>
          <button type="button" className={`seg-btn ${restoreS === 2 ? 'active' : ''}`} onClick={() => setRestoreS(2)}>
            恢复耗时 2 s（22 轮回本）
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`剩余交互轮数 N = ${rounds} 轮 → 净节省 ${mig.netSaveS >= 0 ? '+' : ''}${mig.netSaveS.toFixed(2)} s（回本需 ${mig.breakevenRounds} 轮）`}</span>
          <input type="range" min="1" max="40" step="1" value={rounds} onChange={(e) => setRounds(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 196" width="100%" role="img" aria-label="会话迁移净节省时间随剩余轮数变化曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 16} y="12" fill="#52d1a0">恢复 1s (M=7.71s, N*=20)</text>
              <rect x={padL + 190} y="8" width="12" height="3" fill="#eab354" />
              <text x={padL + 206} y="12" fill="#eab354">恢复 2s (M=8.71s, N*=22)</text>
            </g>

            {[-10, -5, 0, 5, 10].map((g) => (
              <g key={g}>
                <line x1={padL} y1={sy(g)} x2={740 - padR} y2={sy(g)} stroke={g === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.08)'} strokeDasharray={g === 0 ? '4 3' : undefined} />
                <text x={padL - 8} y={sy(g) + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${g}s`}</text>
              </g>
            ))}
            {[0, 10, 20, 30, 40].map((n) => (
              <text key={n} x={sx(n)} y={196 - padB + 14} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${n}轮`}</text>
            ))}

            <line x1={sx(0)} y1={sy(-mig1.prepM)} x2={sx(40)} y2={sy(mig1.netSaveS)} stroke="#52d1a0" strokeWidth="2.4" />
            <line x1={sx(0)} y1={sy(-mig2.prepM)} x2={sx(40)} y2={sy(mig2.netSaveS)} stroke="#eab354" strokeWidth="2.2" strokeDasharray="6 3" />
            <circle cx={sx(rounds)} cy={sy(mig.netSaveS)} r="5.5" fill={mig.wins ? '#63d48c' : '#d4735e'} stroke="#0b0b0c" strokeWidth="1.5" />
            <text x={padL + W / 2} y={190} textAnchor="middle" fill="#a19f9a" fontSize="10">剩余交互轮数 N · 零线以上代表迁移净赚</text>
          </svg>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：跨设备净差与回本公式">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="视觉编码放置判据"
            tone="#d4735e"
            shapeTex={String.raw`\Delta T < 0 \Rightarrow \text{端侧}`}
            tex={String.raw`\begin{aligned}
\Delta T &= T_{E,l} - T_{E,r} + T_x + \frac{S_E - S_I}{B_u}
\end{aligned}`}
            summary="慢网下先比数据量（8.192 vs 0.8 MB），快网（50 GB/s）下字节差仅 0.15 ms，再比算力和排队！"
          >
            <FormulaDetailFold title="符号逐项拆解：四项加减账如何决定端侧 vs 远端" tag="切分拆解" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>T<sub>E,l</sub> − T<sub>E,r</sub></code></strong>：端侧编码耗时减去远端编码耗时（手机算力弱，通常为正）。</li>
                <li><strong><code>T_x</code></strong>：端侧切分、序列化并打包特征矩阵的额外软件开销。</li>
                <li><strong><code>(S_E − S_I) / B_u</code></strong>：传特征（<code>8.192 MB</code>）比传压缩图（<code>0.8 MB</code>）多花的网络秒数——弱网下这一项绝对主导。结果为负才值得放端侧！</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            如果干脆把整份会话迁到更快的设备，就要用后续轮次省下的时间慢慢填平一次性迁移开销。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="迁移净收益与回本轮数"
            tone="#52d1a0"
            shapeTex={String.raw`N^* = \lceil M / \Delta t \rceil`}
            tex={String.raw`\begin{aligned}
G(N) &= N\Delta t - M \\
T_{\mathrm{start}} &= 36 \times 2 \times 2\alpha = 144\alpha
\end{aligned}`}
            summary="迁移只在切换时付一次 M；而张量并行每生成一个 token 都要重复 144 次同步启动！"
          >
            <FormulaDetailFold title="符号逐项拆解：为何 TP=2 是 36 × 2 × 2 = 144 次启动？" tag="同步频次" tone="#52d1a0" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>36 × 2 × 2α</code></strong>：<code>36</code> 层 Transformer，每层 Attention 与 FFN <code>2</code> 个子块各做 1 次 AllReduce，每次双向/环形同步计 <code>2</code> 次固定延迟 <code>α</code>。</li>
                <li><strong>Wi-Fi vs NVLink</strong>：机内 NVLink（<code>2 μs</code>）合计仅 <code>0.29 ms/tok</code>；跨 Wi-Fi（<code>134 μs</code>）直接飙到 <strong><code>19.3 ms/tok</code></strong>，还没算权重就已经把延迟烧穿。</li>
                <li><strong>迁移回本 <code>N*</code></strong>：一次性搬运+恢复耗时 <code>M</code> 除以每轮省下的时间 <code>Δt = 0.4 s</code>，向上取整得 <code>20</code> 轮（恢复 1s）或 <code>22</code> 轮（恢复 2s）。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
