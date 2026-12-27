import { useState } from 'react';
import {
  ASYNC_CKPT_SCENARIOS,
  STRAGGLER_TABLE,
  calcCheckpointInterval,
  calcHostJitter,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

const TAU_SAMPLES = [200, 300, 500, 700, 900, 1200, 1500, 1800, 2400, 3000];

export default function CheckpointStragglerStep() {
  const [gpus, setGpus] = useState(1024);
  const [tauSec, setTauSec] = useState(900);
  const [spikeDays, setSpikeDays] = useState(0);
  const [jitterGpus, setJitterGpus] = useState(8192);

  const ck = calcCheckpointInterval({ gpus, tauSec, spikeDays });
  const jit = calcHostJitter({ gpus: jitterGpus, pSingle: 1e-4 });

  // U-curve SVG for Checkpoint overhead
  const padL = 54;
  const padR = 24;
  const padT = 32;
  const padB = 34;
  const W = 740 - padL - padR;
  const H = 200 - padT - padB;
  const pts = TAU_SAMPLES.map((t) => calcCheckpointInterval({ gpus, tauSec: t, spikeDays }));
  const maxPct = Math.max(8, ...pts.map((p) => p.totalPct));
  const sx = (t) => padL + ((t - 200) / (3000 - 200)) * W;
  const sy = (v) => padT + H - (Math.min(maxPct, v) / maxPct) * H;
  const pathTotal = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.tauSec).toFixed(1)},${sy(p.totalPct).toFixed(1)}`).join(' ');
  const pathSave = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.tauSec).toFixed(1)},${sy(p.savePct).toFixed(1)}`).join(' ');
  const pathRedo = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.tauSec).toFixed(1)},${sy(p.redoPct).toFixed(1)}`).join(' ');

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={4} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>① 为什么异步保存返回了还是丢进度？</strong>
          前台复制只要 <code>0.5 s</code>，但只有<strong>后台上传并提交元数据</strong>后快照才生效！<code>7 GB/s</code> 遇到 50s 故障只能回滚到 20s（重做 <strong>30 s</strong>）；<code>20 GB/s</code> 只需重做 <strong>10 s</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 1024 卡多久存一次档最省？</strong>
          每卡 337 天挂一次，千卡每 <strong>7.9 小时</strong>必挂！代入 Young-Daly 得 <strong>τ* = 965 s（约 16 分钟）</strong>，总附加损失压低至 <strong>3.8%</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 万分之一的主机抖动有多可怕？</strong>
          只要一个 rank 迟到全组都得干等！<code>p=10^-4</code> 在 512 卡只有 <strong>4.99%</strong> 同步受影响，到 <strong>8192 卡飙升到 55.9%</strong>——绑核与核隔离直接拉回 5–10% 吞吐！
        </div>
      </div>

      {/* Lab A: Async Checkpoint Upload Race & Young-Daly U-Curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 异步快照提交竞速（50 s 故障 · 前台均仅停 1 s） & Young-Daly 保存周期曲线</div>
        <div className="ch4-bar-list">
          {ASYNC_CKPT_SCENARIOS.map((sc) => (
            <div key={sc.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: sc.color }}>{sc.label}</strong>
                <span className="mono ch4-bar-sub">{`第 2 份提交于 ${sc.commit2}s → 退回 ${sc.restoreAt}s`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(sc.redoS / 35) * 100}%`, background: sc.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: sc.color }}>{`重做 ${sc.redoS}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>s</span>
              </div>
            </div>
          ))}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${gpus === 48 ? 'active' : ''}`} onClick={() => setGpus(48)}>48 卡 (MTBF 7天)</button>
          <button type="button" className={`seg-btn ${gpus === 1024 ? 'active' : ''}`} onClick={() => setGpus(1024)}>1024 卡 (MTBF 7.9h)</button>
          <button type="button" className={`seg-btn ${spikeDays === 0 ? 'active' : ''}`} onClick={() => setSpikeDays(0)}>仅硬件故障</button>
          <button type="button" className={`seg-btn ${spikeDays === 7 ? 'active' : ''}`} onClick={() => setSpikeDays(7)}>叠加 7 天/次 loss 尖峰</button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`保存间隔 τ = ${tauSec} s（最优 τ* = ${ck.tauStarSec.toFixed(0)} s）→ 总损失 ${ck.totalPct.toFixed(2)}%`}</span>
          <input type="range" min="300" max="2400" step="100" value={tauSec} onChange={(e) => setTauSec(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 200" width="100%" role="img" aria-label="Checkpoint保存成本与故障重做U型曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 16} y="12" fill="#52d1a0">总损失 L(τ)</text>
              <rect x={padL + 115} y="8" width="12" height="3" fill="#7ab3f8" />
              <text x={padL + 131} y="12" fill="#7ab3f8">保存开销 c/τ</text>
              <rect x={padL + 230} y="8" width="12" height="3" fill="#d4735e" />
              <text x={padL + 246} y="12" fill="#d4735e">重做开销 λτ/2</text>
              <text x={740 - padR} y="12" textAnchor="end" fill="#eab354">{`最优点 τ*=${ck.tauStarSec.toFixed(0)}s`}</text>
            </g>

            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const v = maxPct * f;
              return (
                <g key={f}>
                  <line x1={padL} y1={sy(v)} x2={740 - padR} y2={sy(v)} stroke="rgba(255,255,255,0.08)" />
                  <text x={padL - 8} y={sy(v) + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${v.toFixed(1)}%`}</text>
                </g>
              );
            })}
            {[300, 900, 1500, 1800, 2400, 3000].map((t) => (
              <text key={t} x={sx(t)} y={200 - padB + 14} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${t}s`}</text>
            ))}

            <path d={pathSave} fill="none" stroke="#7ab3f8" strokeWidth="1.8" strokeDasharray="4 3" />
            <path d={pathRedo} fill="none" stroke="#d4735e" strokeWidth="1.8" strokeDasharray="4 3" />
            <path d={pathTotal} fill="none" stroke="#52d1a0" strokeWidth="2.5" />
            <circle cx={sx(tauSec)} cy={sy(ck.totalPct)} r="5.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />

            <text x={padL + W / 2} y={194} textAnchor="middle" fill="#a19f9a" fontSize="10">Checkpoint 保存间隔 τ (s) · 纵轴为附加时间损失占比</text>
          </svg>
        </div>

        <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          真实账单警示：小米 MiMo-V2.6 Pro RL 训练共重启 14 次，中断累计 30.1 h（占 23.6%），约折合 61.9 万美元；仅将中断减半即可省下约 31 万美元！
        </div>
      </div>

      {/* Lab B: Host OS Jitter & Straggler */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 掉队者最大值膨胀与主机 OS 抖动传染（单卡 p = 10^-4）</div>
        <div className="sub-toolbar">
          {[8, 48, 512, 1024, 8192].map((g) => (
            <button key={g} type="button" className={`seg-btn ${jitterGpus === g ? 'active' : ''}`} onClick={() => setJitterGpus(g)}>
              {`${g} 卡`}
            </button>
          ))}
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${jitterGpus} 卡同步被拖慢概率`}</div>
            <div className="vlm-kpi-val" style={{ color: jit.affectedPct > 20 ? '#d4735e' : '#eab354' }}>{`${jit.affectedPct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">压到 ≤1% 需单卡 p</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{jit.pMaxFor1Pct.toExponential(2)}</div>
          </div>
        </div>
        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>卡数 N</th>
                <th>E[max]−μ (倍 σ)</th>
                <th>σ = 2% 时每步耗时</th>
                <th>σ = 5% 时每步耗时</th>
              </tr>
            </thead>
            <tbody>
              {STRAGGLER_TABLE.map((r) => (
                <tr key={r.gpus}>
                  <td className="mono"><strong>{`${r.gpus} 卡`}</strong></td>
                  <td className="mono">{`${r.zScore.toFixed(2)}σ`}</td>
                  <td className="mono">{`${r.s2.toFixed(1)} s`}</td>
                  <td className="mono" style={{ color: '#d4735e' }}>{`${r.s5.toFixed(1)} s`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：Young-Daly 保存周期与抖动传染">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="含损失尖峰回滚的 Young-Daly 周期"
            tone="#52d1a0"
            shapeTex={String.raw`\tau^* = 965\text{ s}`}
            tex={String.raw`L(\tau) = \frac{c}{\tau} + (\lambda_{\mathrm{hw}} + \lambda_{\mathrm{spike}})\left(\frac{\tau}{2} + r\right), \quad \tau^* = \sqrt{\frac{2c}{\lambda_{\mathrm{hw}} + \lambda_{\mathrm{spike}}}}`}
            summary="存得太勤浪费带宽 (c/τ)，存得太稀故障丢太多 (λτ/2)，对 τ 求导令两项相等就是最省时间点。"
          />
          <FormulaBridge>
            除了把作业打断的硬故障，哪怕单卡万分之一的短暂迟到，也会在千卡同步屏障上被指数放大。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="同步组至少一卡迟到概率"
            tone="#d4735e"
            shapeTex={String.raw`8192\text{卡}\to 55.9\%`}
            tex={String.raw`P(\text{有人迟到}) = 1 - (1 - p)^N, \quad p \le 1 - 0.99^{1/N}`}
            summary="卡数扩大 16 倍（512→8192），要保持同样的 1% 稳定性，允许的单卡抖动率 p 必须同步压小 16 倍！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
