import { useState } from 'react';
import {
  ASYNC_CKPT_SCENARIOS,
  STRAGGLER_TABLE,
  calcCheckpointInterval,
  calcHostJitter,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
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

  // Async checkpoint upload race timeline SVG (0 -> 60 s)
  const rPadL = 128;
  const rPadR = 26;
  const rW = 740 - rPadL - rPadR;
  const rx = (t) => rPadL + (t / 60) * rW;
  const failX = rx(50);

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          千卡集群连跑数周，故障与抖动不是例外而是日常：异步保存返回了不代表已经提交元数据，上传慢时仍可能白丢 <strong>30 秒进度</strong>；1024 卡平均每 <strong>7.9 小时</strong>挂一次，最优存档周期 <strong>τ* = 965 s</strong>；而单卡仅万分之一（<code>10<sup>-4</sup></code>）的主机抖动，在 8192 卡同步屏障上也会放大成 <strong>55.9%</strong> 步数受影响。
        </p>
        <div className="step-lead-meta">
          <span><code>MTBF</code>（Mean Time Between Failures，平均无故障时间）</span>
          <span><code>Checkpoint</code>（训练快照：权重 + 优化器状态落盘）/ <code>Straggler</code>（掉队慢节点）</span>
          <span><code>E[max]−μ</code>：N 张卡中最慢那张平均比均值慢几个标准差 σ</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：千卡集群为何“天天在修故障”？</strong>
          <p>单卡寿命很长，但 <code>1024</code> 张卡串联在同一个同步训练任务里，只要坏 1 张全员都要重启——硬件故障率直接乘以 <code>N</code>，平均每 <code>7.9 小时</code> 就会挂一次。同样地，只要 1 张卡被操作系统后台任务抖动慢了一拍，其余 <code>8191</code> 张卡都得停在 AllReduce 屏障前干等。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>保存频率太密浪费 I/O 带宽，太稀一旦掉卡白丢几十分钟进度，用 <strong>Young-Daly 公式</strong>就能求出两者之和的最低谷 <code>τ*</code>。工程上还会用异步快照把前台停顿压到 1 秒——但必须盯紧<strong>“上传完成并提交元数据”</strong>的时刻，否则接口早返回了、文件还在路上，掉卡照样回滚丢进度。</p>
        </div>
      </div>

      {/* Lab A: Async Checkpoint Upload Race & Young-Daly U-Curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 异步快照提交竞速（50 s 故障 · 前台均仅停 1 s） & Young-Daly 保存周期曲线</div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 6, marginBottom: 10 }}>
          <svg viewBox="0 0 740 148" width="100%" role="img" aria-label="异步Checkpoint上传赛跑时间轴（0到60秒，50秒故障点）">
            <g fontSize="9" fontFamily="var(--mono)">
              <rect x={rPadL} y="6" width="10" height="8" rx="2" fill="#7ab3f8" fillOpacity="0.8" />
              <text x={rPadL + 14} y="13" fill="#a19f9a">上传中</text>
              <circle cx={rPadL + 72} cy="10" r="3.5" fill="#52d1a0" />
              <text x={rPadL + 80} y="13" fill="#a19f9a">元数据提交完成</text>
              <rect x={failX - 42} y="3" width="84" height="15" rx="4" fill="rgba(212,115,94,0.16)" stroke="#d4735e" strokeWidth="1" />
              <text x={failX} y="13.5" textAnchor="middle" fill="#d4735e" fontWeight="700">50 s 故障点</text>
            </g>

            {[0, 10, 20, 30, 40, 50, 60].map((sec) => (
              <g key={sec}>
                <line
                  x1={rx(sec)}
                  y1={sec === 50 ? 19 : 24}
                  x2={rx(sec)}
                  y2="131"
                  stroke={sec === 50 ? '#d4735e' : 'rgba(255,255,255,0.06)'}
                  strokeWidth={sec === 50 ? 2 : 1}
                  strokeDasharray={sec === 50 ? '5 3' : undefined}
                />
                <text
                  x={rx(sec)}
                  y="144"
                  textAnchor="middle"
                  fill={sec === 50 ? '#d4735e' : '#8c8a85'}
                  fontSize="9"
                  fontFamily="var(--mono)"
                  fontWeight={sec === 50 ? '700' : '400'}
                >
                  {`${sec}s`}
                </text>
              </g>
            ))}

            {ASYNC_CKPT_SCENARIOS.map((sc, idx) => {
              const laneY = idx === 0 ? 48 : 98;
              const barY = laneY - 12;
              const up1Start = sc.commit1 - sc.uploadS;
              const up2Start = sc.commit2 - sc.uploadS;
              const bar1W = rx(sc.commit1) - rx(up1Start);
              const bar2W = rx(sc.commit2) - rx(up2Start);
              const missed = sc.commit2 > sc.failAt;
              const brkX1 = rx(sc.restoreAt);
              const brkX2 = rx(sc.failAt);
              const brkY = laneY + 8;

              return (
                <g key={sc.id}>
                  <text x="14" y={laneY - 3} fill={sc.color} fontSize="9.8" fontFamily="var(--mono)" fontWeight="700">
                    {sc.label}
                  </text>
                  <text x="14" y={laneY + 9} fill="#8c8a85" fontSize="8.6" fontFamily="var(--mono)">
                    {`上传 ${sc.uploadS}s · 回滚 ${sc.restoreAt}s`}
                  </text>

                  <line x1={rPadL} y1={laneY} x2={rx(60)} y2={laneY} stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />

                  {/* Snapshot #1 */}
                  <rect
                    x={rx(up1Start)}
                    y={barY}
                    width={bar1W}
                    height="12"
                    rx="3"
                    fill={missed ? '#7ab3f8' : '#52d1a0'}
                    fillOpacity="0.32"
                    stroke={missed ? '#7ab3f8' : '#52d1a0'}
                    strokeWidth="1"
                  />
                  <text
                    x={rx(up1Start) + bar1W / 2}
                    y={barY + 9}
                    textAnchor="middle"
                    fill="#eceae5"
                    fontSize="8"
                    fontFamily="var(--mono)"
                  >
                    {bar1W >= 78 ? `上传#1 (${sc.uploadS}s)` : '上传#1'}
                  </text>
                  <circle cx={rx(sc.commit1)} cy={laneY} r="3.8" fill="#52d1a0" stroke="#0b0b0c" strokeWidth="1" />
                  <text x={rx(sc.commit1)} y={barY - 4} textAnchor="middle" fill="#52d1a0" fontSize="8.2" fontFamily="var(--mono)">
                    {`${sc.commit1}s`}
                  </text>

                  {/* Snapshot #2 */}
                  <rect
                    x={rx(up2Start)}
                    y={barY}
                    width={bar2W}
                    height="12"
                    rx="3"
                    fill={missed ? '#d4735e' : '#52d1a0'}
                    fillOpacity={missed ? 0.28 : 0.45}
                    stroke={missed ? '#d4735e' : '#52d1a0'}
                    strokeWidth="1.2"
                    strokeDasharray={missed ? '3 2' : undefined}
                  />
                  <text
                    x={rx(up2Start) + bar2W / 2}
                    y={barY + 9}
                    textAnchor="middle"
                    fill="#eceae5"
                    fontSize="8"
                    fontFamily="var(--mono)"
                  >
                    {bar2W >= 96 ? '上传#2 (跨故障线)' : '上传#2'}
                  </text>
                  <circle
                    cx={rx(sc.commit2)}
                    cy={laneY}
                    r="3.8"
                    fill={missed ? '#0b0b0c' : '#52d1a0'}
                    stroke={missed ? '#d4735e' : '#0b0b0c'}
                    strokeWidth={missed ? 1.5 : 1}
                  />
                  <text
                    x={missed ? rx(sc.commit2) : rx(sc.commit2) + 2}
                    y={barY - 4}
                    textAnchor={missed ? 'middle' : 'end'}
                    fill={missed ? '#d4735e' : '#52d1a0'}
                    fontSize="8.2"
                    fontFamily="var(--mono)"
                    fontWeight="700"
                  >
                    {missed ? `${sc.commit2}s ✗` : `${sc.commit2}s ✓`}
                  </text>

                  {/* Rollback redo bracket */}
                  <path
                    d={`M${brkX1},${brkY} L${brkX1},${brkY + 5} L${brkX2},${brkY + 5} L${brkX2},${brkY}`}
                    fill="none"
                    stroke={sc.color}
                    strokeWidth="1.6"
                  />
                  <text
                    x={(brkX1 + brkX2) / 2}
                    y={brkY + 15.5}
                    textAnchor="middle"
                    fill={sc.color}
                    fontSize="9"
                    fontFamily="var(--mono)"
                    fontWeight="700"
                  >
                    {missed ? `白丢重做 ${sc.redoS} s` : `仅重做 ${sc.redoS} s`}
                  </text>
                </g>
              );
            })}

            <line x1={rPadL} y1="131" x2={rx(60)} y2="131" stroke="rgba(255,255,255,0.16)" />
          </svg>
        </div>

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
        <div className="mono panel-kicker">物理规律 · 掉队者最大值膨胀与主机 OS 抖动传染（单卡 p = 10^-4）</div>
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
            tex={String.raw`\begin{aligned}
L(\tau) &= \frac{c}{\tau} + (\lambda_{\mathrm{hw}} + \lambda_{\mathrm{spike}})\left(\frac{\tau}{2} + r\right) \\
\tau^* &= \sqrt{\frac{2c}{\lambda_{\mathrm{hw}} + \lambda_{\mathrm{spike}}}}
\end{aligned}`}
            summary="存得太勤浪费带宽 (c/τ)，存得太稀故障丢太多 (λτ/2)，对 τ 求导令两项相等就是最省时间点。"
          >
            <FormulaDetailFold title="符号逐项拆解：第 7 章 vs 本章多了哪一项故障源？" tag="跨章衔接" tone="#52d1a0" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>c / τ</code></strong>：每次保存耗费的等效停顿成本 <code>c</code> 除以间隔 <code>τ</code>，代表花在“存快照”上的时间占比。</li>
                <li><strong><code>λ_hw + λ_spike</code></strong>：硬件掉线率（<code>N / MTBF</code>）<strong>相加</strong>训练特有的 <code>λ_spike</code>（损失尖峰或 NaN 被迫手动回滚的频率），因为两者都打断训练并重算平均 <code>τ/2</code> 进度。</li>
                <li><strong><code>r</code> 与最优 <code>τ*</code></strong>：<code>r</code> 是固定重启恢复耗时（不随 <code>τ</code> 变，求导后消掉）；令保存开销与重做开销相等，即得 <code>τ* = √(2c / λ_total)</code>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            除了把作业打断的硬故障，哪怕单卡万分之一的短暂迟到，也会在千卡同步屏障上被指数放大。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="同步组至少一卡迟到概率"
            tone="#d4735e"
            shapeTex={String.raw`8192\text{卡}\to 55.9\%`}
            tex={String.raw`\begin{aligned}
P(\text{有人迟到}) &= 1 - (1 - p)^N \\
p &\le 1 - 0.99^{1/N}
\end{aligned}`}
            summary="卡数扩大 16 倍（512→8192），要保持同样的 1% 稳定性，允许的单卡抖动率 p 必须同步压小 16 倍！"
          >
            <FormulaDetailFold title="符号与运算直觉：为何同步训练会被最慢 1 张卡卡死？" tag="极值直觉" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>(1 − p)<sup>N</sup></code></strong>：单卡在某一步准时完成的概率是 <code>1 − p</code>；<code>N</code> 张独立卡<strong>全部准时</strong>，必须把概率连乘 <code>N</code> 次。</li>
                <li><strong><code>1 − (1 − p)<sup>N</sup></code></strong>：只要出现 ≥ 1 张慢卡，整个 AllReduce 同步屏障就要停下来等它；当 <code>N = 8192</code>、<code>p = 10<sup>-4</sup></code> 时，受影响步数比例飙升至 <code>55.92%</code>。</li>
                <li><strong>反解单卡门禁</strong>：想把全组受抖动概率压在 <code>≤ 1%</code>，需开 <code>N</code> 次方根得出 <code>p ≤ 1 − 0.99<sup>1/N</sup></code>——卡数扩大 16×，单卡纯净度必须收紧 16×。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
