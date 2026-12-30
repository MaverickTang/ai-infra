import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  INSTANCE_SPLIT_COMPARE,
  SIX_PARALLELISMS,
  V41_FLASH_SCALING,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function SupernodeSizingStep({ onJumpChapter }) {
  const [splitId, setSplitId] = useState('4xTP2');
  const [focusGpu, setFocusGpu] = useState(64);

  const splitItem = INSTANCE_SPLIT_COMPARE.find((s) => s.id === splitId) || INSTANCE_SPLIT_COMPARE[0];
  const focusRow = V41_FLASH_SCALING.find((r) => r.gpus === focusGpu) || V41_FLASH_SCALING[1];

  // Lab B Inverted-U chart geometry
  const px0 = 66;
  const px1 = 674;
  const py0 = 34;
  const py1 = 184;
  const xs = [142, 302, 462, 622];
  const tpsMax = 22000;
  const kvMax = 80;
  const tpsToY = (v) => py1 - (v / tpsMax) * (py1 - py0);
  const kvToY = (v) => py1 - (v / kvMax) * (py1 - py0);
  const pts = V41_FLASH_SCALING.map((r, i) => ({
    ...r,
    x: xs[i],
    y: tpsToY(r.tpsPerGpu),
    kvY: kvToY(r.freeKvGB),
  }));
  const areaPath = [
    `M ${pts[0].x} ${py1}`,
    ...pts.map((p) => `L ${p.x} ${p.y.toFixed(1)}`),
    `L ${pts[3].x} ${py1} Z`,
  ].join(' ');
  const pointTag = (g) => (g === 64 ? ' (+7.38×)' : g === 128 ? ' (平顶)' : g === 256 ? ' (回落)' : '');

  // Lab A Timeline scale (0..180 ms -> 344..704)
  const tx0 = 344;
  const tx1 = 704;
  const msToX = (ms) => tx0 + (ms / 180) * (tx1 - tx0);
  const sloX = msToX(130);

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          最后一步决定“超节点到底做多大”：服务 4 路 128K 会话时，<strong>4×TP2</strong> 全员达标且单会话只要 <code>0.238 GPU·s</code>（合并 1×TP8 反而贵 84%、单点全挂）；而在稀疏 MoE（491.9 GB）上扩到 <strong>64 卡</strong>，靠腾出 50 GB 显存多装 <strong>9.1× 并发 KV</strong> 让单卡吞吐暴涨 <strong>7.38×</strong>，但过 128 卡后通信反噬，256 卡又开始掉头向下。
        </p>
      </div>

      {/* Lab A: 4xTP2 vs 1xTP8 */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 8×H100 服务 4 路 128K 会话（截止期限 SLO ≤ 130 ms）</div>
        <div className="sub-toolbar">
          {INSTANCE_SPLIT_COMPARE.map((s) => (
            <button key={s.id} type="button" className={`seg-btn ${splitId === s.id ? 'active' : ''}`} onClick={() => setSplitId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 168"
            role="img"
            aria-label={`${splitId === '4xTP2' ? '4×TP2 独立容错与并行达标' : '1×TP8 单点连坐与串行超时'}对比图`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {/* Left panel: Fault radius */}
            <rect x="12" y="8" width="256" height="152" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <text x="140" y="25" textAnchor="middle" fill={splitId === '4xTP2' ? '#63d48c' : '#d4735e'} fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
              {splitId === '4xTP2' ? 'G0 故障 → 存活 75%（隔离）' : 'G0 故障 → 存活 0%（整组停服）'}
            </text>

            {splitId === '4xTP2' ? (
              <g>
                {[0, 1, 2, 3].map((inst) => {
                  const col = inst % 2;
                  const row = Math.floor(inst / 2);
                  const bx = 24 + col * 120;
                  const by = 38 + row * 56;
                  const failed = inst === 0;
                  return (
                    <g key={`inst-${inst}`}>
                      <rect
                        x={bx} y={by} width="112" height="46" rx="5"
                        fill={failed ? 'rgba(212,115,94,0.12)' : 'rgba(99,212,140,0.09)'}
                        stroke={failed ? '#d4735e' : '#63d48c'}
                        strokeWidth="1.4"
                        strokeDasharray={failed ? '4 2' : undefined}
                      />
                      <circle cx={bx + 26} cy={by + 20} r="11" fill={failed ? '#d4735e33' : '#17171a'} stroke={failed ? '#d4735e' : '#63d48c'} strokeWidth="1.2" />
                      <text x={bx + 26} y={by + 23.5} textAnchor="middle" fill={failed ? '#d4735e' : '#f2efe9'} fontSize="8.2" fontFamily="var(--mono)">
                        {failed ? 'G0×' : `G${inst * 2}`}
                      </text>
                      <line x1={bx + 38} y1={by + 20} x2={bx + 54} y2={by + 20} stroke={failed ? '#d4735e' : '#63d48c'} strokeWidth="1.2" />
                      <circle cx={bx + 66} cy={by + 20} r="11" fill="#17171a" stroke={failed ? '#d4735e' : '#63d48c'} strokeWidth="1.2" />
                      <text x={bx + 66} y={by + 23.5} textAnchor="middle" fill="#f2efe9" fontSize="8.2" fontFamily="var(--mono)">
                        {`G${inst * 2 + 1}`}
                      </text>
                      <text x={bx + 94} y={by + 23.5} textAnchor="middle" fill={failed ? '#d4735e' : '#63d48c'} fontSize="7.6" fontFamily="var(--mono)">
                        {failed ? '停' : '活'}
                      </text>
                      <text x={bx + 56} y={by + 40} textAnchor="middle" fill={failed ? '#d4735e' : '#a19f9a'} fontSize="7.4" fontFamily="var(--mono)">
                        {`TP2 实例 ${inst + 1}`}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : (
              <g>
                <rect x="24" y="38" width="232" height="106" rx="6" fill="rgba(212,115,94,0.11)" stroke="#d4735e" strokeWidth="1.8" strokeDasharray="5 3" />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((g) => {
                  const col = g % 4;
                  const row = Math.floor(g / 4);
                  const gx = 54 + col * 57;
                  const gy = 64 + row * 39;
                  return (
                    <g key={`tp8-g-${g}`}>
                      {col < 3 && <line x1={gx + 13} y1={gy} x2={gx + 44} y2={gy} stroke="#d4735e" strokeWidth="1" strokeOpacity="0.65" />}
                      {row === 0 && <line x1={gx} y1={gy + 13} x2={gx} y2={gy + 26} stroke="#d4735e" strokeWidth="1" strokeOpacity="0.65" />}
                      <circle cx={gx} cy={gy} r="13" fill={g === 0 ? '#d4735e38' : '#17171a'} stroke="#d4735e" strokeWidth="1.4" />
                      <text x={gx} y={gy + 3.5} textAnchor="middle" fill={g === 0 ? '#d4735e' : '#f2efe9'} fontSize="8.2" fontFamily="var(--mono)">
                        {g === 0 ? 'G0×' : `G${g}`}
                      </text>
                    </g>
                  );
                })}
                <rect x="86" y="121" width="108" height="17" rx="8" fill="#0f0f11" stroke="#d4735e" strokeWidth="1" />
                <text x="140" y="132.5" textAnchor="middle" fill="#d4735e" fontSize="8" fontWeight="600" fontFamily="var(--mono)">
                  强同步连坐 · 整组停服
                </text>
              </g>
            )}

            {/* Right panel: Latency Timeline */}
            <rect x="284" y="8" width="444" height="152" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <text x="298" y="25" fill="#a19f9a" fontSize="9.4" fontFamily="var(--mono)">
              {splitId === '4xTP2' ? '4 路会话并行执行（全员 ≤ 130 ms）' : '4 路会话串行排队（第 4 路冲破 SLO）'}
            </text>
            {splitId === '1xTP8' && (
              <text x="716" y="25" textAnchor="end" fill="#eab354" fontSize="7.8" fontFamily="var(--mono)">
                虚框=排队 · 实条=执行
              </text>
            )}

            {/* Grid ticks */}
            {[0, 60, 120, 180].map((ms) => (
              <g key={`ms-t-${ms}`}>
                <line x1={msToX(ms)} y1="36" x2={msToX(ms)} y2="132" stroke="rgba(255,255,255,0.08)" strokeDasharray={ms === 0 ? undefined : '3 3'} />
                <text x={msToX(ms)} y="147" textAnchor="middle" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">{`${ms}`}</text>
              </g>
            ))}
            <text x={(tx0 + tx1) / 2} y="156" textAnchor="middle" fill="#6c6a66" fontSize="7.4" fontFamily="var(--mono)">ms</text>

            {/* SLO red line */}
            <line x1={sloX} y1="32" x2={sloX} y2="136" stroke="#d4735e" strokeWidth="1.8" strokeDasharray="4 2" />
            <text x={sloX} y="147" textAnchor="middle" fill="#d4735e" fontSize="8" fontWeight="600" fontFamily="var(--mono)">130</text>
            <text x={sloX + 4} y="41" fill="#d4735e" fontSize="7.8" fontWeight="600" fontFamily="var(--mono)">SLO</text>

            {[0, 1, 2, 3].map((s) => {
              const ry = 46 + s * 22;
              if (splitId === '4xTP2') {
                return (
                  <g key={`par-s-${s}`}>
                    <text x="336" y={ry + 11} textAnchor="end" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">{`会话${s + 1}`}</text>
                    <rect x={tx0} y={ry} width={msToX(119.1) - tx0} height="14" rx="2" fill="#63d48c" fillOpacity="0.82" />
                    <text x={msToX(119.1) - 6} y={ry + 10.5} textAnchor="end" fill="#0b0b0c" fontSize="7.6" fontWeight="700" fontFamily="var(--mono)">
                      119.1 ms ✓
                    </text>
                  </g>
                );
              }
              const waitEnd = s * 26;
              const runEnd = 86.7 + s * 26;
              const isLast = s === 3;
              return (
                <g key={`ser-s-${s}`}>
                  <text x="336" y={ry + 11} textAnchor="end" fill={isLast ? '#d4735e' : '#a19f9a'} fontSize="8.4" fontFamily="var(--mono)">{`会话${s + 1}`}</text>
                  {waitEnd > 0 && (
                    <rect x={tx0} y={ry} width={msToX(waitEnd) - tx0} height="14" rx="2" fill="rgba(234,179,84,0.22)" stroke="rgba(234,179,84,0.45)" strokeDasharray="2 2" />
                  )}
                  <rect
                    x={msToX(waitEnd)}
                    y={ry}
                    width={msToX(runEnd) - msToX(waitEnd)}
                    height="14"
                    rx="2"
                    fill={isLast ? '#d4735e' : '#eab354'}
                    fillOpacity={isLast ? 0.92 : 0.72}
                  />
                  {isLast && (
                    <text x={msToX(164.7) + 4} y={ry + 10.5} fill="#d4735e" fontSize="7.8" fontWeight="600" fontFamily="var(--mono)">
                      164.7 ✗
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">延迟 SLO 达标情况</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.latency}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单会话机器成本</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.cost}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">故障爆炸半径</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.fault}</div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{splitItem.note}</p>
      </div>

      {/* Lab B: V4.1 Flash Inverted-U Scaling Curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · V4.1 Flash（200K 上下文，稀疏权重 491.9 GB）单卡吞吐倒 U 曲线</div>
        <div className="sub-toolbar">
          {V41_FLASH_SCALING.map((r) => (
            <button key={r.gpus} type="button" className={`seg-btn ${focusGpu === r.gpus ? 'active' : ''}`} onClick={() => setFocusGpu(r.gpus)}>
              {`${r.gpus} 卡`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 232"
            role="img"
            aria-label={`V4.1 Flash 8 到 256 卡单卡吞吐倒 U 曲线，当前聚焦 ${focusGpu} 卡`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <defs>
              <linearGradient id="ch6s-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#63d48c" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#63d48c" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <rect x="8" y="6" width="724" height="220" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />

            {/* Top legend */}
            <circle cx="28" cy="21" r="4" fill="#63d48c" />
            <text x="37" y="24" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">单卡吞吐 (tok/s/GPU)</text>
            <rect x="176" y="17" width="10" height="8" rx="1" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="0.8" />
            <text x="191" y="24" fill="#7ab3f8" fontSize="8.8" fontFamily="var(--mono)">可放 KV 空间 (GB)</text>
            <text x="716" y="24" textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">
              点击圆点或按钮切换诊断
            </text>

            {/* Horizontal grid & Left/Right Y axes */}
            {[0, 5000, 10000, 15000, 20000].map((tv) => (
              <g key={`tps-y-${tv}`}>
                <line x1={px0} y1={tpsToY(tv)} x2={px1} y2={tpsToY(tv)} stroke="rgba(255,255,255,0.08)" strokeDasharray={tv === 0 ? undefined : '3 3'} />
                <text x={px0 - 8} y={tpsToY(tv) + 3} textAnchor="end" fill="#a19f9a" fontSize="8.2" fontFamily="var(--mono)">
                  {tv === 0 ? '0' : `${tv / 1000}k`}
                </text>
              </g>
            ))}
            {[0, 20, 40, 60, 80].map((kv) => (
              <text key={`kv-y-${kv}`} x={px1 + 8} y={kvToY(kv) + 3} fill="#7ab3f8" fillOpacity="0.8" fontSize="8.2" fontFamily="var(--mono)">
                {`${kv}G`}
              </text>
            ))}
            <line x1={px0} y1={py0} x2={px0} y2={py1} stroke="rgba(255,255,255,0.16)" />
            <line x1={px1} y1={py0} x2={px1} y2={py1} stroke="rgba(122,179,248,0.22)" />

            {/* Background KV bars */}
            {pts.map((p) => {
              const active = p.gpus === focusGpu;
              return (
                <g key={`kvbar-${p.gpus}`}>
                  <rect
                    x={p.x - 19}
                    y={p.kvY}
                    width="38"
                    height={py1 - p.kvY}
                    rx="3"
                    fill="rgba(122,179,248,0.16)"
                    stroke={active ? '#7ab3f8' : 'rgba(122,179,248,0.34)'}
                    strokeWidth={active ? 1.4 : 0.9}
                  />
                  <text
                    x={p.x}
                    y={Math.min(py1 - 5, p.kvY + 13)}
                    textAnchor="middle"
                    fill="#7ab3f8"
                    fontSize="7.6"
                    fontFamily="var(--mono)"
                    opacity={active ? 1 : 0.78}
                  >
                    {`${p.freeKvGB}G`}
                  </text>
                </g>
              );
            })}

            {/* Area fill under curve */}
            <path d={areaPath} fill="url(#ch6s-area-grad)" />

            {/* Rising/plateau segments in green, downturn 128->256 in amber */}
            <path
              d={`M ${pts[0].x} ${pts[0].y.toFixed(1)} L ${pts[1].x} ${pts[1].y.toFixed(1)} L ${pts[2].x} ${pts[2].y.toFixed(1)}`}
              fill="none"
              stroke="#63d48c"
              strokeWidth="2.8"
            />
            <path
              d={`M ${pts[2].x} ${pts[2].y.toFixed(1)} L ${pts[3].x} ${pts[3].y.toFixed(1)}`}
              fill="none"
              stroke="#eab354"
              strokeWidth="2.8"
              strokeDasharray="6 3"
            />

            {/* X axis labels & clickable data nodes */}
            {pts.map((p) => {
              const active = p.gpus === focusGpu;
              const nodeCol = p.gpus === 64 || p.gpus === 128 ? '#63d48c' : p.gpus === 256 ? '#eab354' : '#7ab3f8';
              const labelY = p.gpus === 8 ? p.y - 14 : p.y - 14;
              return (
                <g
                  key={`node-${p.gpus}`}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setFocusGpu(p.gpus)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFocusGpu(p.gpus);
                    }
                  }}
                >
                  <text
                    x={p.x}
                    y={py1 + 17}
                    textAnchor="middle"
                    fill={active ? '#f2efe9' : '#a19f9a'}
                    fontSize="9.4"
                    fontWeight={active ? '700' : '400'}
                    fontFamily="var(--mono)"
                  >
                    {`${p.gpus} 卡`}
                  </text>
                  <text
                    x={p.x}
                    y={py1 + 31}
                    textAnchor="middle"
                    fill={active ? nodeCol : '#6c6a66'}
                    fontSize="7.6"
                    fontFamily="var(--mono)"
                  >
                    {`并发 ${p.sessions} 路`}
                  </text>

                  {/* Hit area */}
                  <circle cx={p.x} cy={p.y} r="18" fill="transparent" />
                  {active && (
                    <circle cx={p.x} cy={p.y} r="12" fill={nodeCol} fillOpacity="0.22" stroke={nodeCol} strokeWidth="1.5" />
                  )}
                  <circle cx={p.x} cy={p.y} r={active ? 6.5 : 5} fill={nodeCol} stroke="#0f0f11" strokeWidth="1.8" />
                  <text
                    x={p.x}
                    y={labelY}
                    textAnchor="middle"
                    fill={active ? nodeCol : '#f2efe9'}
                    fontSize={active ? 9.6 : 8.8}
                    fontWeight="600"
                    fontFamily="var(--mono)"
                  >
                    {`${p.tpsPerGpu.toLocaleString()}${pointTag(p.gpus)}`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${focusRow.gpus} 卡 · 单卡权重 / 剩余 KV`}</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.88rem', color: '#7ab3f8' }}>
              {`${focusRow.weightGB.toFixed(1)} GB / ${focusRow.freeKvGB.toFixed(1)} GB`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">并发会话数 / 单步耗时</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.88rem', color: 'var(--ink)' }}>
              {`${focusRow.sessions} 路 / ${focusRow.stepMs} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡稳态吞吐</div>
            <div
              className="vlm-kpi-val"
              style={{
                fontSize: '0.88rem',
                color: focusRow.gpus === 64 || focusRow.gpus === 128 ? '#63d48c' : focusRow.gpus === 256 ? '#eab354' : '#7ab3f8',
              }}
            >
              {`${focusRow.tpsPerGpu.toLocaleString()} tok/s`}
            </div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: focusRow.gpus === 64 || focusRow.gpus === 128 ? '#63d48c' : focusRow.gpus === 256 ? '#eab354' : '#7ab3f8' }}>
            {`${focusRow.gpus} 卡诊断：`}
          </strong>
          <span>{focusRow.note}</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 核心权衡公式"
        title="展开逐步数学式解析：为什么单卡吞吐呈现“先暴涨后回落”的倒 U 形？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="稀疏 MoE 超节点单卡吞吐公式"
            tone="#eab354"
            shapeTex={String.raw`\text{tok/s/GPU}`}
            tex={String.raw`\begin{aligned}
\mathrm{TPS}_{\mathrm{GPU}}(N) &\propto \frac{B_{\max}(N)}{T_{\mathrm{step}}(N)}
\end{aligned}`}
            summary="8→64 卡时，分母（通信）只微增 22%，分子（并发会话数 B_max）却靠摊薄 491.9 GB 稀疏权重暴涨 9.1×，所以吞吐飙升 7.38×；128→256 卡时分子几乎不动，分母持续膨胀，曲线开始掉头！"
            liveStrip={
              <span className="mono">
                {(() => {
                  const row = V41_FLASH_SCALING.find((r) => r.gpus === focusGpu) || V41_FLASH_SCALING[1];
                  return `当前 N=${row.gpus} 卡：并发 ${row.sessions} 路 ÷ ${row.stepMs} ms → 单卡 ${row.tpsPerGpu.toLocaleString()} tok/s`;
                })()}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 倒 U 曲线两端实算对照" tag="甜点机制" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#63d48c' }}>B_max(N)（单卡可承载并发会话数）</div>
                  每扩一次超节点规模 <code>N</code>，491.9 GB 稀疏专家被更细地摊薄，每张卡腾出更多 HBM 塞入 KV 缓存；但当权重逼近 ~11 GB 时，腾显存空间见顶。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>T_step(N)（单步耗时）与 ∝（正比于）</div>
                  每一步所有活跃会话各吐 1 个 Token，分母是含计算与 All-to-All 通信的单步时间；<code>÷</code> 的结果就是单卡稳态吞吐走势。
                </div>
              </div>
              <p>
                <strong>关键节点对照：</strong>
                <code>8 → 64 卡</code>：并发 <code>37 → 335 路</code>（<strong>9.05×</strong>），单步仅 <code>14.1 → 17.25 ms</code>（<strong>1.22×</strong>），比值暴涨 <strong>7.38×</strong>（<code>2,632 → 19,420</code>）；
                <code>128 → 256 卡</code>：并发仅 <code>358 → 370 路</code>（<code>+3.4%</code>），单步却涨到 <code>20.1 ms</code>（<code>+11.0%</code>），单卡吞吐反跌回 <strong><code>18,408 tok/s</code></strong>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 6 Ledger */}
      <MathDeepDive
        defaultOpen
        badge="默认展开 · 第 6 章收官双表"
        title="V4.1 Flash 超节点规模账本 & 六大并行策略选型总表"
      >
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>协作规模 N</th>
                <th>单卡权重</th>
                <th>剩余 KV 空间</th>
                <th>并发会话数</th>
                <th>单步耗时</th>
                <th>单卡吞吐</th>
                <th>诊断</th>
              </tr>
            </thead>
            <tbody>
              {V41_FLASH_SCALING.map((r) => (
                <tr key={r.gpus}>
                  <td><strong>{`${r.gpus} 卡`}</strong></td>
                  <td className="mono">{`${r.weightGB.toFixed(1)} GB`}</td>
                  <td className="mono">{`${r.freeKvGB.toFixed(1)} GB`}</td>
                  <td className="mono">{`${r.sessions} 路`}</td>
                  <td className="mono">{`${r.stepMs} ms`}</td>
                  <td className="mono" style={{ color: r.gpus === 64 || r.gpus === 128 ? '#63d48c' : undefined }}>{`${r.tpsPerGpu.toLocaleString()}`}</td>
                  <td style={{ color: 'var(--ink-muted)' }}>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>并行策略</th>
                <th>切分维度</th>
                <th>通信原语</th>
                <th>Nested BSP 位置</th>
              </tr>
            </thead>
            <tbody>
              {SIX_PARALLELISMS.map((p) => (
                <tr key={p.id}>
                  <td><strong style={{ color: p.color }}>{p.name}</strong></td>
                  <td>{p.slice}</td>
                  <td className="mono">{p.comm}</td>
                  <td>{p.ring}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 7 章《数据中心网络》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              走出单机柜和超节点，几千张卡跨机房铺线怎么连才不堵车？Clos 胖树、多轨拓扑、RDMA 绕过 CPU 与拥塞丢包雪崩即将登场。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch7')}>
            <span>前往第 7 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
