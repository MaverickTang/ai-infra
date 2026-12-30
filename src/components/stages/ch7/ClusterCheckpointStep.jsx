import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH7_NETWORK_LEDGER,
  TRAIN_1024_SCALING,
  calcYoungDaly,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function ClusterCheckpointStep({ onJumpChapter }) {
  const [ckptMin, setCkptMin] = useState(1);
  const [mtbfMin, setMtbfMin] = useState(1000);
  const [intervalMin, setIntervalMin] = useState(45);

  const yd = calcYoungDaly({ ckptMin, mtbfMin, restartMin: 5, intervalMin });

  // SVG U-curve for Young-Daly loss% (interval 5 -> 160 min)
  const padL = 52;
  const padR = 20;
  const padT = 22;
  const padB = 38;
  const W = 740 - padL - padR;
  const H = 196 - padT - padB;
  const maxI = 160;
  const pts = [];
  let maxLoss = 10;
  for (let i = 5; i <= maxI; i += 5) {
    const r = calcYoungDaly({ ckptMin, mtbfMin, restartMin: 5, intervalMin: i });
    if (r.lossPct > maxLoss) maxLoss = r.lossPct;
    pts.push({ i, loss: r.lossPct });
  }
  const yCeil = Math.min(40, Math.ceil(maxLoss * 1.1));
  const sx = (i) => padL + (i / maxI) * W;
  const sy = (l) => padT + H - (Math.min(l, yCeil) / yCeil) * H;
  const pathD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${sx(p.i).toFixed(1)},${sy(p.loss).toFixed(1)}`).join(' ');

  const optClamped = Math.min(maxI, Math.max(5, yd.iStarMin));
  const optOutOfRange = yd.iStarMin > maxI;
  const optDotLoss = optOutOfRange
    ? calcYoungDaly({ ckptMin, mtbfMin, restartMin: 5, intervalMin: optClamped }).lossPct
    : yd.optLossPct;

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          把视野拉远到千卡与万卡：给 1,024 卡训练配上 <strong>64 卡超节点</strong>后，域内预归约把跨超节点同步从 <strong>0.318 s 砍到 0.069 s</strong>（整步吞吐 <strong>+36.1%</strong>）；而规模越大越要防硬件故障——<strong>Young-Daly 公式</strong>精准算出“存太勤拖慢进度、存太稀返工惨重”的 U 型谷底最优间隔。第二幕「芯片与集群」至此收官，下一站进入推理与训练软件系统。
        </p>
        <div className="step-lead-meta">
          <span><code>MTBF</code>（Mean Time Between Failures，集群平均无故障时间）</span>
          <span><code>Checkpoint</code>（检查点快照落盘）/ <code>DP / TP</code>（数据并行 / 张量并行）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：千卡同步为何“超节点越大越快”？</strong>
          <p>在 <code>TP8×DP128</code> 训练里，若超节点只有 8 卡，所有梯度都要直接挤向较慢的跨机 RDMA 网络；一旦扩到 64 卡超节点，先在超节点高速铜缆域内完成预归约（<code>8→1</code>），跨机流量瞬间缩减 <strong>8 倍</strong>，整步同步直接从 <code>0.318 s</code> 降到 <code>0.069 s</code>。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>千卡集群的故障是常态而非意外。Checkpoint 存太勤会一直卡在写盘（<code>C/I</code> 高），存太稀掉一次卡要重做几小时（<code>I/(2·MTBF)</code> 高）。<strong>Young-Daly 最优周期 <code>I* = √(2·C·MTBF)</code></strong> 刚好落在两项相等的 U 型最低谷（本例 <code>44.7 min</code>）。</p>
        </div>
      </div>

      {/* Lab A: 1024-GPU Supernode Scaling */}
      <div className="panel-box">
        <div className="mono panel-kicker">规模收益 · 1024 卡训练 Qwen3-32B（TP8×DP128）：固定计算 0.621 s + 跨超节点 T_grad</div>
        <div className="ch4-bar-list">
          {TRAIN_1024_SCALING.map((r) => (
            <div key={r.snode} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: r.snode === 64 ? '#63d48c' : 'var(--ink)' }}>{`${r.snode} 卡超节点 (${r.supernodes} 个)`}</strong>
                <span className="mono ch4-bar-sub">{r.note}</span>
              </div>
              <div className="ch4-bar-track" style={{ display: 'flex' }}>
                <div style={{ width: `${(r.fixedS / 0.939) * 100}%`, background: '#7ab3f8' }} />
                <div style={{ width: `${(r.tGradS / 0.939) * 100}%`, background: r.snode === 8 ? '#d4735e' : '#52d1a0' }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: r.snode === 64 ? '#63d48c' : 'var(--ink-subtle)' }}>{`${r.totalS.toFixed(3)} s`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: Young-Daly Optimal Checkpoint U-curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">故障权衡 · Young-Daly 最优 Checkpoint 间隔 U 型曲线（重启固定 5 min）</div>
        <div className="sub-toolbar" style={{ marginBottom: 8 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>故障档位预设：</span>
          {[
            { id: 'base', label: '基准 (C=1m · MTBF=1000m)', c: 1, m: 1000 },
            { id: 'noisy', label: '高频故障 (C=2m · MTBF=400m)', c: 2, m: 400 },
            { id: 'slow', label: '慢存档 (C=5m · MTBF=1000m)', c: 5, m: 1000 },
          ].map((p) => {
            const on = ckptMin === p.c && mtbfMin === p.m;
            return (
              <button key={p.id} type="button" className={`seg-btn ${on ? 'active' : ''}`} onClick={() => { setCkptMin(p.c); setMtbfMin(p.m); }}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`当前设定间隔 I：${intervalMin} min（最优 I* = ${yd.iStarMin.toFixed(1)} min）`}</span>
          <input type="range" min="5" max="160" step="5" value={intervalMin} onChange={(e) => setIntervalMin(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 196" width="100%" role="img" aria-label="Young-Daly 检查点时间损耗率 U 型曲线">
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = yCeil * frac;
              const y = sy(val);
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={740 - padR} y2={y} stroke="rgba(255,255,255,0.06)" />
                  <text x={padL - 8} y={y + 3.5} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${val.toFixed(0)}%`}</text>
                </g>
              );
            })}
            {[0, 40, 80, 120, 160].map((tick) => (
              <g key={tick}>
                <line x1={sx(tick)} y1={padT} x2={sx(tick)} y2={196 - padB} stroke="rgba(255,255,255,0.06)" />
                <text x={sx(tick)} y={196 - padB + 15} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${tick}m`}</text>
              </g>
            ))}
            <line x1={padL} y1={padT} x2={padL} y2={196 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={196 - padB} x2={740 - padR} y2={196 - padB} stroke="rgba(255,255,255,0.28)" />

            <path d={pathD} fill="none" stroke="#b497f8" strokeWidth="2.2" />
            <circle cx={sx(optClamped)} cy={sy(optDotLoss)} r="5" fill="#63d48c" stroke="#0b0b0c" strokeWidth="1.4" />
            <text
              x={optOutOfRange ? sx(optClamped) - 8 : Math.min(685, Math.max(padL + 60, sx(optClamped)))}
              y={Math.max(padT + 12, sy(optDotLoss) - 10)}
              textAnchor={optOutOfRange ? 'end' : 'middle'}
              fill="#63d48c"
              fontSize="9.5"
              fontFamily="var(--mono)"
            >
              {optOutOfRange ? `最优 I*=${yd.iStarMin.toFixed(1)}m →` : `最优 I*=${yd.iStarMin.toFixed(1)}m`}
            </text>
            <line x1={sx(intervalMin)} y1={padT} x2={sx(intervalMin)} y2={196 - padB} stroke="#eab354" strokeDasharray="3 3" />
            <text x={padL + W / 2} y={189} textAnchor="middle" fill="#a19f9a" fontSize="10">Checkpoint 保存间隔 I（纵轴为时间损耗率 %）</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最优间隔 I* = √(2·C·MTBF)</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${yd.iStarMin.toFixed(1)} min`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前间隔损耗率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${yd.lossPct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">有效训练进度占比</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${yd.effPct.toFixed(2)}%`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步公式"
        title="展开逐步数学式解析：Young-Daly 最优间隔推导"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="时间损耗率与求导极小值"
            tone="#b497f8"
            shapeTex={String.raw`I^* = 44.7\text{ min}`}
            tex={String.raw`\begin{aligned}
\epsilon(I) &= \frac{C}{I} + \frac{1}{\mathrm{MTBF}}\left(\frac{I}{2} + R\right) \\
I^* &= \sqrt{2 \cdot C \cdot \mathrm{MTBF}}
\end{aligned}`}
            summary="左边 C/I 是存档开销（I 越小越疼），右边 I/(2·MTBF) 是故障平均丢掉半个周期的重算开销（I 越大越疼）。令导数为 0，立刻解出几何平均谷底！"
            liveStrip={<span className="mono">{`√(2 × ${ckptMin} × ${mtbfMin}) = ${yd.iStarMin.toFixed(1)} min`}</span>}
          >
            <FormulaDetailFold title="逐符号拆解（含 R 定义）+ 当前参数实算验算" tag="求导寻优" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#b497f8' }}>C（单次存档耗时）与 I（存档间隔）</div>
                  每跑 <code>I</code> 分钟停下来写一次 Checkpoint（耗时 <code>C</code> 分钟），因此正常存档的时间损耗率是 <code>C ÷ I</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>MTBF（平均故障间隔）与 I/2（平均白干量）</div>
                  假设故障随机均匀落在两次存档之间，每次坏卡平均丢掉<strong>半个间隔</strong>（<code>I/2</code> 分钟）的进度，乘上故障频率 <code>1/MTBF</code> 即重算损耗。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>R（重启恢复时间 Restart time）</div>
                  故障发生后重新拉起集群、加载最近存档所需的固定耗时（本实验固定取 <strong><code>R = 5 min</code></strong>）。它是常数，对 <code>I</code> 求导时消失，不影响最优间隔 <code>I*</code>，但会抬高总损耗底线。
                </div>
              </div>
              <p>
                <strong>当前代入（C = {ckptMin}m, MTBF = {mtbfMin}m, R = 5m, I = {intervalMin}m）：</strong>
                存档损耗 = <code>{ckptMin}/{intervalMin} = {((ckptMin / intervalMin) * 100).toFixed(2)}%</code>；
                故障重算+重启损耗 = <code>({intervalMin / 2} + 5)/{mtbfMin} = {(((intervalMin / 2 + 5) / mtbfMin) * 100).toFixed(2)}%</code>；
                合计损耗 <strong>{yd.lossPct.toFixed(2)}%</strong>（最优谷底 <code>I* = √(2×{ckptMin}×{mtbfMin}) = {yd.iStarMin.toFixed(1)} min</code> 时为 <strong>{yd.optLossPct.toFixed(2)}%</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 7 Ledger */}
      <MathDeepDive
        defaultOpen
        badge="默认展开 · 第 7 章收官速查表"
        title="8 大数据中心网络瓶颈与破局手段总表（Part 2 完结）"
      >
        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>技术 / 机制</th>
                <th>解决什么病</th>
                <th>原书核心数字</th>
                <th>核心代价 / 约束</th>
              </tr>
            </thead>
            <tbody>
              {CH7_NETWORK_LEDGER.map((r) => (
                <tr key={r.tech}>
                  <td><strong>{r.tech}</strong></td>
                  <td>{r.problem}</td>
                  <td className="mono">{r.num}</td>
                  <td style={{ color: 'var(--ink-muted)' }}>{r.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>进入第三幕 · 第 8 章《推理优化》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              第二幕「芯片与集群」（Ch4–Ch7）全部打通！接下来回到线上业务最前线：Continuous Batching、PagedAttention、前缀复用与推测解码怎么让推理又快又省？
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch8')}>
            <span>前往第 8 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
