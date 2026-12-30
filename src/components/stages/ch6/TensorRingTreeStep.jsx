import { useState } from 'react';
import {
  TP_SCALING_32B,
  calcRingVsTree,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function TensorRingTreeStep() {
  const [msgKiB, setMsgKiB] = useState(10);
  const [selectedTp, setSelectedTp] = useState(16);

  const rv = calcRingVsTree({ n: 8, msgKiB, alphaUs: 0.822, bwGBs: 450 });
  const tpRow = TP_SCALING_32B.find((r) => r.tp === selectedTp) || TP_SCALING_32B[4];
  const maxBarUs = Math.max(rv.ringUs, rv.treeUs, 1);

  // Real crossover chart geometry (0..4096 KiB, 0..68 us -> max at 4096 KiB is 60.86 us)
  const plotX0 = 366;
  const plotX1 = 706;
  const plotY0 = 34;
  const plotY1 = 174;
  const maxM = 4096;
  const maxY = 68;
  const mToX = (m) => plotX0 + (m / maxM) * (plotX1 - plotX0);
  const usToY = (u) => plotY1 - (u / maxY) * (plotY1 - plotY0);
  const sampleMs = [0, 10, 680, 1024, 2048, 3072, 4096];
  const ringPath = sampleMs.map((m, idx) => {
    const pt = calcRingVsTree({ n: 8, msgKiB: m, alphaUs: 0.822, bwGBs: 450 });
    return `${idx === 0 ? 'M' : 'L'} ${mToX(m).toFixed(1)} ${usToY(pt.ringUs).toFixed(1)}`;
  }).join(' ');
  const treePath = sampleMs.map((m, idx) => {
    const pt = calcRingVsTree({ n: 8, msgKiB: m, alphaUs: 0.822, bwGBs: 450 });
    return `${idx === 0 ? 'M' : 'L'} ${mToX(m).toFixed(1)} ${usToY(pt.treeUs).toFixed(1)}`;
  }).join(' ');
  const crossPt = calcRingVsTree({ n: 8, msgKiB: rv.crossKiB, alphaUs: 0.822, bwGBs: 450 });
  const curX = mToX(msgKiB);
  const curRingY = usToY(rv.ringUs);
  const curTreeY = usToY(rv.treeUs);
  const labelAnchor = msgKiB > 3000 ? 'end' : 'start';
  const labelDx = msgKiB > 3000 ? -8 : 8;

  // 8-GPU ring ellipse points
  const ringNodes = Array.from({ length: 8 }).map((_, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 8;
    return {
      id: `G${i}`,
      x: 156 + Math.cos(ang) * 96,
      y: 71 + Math.sin(ang) * 20,
    };
  });
  const treeLeavesX = [45, 76.5, 108, 139.5, 172.5, 204, 235.5, 267];
  const treeMidX = [60.75, 123.75, 188.25, 251.25];
  const treeUpX = [92.25, 219.75];

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          多加一倍卡并不等于快一倍：在 8 卡 H100 上，Ring 要走 <strong>14 步</strong>（怕延迟）而 Tree 只走 <strong>6 步</strong>（怕大包），拐点卡在 <strong>680 KiB</strong>。更要紧的是，跨出单机走 50 GB/s 网卡跑 <strong>128 次 AllReduce</strong> 会把 TP16 拖慢到 <strong>6.67 ms</strong>（反输给单机 TP8 的 <strong>5.15 ms</strong>），所以 <strong>TP 原则上绝不跨出超节点（Scale-up 域）边界</strong>。
        </p>
      </div>

      {/* Lab A: Ring vs Tree 680 KiB crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 8 卡 H100 Ring vs Tree AllReduce（α = 0.822 μs, B = 450 GB/s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${msgKiB === 10 ? 'active' : ''}`} onClick={() => setMsgKiB(10)}>
            Decode 小包 (10 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 680 ? 'active' : ''}`} onClick={() => setMsgKiB(680)}>
            黄金交点 (680 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 2048 ? 'active' : ''}`} onClick={() => setMsgKiB(2048)}>
            Prefill 大包 (2 MiB)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`单次 AllReduce 消息体积 M：${msgKiB} KiB（交点 M* = ${rv.crossKiB.toFixed(1)} KiB）`}</span>
          <input type="range" min="10" max="4096" step="10" value={msgKiB} onChange={(e) => setMsgKiB(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg
            viewBox="0 0 740 220"
            role="img"
            aria-label={`8 卡 Ring 与 Tree 拓扑对比及 M=${msgKiB} KiB 耗时交叉折线图`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {/* Left panel wrapper */}
            <rect x="12" y="10" width="288" height="200" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />

            {/* Ring sub-box */}
            <rect
              x="20" y="18" width="272" height="88" rx="5"
              fill={rv.winner === 'Ring' ? 'rgba(212,115,94,0.10)' : 'rgba(255,255,255,0.02)'}
              stroke={rv.winner === 'Ring' ? '#d4735e' : 'rgba(255,255,255,0.12)'}
              strokeWidth={rv.winner === 'Ring' ? 1.8 : 1}
              opacity={rv.winner === 'Ring' ? 1 : 0.72}
            />
            <text x="30" y="34" fill="#d4735e" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
              Ring · 14 步 · 1.75M/B
            </text>
            {rv.winner === 'Ring' && (
              <text x="282" y="34" textAnchor="end" fill="#d4735e" fontSize="9" fontWeight="600" fontFamily="var(--mono)">
                胜出 ✓
              </text>
            )}
            <ellipse cx="156" cy="71" rx="96" ry="20" fill="none" stroke="#d4735e" strokeWidth="1.5" strokeOpacity={rv.winner === 'Ring' ? 0.9 : 0.45} />
            {ringNodes.map((nd) => (
              <g key={`ring-${nd.id}`}>
                <circle cx={nd.x} cy={nd.y} r="9.5" fill="#17171a" stroke="#d4735e" strokeWidth="1.2" />
                <text x={nd.x} y={nd.y + 3} textAnchor="middle" fill="#f2efe9" fontSize="7.4" fontFamily="var(--mono)">{nd.id}</text>
              </g>
            ))}

            {/* Tree sub-box */}
            <rect
              x="20" y="114" width="272" height="88" rx="5"
              fill={rv.winner === 'Tree' ? 'rgba(82,209,160,0.10)' : 'rgba(255,255,255,0.02)'}
              stroke={rv.winner === 'Tree' ? '#52d1a0' : 'rgba(255,255,255,0.12)'}
              strokeWidth={rv.winner === 'Tree' ? 1.8 : 1}
              opacity={rv.winner === 'Tree' ? 1 : 0.72}
            />
            <text x="30" y="130" fill="#52d1a0" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
              Tree · 6 步 · 6M/B
            </text>
            {rv.winner === 'Tree' && (
              <text x="282" y="130" textAnchor="end" fill="#52d1a0" fontSize="9" fontWeight="600" fontFamily="var(--mono)">
                胜出 ✓
              </text>
            )}
            {/* Binary reduction edges */}
            <line x1="156" y1="140" x2={treeUpX[0]} y2="152" stroke="#52d1a0" strokeWidth="1.3" strokeOpacity={rv.winner === 'Tree' ? 0.9 : 0.45} />
            <line x1="156" y1="140" x2={treeUpX[1]} y2="152" stroke="#52d1a0" strokeWidth="1.3" strokeOpacity={rv.winner === 'Tree' ? 0.9 : 0.45} />
            {treeMidX.map((mx, i) => (
              <line key={`t-up-${i}`} x1={treeUpX[Math.floor(i / 2)]} y1="152" x2={mx} y2="168" stroke="#52d1a0" strokeWidth="1.2" strokeOpacity={rv.winner === 'Tree' ? 0.9 : 0.45} />
            ))}
            {treeLeavesX.map((lx, i) => (
              <line key={`t-lf-${i}`} x1={treeMidX[Math.floor(i / 2)]} y1="168" x2={lx} y2="188" stroke="#52d1a0" strokeWidth="1.1" strokeOpacity={rv.winner === 'Tree' ? 0.85 : 0.45} />
            ))}
            <circle cx="156" cy="140" r="4.2" fill="#52d1a0" />
            {treeUpX.map((ux, i) => (
              <circle key={`tu-${i}`} cx={ux} cy="152" r="3.4" fill="#17171a" stroke="#52d1a0" strokeWidth="1.2" />
            ))}
            {treeMidX.map((mx, i) => (
              <circle key={`tm-${i}`} cx={mx} cy="168" r="3" fill="#17171a" stroke="#52d1a0" strokeWidth="1.2" />
            ))}
            {treeLeavesX.map((lx, i) => (
              <g key={`tl-${i}`}>
                <circle cx={lx} cy="188" r="8.8" fill="#17171a" stroke="#52d1a0" strokeWidth="1.2" />
                <text x={lx} y="191" textAnchor="middle" fill="#f2efe9" fontSize="7.2" fontFamily="var(--mono)">{`G${i}`}</text>
              </g>
            ))}

            {/* Right panel: Crossover Line Chart */}
            <rect x="326" y="10" width="398" height="200" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <text x="340" y="26" fill="#a19f9a" fontSize="9.8" fontFamily="var(--mono)">
              耗时交叉曲线（μs vs 消息体积 M）
            </text>
            <line x1="600" y1="22" x2="616" y2="22" stroke="#d4735e" strokeWidth="2.2" />
            <text x="620" y="26" fill="#d4735e" fontSize="8.6" fontFamily="var(--mono)">Ring</text>
            <line x1="654" y1="22" x2="670" y2="22" stroke="#52d1a0" strokeWidth="2.2" />
            <text x="674" y="26" fill="#52d1a0" fontSize="8.6" fontFamily="var(--mono)">Tree</text>

            {/* Horizontal grid & Y ticks */}
            {[0, 20, 40, 60].map((yv) => (
              <g key={`yt-${yv}`}>
                <line x1={plotX0} y1={usToY(yv)} x2={plotX1} y2={usToY(yv)} stroke="rgba(255,255,255,0.08)" strokeDasharray={yv === 0 ? undefined : '3 3'} />
                <text x={plotX0 - 7} y={usToY(yv) + 3} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">{`${yv}`}</text>
              </g>
            ))}
            <text x="341" y={plotY0 + 6} fill="#6c6a66" fontSize="7.6" fontFamily="var(--mono)">μs</text>

            {/* X axis & ticks */}
            <line x1={plotX0} y1={plotY0} x2={plotX0} y2={plotY1} stroke="rgba(255,255,255,0.16)" />
            {[0, 680, 2048, 4096].map((xv) => (
              <g key={`xt-${xv}`}>
                <line x1={mToX(xv)} y1={plotY1} x2={mToX(xv)} y2={plotY1 + 4} stroke="rgba(255,255,255,0.25)" />
                <text x={mToX(xv)} y={plotY1 + 15} textAnchor="middle" fill={xv === 680 ? '#eab354' : '#6c6a66'} fontSize="8.2" fontFamily="var(--mono)">
                  {xv === 0 ? '0' : `${xv}`}
                </text>
              </g>
            ))}
            <text x={(plotX0 + plotX1) / 2} y="203" textAnchor="middle" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">
              消息体积 M (KiB)
            </text>

            {/* Crossover guide */}
            <line x1={mToX(680)} y1={plotY0} x2={mToX(680)} y2={plotY1} stroke="#eab354" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.7" />
            <text x={mToX(680) + 4} y={plotY0 + 11} fill="#eab354" fontSize="7.9" fontFamily="var(--mono)">M*=680</text>
            <text x={mToX(340)} y={plotY1 - 6} textAnchor="middle" fill="#52d1a0" fontSize="7.4" fontFamily="var(--mono)" opacity="0.75">Tree 胜</text>
            <text x={mToX(2950)} y={plotY1 - 6} textAnchor="middle" fill="#d4735e" fontSize="7.4" fontFamily="var(--mono)" opacity="0.75">Ring 胜</text>

            {/* Curves */}
            <path d={ringPath} fill="none" stroke="#d4735e" strokeWidth="2.2" />
            <path d={treePath} fill="none" stroke="#52d1a0" strokeWidth="2.2" />

            {/* Crossover intersection dot */}
            <circle cx={mToX(rv.crossKiB)} cy={usToY(crossPt.ringUs)} r="3.6" fill="#eab354" stroke="#0f0f11" strokeWidth="1.2" />

            {/* Live tracking vertical cursor & dots */}
            <line x1={curX} y1={plotY0} x2={curX} y2={plotY1} stroke="rgba(242,239,233,0.45)" strokeWidth="1.1" strokeDasharray="2 2" />
            <circle cx={curX} cy={curRingY} r="4.8" fill="#d4735e" stroke="#f2efe9" strokeWidth="1.4" />
            <circle cx={curX} cy={curTreeY} r="4.8" fill="#52d1a0" stroke="#f2efe9" strokeWidth="1.4" />

            {/* Smart non-overlapping live value callouts */}
            <text
              x={curX + labelDx}
              y={curRingY < curTreeY ? curRingY - 6 : curRingY + 12}
              textAnchor={labelAnchor}
              fill="#d4735e"
              fontSize="8.3"
              fontWeight="600"
              fontFamily="var(--mono)"
            >
              {`R ${rv.ringUs.toFixed(1)}μs`}
            </text>
            <text
              x={curX + labelDx}
              y={curTreeY <= curRingY ? curTreeY - 6 : curTreeY + 12}
              textAnchor={labelAnchor}
              fill="#52d1a0"
              fontSize="8.3"
              fontWeight="600"
              fontFamily="var(--mono)"
            >
              {`T ${rv.treeUs.toFixed(1)}μs`}
            </text>
          </svg>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 12 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>{`Ring（14 步 · ${rv.winner === 'Ring' ? '胜出 ✓' : '较慢'}）`}</strong>
              <span className="mono ch4-bar-sub">{`延迟 ${rv.ringLatUs.toFixed(2)} + 带宽 ${rv.ringBwUs.toFixed(2)} μs`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(rv.ringUs / maxBarUs) * 100}%`, background: '#d4735e' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${rv.ringUs.toFixed(2)} μs`}</span></div>
          </div>

          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>{`Tree（6 步 · ${rv.winner === 'Tree' ? '胜出 ✓' : '较慢'}）`}</strong>
              <span className="mono ch4-bar-sub">{`延迟 ${rv.treeLatUs.toFixed(2)} + 带宽 ${rv.treeBwUs.toFixed(2)} μs`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(rv.treeUs / maxBarUs) * 100}%`, background: '#52d1a0' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${rv.treeUs.toFixed(2)} μs`}</span></div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          当前胜出：<strong style={{ color: rv.winner === 'Tree' ? '#52d1a0' : '#d4735e' }}>{rv.winner}</strong>（快 <strong>{`${rv.speedup.toFixed(2)}×`}</strong>）。
        </p>
      </div>

      {/* Lab B: Qwen3-32B TP1 -> TP16 */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · Qwen3-32B (128K Decode) TP 扩展：为什么多花一倍卡反而更慢？</div>
        <div className="sub-toolbar">
          {TP_SCALING_32B.map((r) => (
            <button key={r.tp} type="button" className={`seg-btn ${selectedTp === r.tp ? 'active' : ''}`} onClick={() => setSelectedTp(r.tp)}>
              {r.label}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          {TP_SCALING_32B.map((r) => {
            const localPct = (r.localMs / 29.35) * 100;
            const commPct = (r.commMs / 29.35) * 100;
            const isActive = r.tp === selectedTp;
            const rowTone = r.crossNode ? '#d4735e' : r.tp === 8 ? '#63d48c' : '#7ab3f8';
            return (
              <div
                key={r.tp}
                className="ch4-bar-row"
                role="button"
                tabIndex={0}
                onClick={() => setSelectedTp(r.tp)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTp(r.tp);
                  }
                }}
                style={{
                  padding: '6px 8px',
                  borderRadius: 4,
                  border: `1px solid ${isActive ? rowTone : 'transparent'}`,
                  background: isActive ? `${rowTone}16` : 'transparent',
                  opacity: isActive ? 1 : 0.62,
                  cursor: 'pointer',
                  transition: 'all 0.16s ease',
                }}
              >
                <div className="ch4-bar-meta">
                  <strong style={{ color: r.crossNode ? '#d4735e' : r.tp === 8 ? '#63d48c' : r.oom ? '#8c8a85' : 'var(--ink)' }}>
                    {r.label}
                  </strong>
                  <span className="mono ch4-bar-sub">{`本地 ${r.localMs.toFixed(2)} + 通信 ${r.commMs.toFixed(2)} ms`}</span>
                </div>
                <div className="ch4-bar-track" style={{ display: 'flex' }}>
                  <div style={{ width: `${localPct}%`, background: '#7ab3f8' }} />
                  <div style={{ width: `${commPct}%`, background: '#d4735e' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: r.crossNode ? '#d4735e' : r.tp === 8 ? '#63d48c' : 'var(--ink)' }}>{`${r.totalMs.toFixed(2)} ms`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: tpRow.crossNode ? '#d4735e' : '#63d48c' }}>{`${tpRow.label} 诊断：`}</strong>
          <span>{tpRow.note}</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Ring vs Tree 与 TP(p) 耗时曲线"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="Ring 与 Tree AllReduce 延迟模型"
            tone="#52d1a0"
            shapeTex={String.raw`M^* = 680\text{ KiB}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{ring}} &= 2(n-1)\alpha + \frac{2(n-1)}{n}\frac{M}{B} \\
T_{\mathrm{tree}} &= 2\log_2 n \cdot \left(\alpha + \frac{M}{B}\right)
\end{aligned}`}
            summary="n=8 时：Ring 跑 14 步但每步带宽系数仅 1.75；Tree 仅跑 6 步但每步传整块（系数 6）。消息小于 680 KiB 选 Tree，大于 680 KiB 选 Ring。"
            liveStrip={
              <span className="mono">
                {`当前 M = ${msgKiB} KiB：Ring ${rv.ringUs.toFixed(2)} μs vs Tree ${rv.treeUs.toFixed(2)} μs → ${rv.winner} 快 ${rv.speedup.toFixed(2)}×`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 当前 M 实时代入验算" tag="α-β 模型" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>α（每步固定延迟）与 B（链路带宽）</div>
                  8 卡 H100 NVLink 取 <code>α = 0.822 μs</code>、<code>B = 450 GB/s</code>。<code>n</code> 为参与归约的卡数，<code>M</code> 为消息字节数。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>2(n−1) 与 2(n−1)/n 的直观含义</div>
                  Ring 把消息切成 <code>n</code> 份：先跑 <code>n−1</code> 步 Reduce-Scatter（归约散播，每步传 <code>M/n</code>）算出各自分片之和，再跑 <code>n−1</code> 步 AllGather（全收集，每步传 <code>M/n</code>）拼回完整结果，总计每卡收发 <code>2(n−1)/n · M</code>（n=8 时为 <code>1.75M</code>）；Tree 上下各 <code>log₂n</code> 步（共 <code>6</code> 步），每步传整块 <code>M</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>令两者相等解出交点 M*</div>
                  左侧带宽项更小（<code>1.75 &lt; 6</code>），右侧延迟项更小（<code>6 &lt; 14</code>）。联立方程得 <code>(14−6)α = (6−1.75)M/B</code> → <code>M* = {rv.crossKiB.toFixed(1)} KiB</code>。
                </div>
              </div>
              <p>
                <strong>当前滑块代入（M = {msgKiB} KiB）：</strong>
                Ring = <code>{rv.ringLatUs.toFixed(2)} + {rv.ringBwUs.toFixed(2)} = {rv.ringUs.toFixed(2)} μs</code>；
                Tree = <code>{rv.treeLatUs.toFixed(2)} + {rv.treeBwUs.toFixed(2)} = {rv.treeUs.toFixed(2)} μs</code>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清单次 AllReduce 成本"
            to="乘上 64 层 × 2 次 = 128 次累加"
          >
            层数越深、跨机带宽越窄，通信项就会反超本地读取项。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="Qwen3-32B TP 单步总耗时"
            tone="#d4735e"
            shapeTex={String.raw`\text{TP8 甜点}`}
            tex={String.raw`\begin{aligned}
T(p) &= \frac{29.35\text{ ms}}{p} + 128 \times T_{\mathrm{AR}}(p)
\end{aligned}`}
            summary="TP8→TP16 本地读取只从 3.67 降到 1.83 ms，跨机网卡却让通信从 1.48 暴涨到 4.84 ms，总耗时恶化到 6.67 ms！"
            liveStrip={
              <span className="mono">
                {`当前选中 ${tpRow.label}：本地 ${tpRow.localMs.toFixed(2)} ms + 通信 ${tpRow.commMs.toFixed(2)} ms = ${tpRow.totalMs.toFixed(2)} ms`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + TP8→TP16 为什么多花一倍卡反慢 29.5%？" tag="实算对照" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>29.35 ms ÷ p（本地 HBM 读取）</div>
                  单卡完整读 Qwen3-32B（128K Decode）需 <code>29.35 ms</code>，按张量并行度 <code>p</code> 均分后近似除以 <code>p</code>，收益随 <code>p</code> 增大急剧递减。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>128 × T_AR(p)（通信累计项）</div>
                  64 层 × 每层 2 次 AllReduce（Attention 出口 + FFN 出口）= <code>128</code> 次。只要跨出单机，单次延迟与带宽瞬间跌一个数量级。
                </div>
              </div>
              <p>
                <strong>代入对比（TP8 vs TP16）：</strong>
                从 TP8 扩到 TP16，本地项只省了 <code>3.67 − 1.83 = 1.84 ms</code>，通信项却暴涨 <code>4.84 − 1.48 = +3.36 ms</code>，净亏 <code>+1.52 ms</code>（当前选中 {tpRow.label}：{tpRow.localMs.toFixed(2)} + {tpRow.commMs.toFixed(2)} = <strong>{tpRow.totalMs.toFixed(2)} ms</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
