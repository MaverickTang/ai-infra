import { useState } from 'react';
import {
  calcEncoderSplit,
  calcSessionMigration,
  calcTpWifiSync,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 端侧先算特征为啥反慢 10 倍？</strong>
          截图压缩后仅 <strong>0.8 MB（传 1.00s）</strong>；Qwen3-VL-4B 完整视觉特征（含 3 组 DeepStack）暴涨到 <strong>8.192 MB（传 10.24s）</strong>——慢链路上先算反而更惨！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 会话迁移几轮才回本？</strong>
          64 MiB 走 <code>80 Mbit/s</code> + <code>1s</code> 恢复 = <strong>7.71 s</strong>。每轮快 <code>0.4 s</code>，要到第 <strong>20 轮</strong>才开始赚；恢复多花 1 秒，回本推迟到第 <strong>22 轮</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ 跨 Wi-Fi 跑 TP=2 有多惨？</strong>
          36 层模型每 token 触发 <strong>144 次</strong>同步启动：NVLink（<code>2 μs</code>）仅 <strong>0.288 ms</strong>；换成 Wi-Fi（<code>134 μs</code>）飙升到 <strong>19.3 ms</strong>（是 4090/PRO 6000 读取下界的 2 倍+）！
        </div>
      </div>

      {/* Lab A: Encoder Split Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 视觉编码器放哪边？（原图 0.8 MB vs 完整 DeepStack 特征 8.192 MB）</div>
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
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">TP=2 (144 次启动)</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8', fontSize: '0.88rem' }}>{`${tpNv.totalMs.toFixed(2)} vs ${tpWifi.totalMs.toFixed(1)} ms`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Session Migration Breakeven SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 会话迁移净收益曲线 G(N) = N × 0.4 − M（64 MiB · 80 Mbit/s）</div>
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
            tex={String.raw`\Delta T = T_{E,l} - T_{E,r} + T_x + \frac{S_E - S_I}{B_u}`}
            summary="慢网下先比数据量（8.192 vs 0.8 MB），快网（50 GB/s）下字节差仅 0.15 ms，再比算力和排队！"
          />
          <FormulaBridge>
            如果干脆把整份会话迁到更快的设备，就要用后续轮次省下的时间慢慢填平一次性迁移开销。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="迁移净收益与回本轮数"
            tone="#52d1a0"
            shapeTex={String.raw`N^* = \lceil M / \Delta t \rceil`}
            tex={String.raw`G(N) = N\Delta t - M, \qquad T_{\mathrm{start}} = 36 \times 2 \times 2\alpha = 144\alpha`}
            summary="迁移只在切换时付一次 M；而张量并行每生成一个 token 都要重复 144 次同步启动！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
