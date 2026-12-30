import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH5_TECHNIQUE_LEDGER,
  calcCudaGraphTradeoff,
  calcDynamicShapeStrategies,
  calcHostGpuPipe,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function RuntimeGraphStep({ onJumpChapter }) {
  const [tHostUs, setTHostUs] = useState(20);
  const [tGpuUs, setTGpuUs] = useState(20);
  const [msgMiB, setMsgMiB] = useState(2);
  const [rCount, setRCount] = useState(75);

  const host = calcHostGpuPipe({ steps: 100, tHostUs, tGpuUs });
  const cg = calcCudaGraphTradeoff({ msgMiB, bwGBs: 1792, tGpuUs: 25, launchSaveUs: 15 });
  const dyn = calcDynamicShapeStrategies(rCount);

  // SVG 3-line crossover chart (r: 0 -> 130)
  const padL = 58;
  const padR = 22;
  const padT = 28;
  const padB = 38;
  const W = 740 - padL - padR;
  const H = 212 - padT - padB;
  const maxR = 130;
  const maxY = 2500;
  const sx = (r) => padL + (r / maxR) * W;
  const sy = (ms) => padT + H - (Math.min(ms, maxY) / maxY) * H;

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          单卡算子优化到极致，有时总耗时却几乎不动——因为 CPU 每派 1 次活要 20 μs，GPU 算完 5 μs 只能干等（<strong>Host-bound</strong>）。哪怕开启 <strong>CUDA Graph</strong> 省掉发射费，大输入拷贝（2X 字节）超过 <strong>12.82 MiB</strong> 也会倒亏；动态形状则要在通用、2 的幂次分桶与精确特化之间卡住拐点。
        </p>
        <div className="step-lead-meta">
          <span><code>Host-bound</code>（主机端受限：CPU 派活速度拖慢 GPU）</span>
          <span><code>CUDA Graph</code>（计算图录制重放：一次提交整串 Kernel，绑死固定显存地址）</span>
          <span><code>D2D Copy</code>（Device-to-Device 显存内部拷贝：读 X + 写 X = 2X 字节）</span>
        </div>
      </div>

      {/* Lab A: Host-Bound & CUDA Graph */}
      <div className="panel-box">
        <div className="mono panel-kicker">瓶颈定位 · Host-Bound 伪瓶颈（N=100 步） & CUDA Graph 拷贝拐点</div>
        <div className="sub-toolbar">
          <button type="button" className="seg-btn" onClick={() => { setTHostUs(20); setTGpuUs(20); }}>
            基线 (CPU 20 / GPU 20)
          </button>
          <button type="button" className="seg-btn" onClick={() => { setTHostUs(20); setTGpuUs(5); }}>
            猛优化 GPU 4× (20 / 5)
          </button>
          <button type="button" className="seg-btn" onClick={() => { setTHostUs(5); setTGpuUs(20); }}>
            优化 CPU 调度 (5 / 20)
          </button>
          <button type="button" className="seg-btn" onClick={() => { setTHostUs(5); setTGpuUs(5); }}>
            双优化 (5 / 5)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">同步串行耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#8c8a85' }}>{`${host.tSerialUs.toLocaleString()} μs`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">异步流水耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${host.tPipeUs.toLocaleString()} μs`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前真正瓶颈</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.84rem', color: tHostUs > tGpuUs ? '#d4735e' : '#63d48c' }}>
              {host.bottleneck}
            </div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          {(() => {
            const steps = 5;
            const hStart = [];
            const hEnd = [];
            const gStart = [];
            const gEnd = [];
            for (let i = 0; i < steps; i += 1) {
              hStart[i] = i * tHostUs;
              hEnd[i] = hStart[i] + tHostUs;
              gStart[i] = Math.max(hEnd[i], i > 0 ? gEnd[i - 1] : 0);
              gEnd[i] = gStart[i] + tGpuUs;
            }
            const tEnd = gEnd[steps - 1];
            const plotX = 106;
            const plotW = 612;
            const tx = (t) => plotX + (t / tEnd) * plotW;
            const tw = (dt) => Math.max(0, (dt / tEnd) * plotW);
            const isHostBound = tHostUs > tGpuUs;
            const statusText = isHostBound
              ? `GPU 干等 CPU (Host-bound! 每步等 ${tHostUs - tGpuUs} μs)`
              : tHostUs < tGpuUs
                ? 'Compute-bound 吃满'
                : '主从恰好平衡 · 吃满';
            const statusColor = isHostBound ? '#d4735e' : tHostUs < tGpuUs ? '#52d1a0' : '#eab354';
            return (
              <svg viewBox="0 0 740 140" width="100%" role="img" aria-label="CPU 发射轨与 GPU 执行轨异步流水双轨时序图">
                <defs>
                  <pattern id="ch5-rt-gap" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(212,115,94,0.45)" strokeWidth="2" />
                  </pattern>
                </defs>

                <text x={plotX} y="18" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">前 5 步异步流水（K0..K4）</text>
                <text x={plotX + plotW} y="18" textAnchor="end" fill={statusColor} fontSize="9.6" fontWeight="700" fontFamily="var(--mono)">
                  {statusText}
                </text>

                <text x="16" y="48" fill="#7ab3f8" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">CPU 发射轨</text>
                <text x="16" y="94" fill="#52d1a0" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">GPU 执行轨</text>

                <rect x={plotX} y="32" width={plotW} height="24" rx="4" fill="rgba(255,255,255,0.025)" />
                <rect x={plotX} y="78" width={plotW} height="24" rx="4" fill="rgba(255,255,255,0.025)" />

                {/* Initial GPU warmup waiting for K0 launch */}
                <rect x={plotX} y="78" width={tw(hEnd[0])} height="24" rx="2" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 2" />
                {tw(hEnd[0]) >= 36 && (
                  <text x={plotX + tw(hEnd[0]) / 2} y="93" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">等 K0</text>
                )}

                {[0, 1, 2, 3, 4].map((i) => {
                  const wh = tw(tHostUs);
                  const wg = tw(tGpuUs);
                  const gapStart = i > 0 ? gEnd[i - 1] : 0;
                  const gapDur = i > 0 ? gStart[i] - gEnd[i - 1] : 0;
                  const gapW = tw(gapDur);
                  return (
                    <g key={i}>
                      {/* CPU launch block */}
                      <rect x={tx(hStart[i])} y="32" width={wh} height="24" rx="3" fill="rgba(122,179,248,0.24)" stroke="#7ab3f8" strokeWidth="1.1" />
                      {wh >= 22 && (
                        <text x={tx(hStart[i]) + wh / 2} y="47" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`K${i}`}</text>
                      )}

                      {/* Dispatch line CPU end -> GPU start */}
                      <line x1={tx(hEnd[i])} y1="56" x2={tx(gStart[i])} y2="78" stroke="rgba(122,179,248,0.45)" strokeWidth="1" strokeDasharray="2 2" />
                      <circle cx={tx(gStart[i])} cy="78" r="2.2" fill="#7ab3f8" />

                      {/* Host-bound idle gap on GPU rail */}
                      {gapDur > 0.01 && (
                        <g>
                          <rect x={tx(gapStart)} y="78" width={gapW} height="24" fill="url(#ch5-rt-gap)" stroke="#d4735e" strokeWidth="1" strokeDasharray="3 2" />
                          {gapW >= 34 && (
                            <text x={tx(gapStart) + gapW / 2} y="93" textAnchor="middle" fill="#d4735e" fontSize="8.2" fontWeight="700" fontFamily="var(--mono)">干等</text>
                          )}
                        </g>
                      )}

                      {/* GPU execute block */}
                      <rect x={tx(gStart[i])} y="78" width={wg} height="24" rx="3" fill="rgba(82,209,160,0.28)" stroke="#52d1a0" strokeWidth="1.1" />
                      {wg >= 22 && (
                        <text x={tx(gStart[i]) + wg / 2} y="93" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`K${i}`}</text>
                      )}
                    </g>
                  );
                })}

                {/* Time axis */}
                <line x1={plotX} y1="116" x2={plotX + plotW} y2="116" stroke="rgba(255,255,255,0.2)" />
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const px = plotX + f * plotW;
                  return (
                    <g key={f}>
                      <line x1={px} y1="116" x2={px} y2="120" stroke="rgba(255,255,255,0.25)" />
                      <text x={px} y="132" textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'} fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                        {`${(f * tEnd).toFixed(0)} μs`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            );
          })()}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${msgMiB === 2 ? 'active' : ''}`} onClick={() => setMsgMiB(2)}>
            小输入 X = 2 MiB (净赚)
          </button>
          <button type="button" className={`seg-btn ${msgMiB === 16 ? 'active' : ''}`} onClick={() => setMsgMiB(16)}>
            大输入 X = 16 MiB (倒亏！)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`CUDA Graph 外部输入体积 X：${msgMiB} MiB（盈亏点 X* = ${cg.xStarMiB.toFixed(2)} MiB）`}</span>
          <input type="range" min="1" max="24" step="1" value={msgMiB} onChange={(e) => setMsgMiB(Number(e.target.value))} />
        </div>
        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: cg.worthIt ? '#63d48c' : '#d4735e' }}>
            {`Eager ${cg.tEagerUs.toFixed(1)} μs vs CUDA Graph ${cg.tGraphUs.toFixed(2)} μs（D2D 拷贝 ${cg.copyUs.toFixed(2)} μs）`}
          </strong>
          <span>
            {cg.worthIt ? ` → 净省 ${cg.deltaUs.toFixed(2)} μs，建议开启！` : ` → 反慢 ${Math.abs(cg.deltaUs).toFixed(2)} μs，关掉 Graph 更划算！`}
          </span>
        </div>
      </div>

      {/* Lab B: Dynamic Shape Bucketing Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">策略交点 · 动态形状 M=5632 三策略对比（通用 vs 分桶 8192 vs 精确特化）</div>

        <div className="vlm-slider-row">
          <span className="mono">{`运行组数 r：${rCount} 组 → 当前最优：${dyn.best}`}</span>
          <input type="range" min="1" max="130" step="1" value={rCount} onChange={(e) => setRCount(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 212" width="100%" role="img" aria-label="动态形状通用分桶特化三策略耗时交叉图">
            {[0, 500, 1000, 1500, 2000, 2500].map((ms) => (
              <g key={ms}>
                <line x1={padL} y1={sy(ms)} x2={740 - padR} y2={sy(ms)} stroke="rgba(255,255,255,0.06)" />
                <text x={padL - 8} y={sy(ms) + 3.5} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{ms}</text>
              </g>
            ))}
            <text x={padL - 8} y={16} textAnchor="end" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">ms</text>

            {[0, 30, 60, 90, 120].map((r) => (
              <g key={r}>
                <line x1={sx(r)} y1={padT} x2={sx(r)} y2={212 - padB} stroke="rgba(255,255,255,0.06)" />
                <text x={sx(r)} y={212 - padB + 15} textAnchor="middle" fill="#8c8a85" fontSize="10" fontFamily="var(--mono)">{r}</text>
              </g>
            ))}
            <line x1={padL} y1={padT} x2={padL} y2={212 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={212 - padB} x2={740 - padR} y2={212 - padB} stroke="rgba(255,255,255,0.28)" />

            <line x1={sx(0)} y1={sy(100)} x2={sx(maxR)} y2={sy(100 + 17 * maxR)} stroke="#d4735e" strokeWidth="2" />
            <line x1={sx(0)} y1={sy(400)} x2={sx(maxR)} y2={sy(400 + 12.4 * maxR)} stroke="#eab354" strokeWidth="2" />
            <line x1={sx(0)} y1={sy(900)} x2={sx(maxR)} y2={sy(900 + 6.8 * maxR)} stroke="#52d1a0" strokeWidth="2" />

            <circle cx={sx(dyn.rCross1)} cy={sy(100 + 17 * dyn.rCross1)} r="4.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.2" />
            <circle cx={sx(dyn.rCross2)} cy={sy(400 + 12.4 * dyn.rCross2)} r="4.5" fill="#52d1a0" stroke="#0b0b0c" strokeWidth="1.2" />
            <text x={sx(dyn.rCross1)} y={sy(100 + 17 * dyn.rCross1) - 10} textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">r=65.2</text>
            <text x={sx(dyn.rCross2)} y={sy(400 + 12.4 * dyn.rCross2) - 10} textAnchor="middle" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">r=89.3</text>

            <line x1={sx(rCount)} y1={padT} x2={sx(rCount)} y2={212 - padB} stroke="rgba(242,239,233,0.45)" strokeDasharray="3 3" />

            <text x={padL + 6} y={16} textAnchor="start" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">■ 通用 100+17r</text>
            <text x={padL + 176} y={16} textAnchor="start" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">■ 分桶 400+12.4r</text>
            <text x={padL + 362} y={16} textAnchor="start" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">■ 特化 900+6.8r</text>
            <text x={padL + W / 2} y={205} textAnchor="middle" fill="#a19f9a" fontSize="10">连续执行组数 r（纵轴为总耗时 ms）</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">通用总耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${dyn.tGeneral.toFixed(0)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">分桶补齐总耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${dyn.tBucket.toFixed(0)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">精确特化总耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${dyn.tSpec.toFixed(0)} ms`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步公式"
        title="展开逐步数学式解析：CUDA Graph 输入拷贝抵消拐点 X*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="CUDA Graph 盈亏平衡体积"
            tone="#eab354"
            shapeTex={String.raw`X^* = \text{MiB}`}
            tex={String.raw`\begin{aligned}
\frac{2X}{B} &< \Delta T_{\mathrm{launch}} \\
\implies X^* &= \frac{B \times \Delta T_{\mathrm{launch}}}{2}
\end{aligned}`}
            summary="每次重放前把动态输入拷贝进 Graph 固定地址要读出 X + 写入 X = 2X 字节。只有拷贝时间小于省下来的 CPU 发射开销 ΔT_launch，开启 CUDA Graph 才真正赚到。"
            liveStrip={<span className="mono">{`1,792 GB/s × 15 μs ÷ 2 = 13.44 MB ≈ ${cg.xStarMiB.toFixed(2)} MiB`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与为何要除以 2？" tag="符号含义" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>2X ÷ B（额外拷贝时间）</div>D2D 拷贝必须先把动态输入读出来（<code>X</code>）再写进 Graph 固定地址（<code>X</code>），总共占 <code>2X</code> 字节带宽，所以反解 <code>X*</code> 要除以 <code>2</code>。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>ΔT_launch（省下的派活费）</div>整图一次发射比逐个启动 Kernel 省下的 CPU 耗时（此处约 <code>15 μs</code>）；输入越小越赚。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清每一项软件开销"
            to="端到端检验永远先看占比"
          >
            在 Qwen3 整次请求 851 ms 里，SwiGLU 仅占 2.4 ms（0.28%），提速 2.6× 整体只省 0.17%！
          </FormulaBridge>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 5 Ledger */}
      <MathDeepDive
        defaultOpen
        badge="默认展开 · 第 5 章收官速查表"
        title="8 大算子与运行时优化速查总表 & 端到端 Amdahl 提醒"
      >
        <div className="lens-explain" style={{ marginBottom: 12 }}>
          <strong style={{ color: '#eab354' }}>端到端 Amdahl 黄金提醒：</strong>
          <span>
            在 Qwen3 整次请求（<code>851 ms</code>）中，Decode SwiGLU 仅占 <code>2.4 ms (0.28%)</code>。就算把它写到极致提速 <strong>2.6×</strong>（降到 <code>0.92 ms</code>），整次请求也只快了 <strong>0.17%</strong>！动手写 Kernel 前永远先做 Profile。
          </span>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>优化技术</th>
                <th>治什么病</th>
                <th>原书核心数字</th>
                <th>核心代价 / 约束</th>
              </tr>
            </thead>
            <tbody>
              {CH5_TECHNIQUE_LEDGER.map((row) => (
                <tr key={row.tech}>
                  <td><strong>{row.tech}</strong></td>
                  <td>{row.bottleneck}</td>
                  <td className="mono">{row.keyNum}</td>
                  <td style={{ color: 'var(--ink-muted)' }}>{row.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 6 章《超节点》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              单卡里的算子和运行时已经被你榨干了。当 Qwen3-235B 连单张 141 GB H200 都装不下时，多张卡该怎么分工（TP/PP/EP/CP）才不把时间全耗在互相传话上？
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch6')}>
            <span>前往第 6 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
