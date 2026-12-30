import { useState } from 'react';
import {
  SWIGLU_FUSION_MODES,
  calcDoubleBuffer,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function FusionDoubleBufStep() {
  const [modeId, setModeId] = useState('fused3');
  const [tMemUs, setTMemUs] = useState(1.29);
  const [tCompUs, setTCompUs] = useState(0.28);

  const mode = SWIGLU_FUSION_MODES.find((m) => m.id === modeId) || SWIGLU_FUSION_MODES[3];
  const db = calcDoubleBuffer({ n: 4, tMemUs, tCompUs });
  const saveTrafficVsUnfused3 = ((156 - mode.trafficMiB) / 156) * 100;

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          把 <code>SiLU → Mul → FP8 量化</code> 合并进 1 个 Kernel，能砍掉 <strong>61.5% 的 HBM 来回流量</strong>，但因为未融合也会复用临时缓冲，空间峰值只降了 12 MiB。再叠上双缓冲流水线，能把较短那一项藏进较长项背后——但仅在 <code>t_m ≈ t_c</code> 时收益接近 2 倍。
        </p>
        <div className="step-lead-meta">
          <span><code>Kernel Fusion</code>（算子融合：多步合并进单次 GPU 内核，中间值直通寄存器）</span>
          <span><code>DMA / Double Buffering</code>（Direct Memory Access 直接内存访问 / 双缓冲流水线）</span>
          <span><code>流量 vs 峰值</code>：前者是时间累加读写字节，后者是同屏存活最大缓冲</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>底层原理：为何把 3 个小算子合进 1 个就省 61.5% 流量？</strong>
          <p>拆开跑 <code>SiLU → Mul → FP8</code> 时，每一步算完都要把 <code>24 MiB</code> 的中间结果写回慢速 HBM，下一步再重新读出来。融合后中间结果直接留在片上寄存器里传给下一句指令，完全绕过 HBM 往返——既省了 2 次内核启动费，又砍掉 <code>96 MiB</code> 搬运流量。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>双缓冲（Ping-Pong Buffer）开两块 SMEM，让 DMA 提前搬下一块数据与核心计算当前块同时跑。但要看清物理天花板：若搬运远慢于计算（<code>1.29 vs 0.28 μs</code>），计算藏完后 DMA 仍在干忙，只省 <code>13.4%</code>；只有搬算时长接近（<code>t_m ≈ t_c</code>）提速才逼近 <strong><code>2×</code></strong>，代价是多占一份片上缓冲。</p>
        </div>
      </div>

      {/* Lab A: SwiGLU + FP8 Fusion */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · SwiGLU + FP8 融合账本（G, U, T, Z 各 24 MiB · Z_q = 12 MiB）</div>

        <div className="sub-toolbar">
          {SWIGLU_FUSION_MODES.map((m) => (
            <button key={m.id} type="button" className={`seg-btn ${modeId === m.id ? 'active' : ''}`} onClick={() => setModeId(m.id)}>
              {m.name}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          {(() => {
            const isFused = modeId === 'fused2' || modeId === 'fused3';
            const hasQuant = modeId === 'unfused3' || modeId === 'fused3';
            const quantBounce = modeId === 'unfused3';
            const outLabel = hasQuant ? 'Z_q (12 MiB)' : 'Z (24 MiB)';
            return (
              <svg viewBox="0 0 740 144" width="100%" role="img" aria-label="SwiGLU 与 FP8 融合前后 HBM 往返与寄存器直通对比图">
                <defs>
                  <marker id="ch5-fus-arr-red" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#d4735e" strokeWidth="1.4" />
                  </marker>
                  <marker id="ch5-fus-arr-green" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#52d1a0" strokeWidth="1.4" />
                  </marker>
                  <marker id="ch5-fus-arr-blue" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#7ab3f8" strokeWidth="1.3" />
                  </marker>
                </defs>

                {/* On-chip register lane */}
                <rect x="14" y="10" width="712" height="68" rx="8" fill={isFused ? 'rgba(82,209,160,0.06)' : 'rgba(255,255,255,0.025)'} stroke={isFused ? 'rgba(82,209,160,0.45)' : 'rgba(255,255,255,0.12)'} strokeWidth="1.2" />
                <text x="26" y="24" fill={isFused ? '#52d1a0' : '#a19f9a'} fontSize="9.2" fontFamily="var(--mono)">
                  {isFused ? '片上寄存器 · 单核直通（中间张量零落盘）' : '片上寄存器 · 多核拆散（中间张量往返 HBM）'}
                </text>
                <text x="714" y="24" textAnchor="end" fill={isFused ? '#52d1a0' : '#d4735e'} fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">
                  {isFused
                    ? `${mode.kernels} 次启动 · ${mode.trafficMiB} MiB（省 ${saveTrafficVsUnfused3.toFixed(1)}%）`
                    : `${mode.kernels} 次启动 · ${mode.trafficMiB} MiB（含 HBM 往返）`}
                </text>

                {/* Fused kernel grouping outline */}
                {isFused && (
                  <rect
                    x="114"
                    y="30"
                    width={hasQuant ? 502 : 312}
                    height="41"
                    rx="7"
                    fill="none"
                    stroke="#52d1a0"
                    strokeWidth="1.1"
                    strokeDasharray="4 3"
                  />
                )}

                {/* HBM lane */}
                <rect x="14" y="88" width="712" height="48" rx="8" fill="rgba(212,115,94,0.04)" stroke="rgba(255,255,255,0.10)" strokeWidth="1.1" />
                <text x="24" y="116" fill="#8c8a85" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">HBM</text>

                {/* Input G, U in HBM */}
                <rect x="62" y="97" width="84" height="30" rx="5" fill="rgba(122,179,248,0.14)" stroke="#7ab3f8" strokeWidth="1.2" />
                <text x="104" y="115" textAnchor="middle" fill="#7ab3f8" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">G, U (48M)</text>

                {/* Arrow G,U -> Stage 1 */}
                <path d="M 104 97 L 104 51 L 120 51" fill="none" stroke="#7ab3f8" strokeWidth="1.5" markerEnd="url(#ch5-fus-arr-blue)" />

                {/* Stage 1: SiLU */}
                <rect x="122" y="35" width="102" height="32" rx="5" fill="rgba(122,179,248,0.12)" stroke="#7ab3f8" strokeWidth="1.2" />
                <text x="173" y="55" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="700" fontFamily="var(--mono)">SiLU(G)</text>

                {/* Stage 2: Mul */}
                <rect x="316" y="35" width="102" height="32" rx="5" fill="rgba(180,151,248,0.12)" stroke="#b497f8" strokeWidth="1.2" />
                <text x="367" y="55" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="700" fontFamily="var(--mono)">Mul (×U)</text>

                {/* Stage 3: FP8 Quant */}
                <rect
                  x="506"
                  y="35"
                  width="102"
                  height="32"
                  rx="5"
                  fill={hasQuant ? 'rgba(82,209,160,0.12)' : 'rgba(255,255,255,0.02)'}
                  stroke={hasQuant ? '#52d1a0' : 'rgba(255,255,255,0.2)'}
                  strokeWidth="1.2"
                  strokeDasharray={hasQuant ? undefined : '3 3'}
                />
                <text x="557" y="55" textAnchor="middle" fill={hasQuant ? '#f2efe9' : '#8c8a85'} fontSize="10" fontWeight="700" fontFamily="var(--mono)">
                  {hasQuant ? 'FP8 量化' : '无独立量化'}
                </text>

                {/* Output Z or Z_q in HBM */}
                <rect x="626" y="97" width="88" height="30" rx="5" fill={isFused ? 'rgba(82,209,160,0.16)' : 'rgba(234,179,84,0.14)'} stroke={isFused ? '#52d1a0' : '#eab354'} strokeWidth="1.3" />
                <text x="670" y="115" textAnchor="middle" fill={isFused ? '#52d1a0' : '#eab354'} fontSize="9.3" fontWeight="700" fontFamily="var(--mono)">{outLabel}</text>

                {/* Path Stage 1 -> Stage 2 (T) */}
                {isFused ? (
                  <g>
                    <line x1="224" y1="51" x2="314" y2="51" stroke="#52d1a0" strokeWidth="2.2" markerEnd="url(#ch5-fus-arr-green)" />
                    <text x="270" y="45" textAnchor="middle" fill="#52d1a0" fontSize="8.5" fontFamily="var(--mono)">寄存器直通</text>
                  </g>
                ) : (
                  <g>
                    <rect x="234" y="97" width="76" height="30" rx="5" fill="rgba(212,115,94,0.18)" stroke="#d4735e" strokeWidth="1.3" />
                    <text x="272" y="115" textAnchor="middle" fill="#d4735e" fontSize="9.3" fontWeight="700" fontFamily="var(--mono)">T (24M)</text>
                    <path d="M 224 51 L 252 51 L 252 95" fill="none" stroke="#d4735e" strokeWidth="1.6" markerEnd="url(#ch5-fus-arr-red)" />
                    <path d="M 290 97 L 290 51 L 314 51" fill="none" stroke="#d4735e" strokeWidth="1.6" markerEnd="url(#ch5-fus-arr-red)" />
                    <text x="239" y="83" textAnchor="end" fill="#d4735e" fontSize="8.3" fontFamily="var(--mono)">写T</text>
                    <text x="295" y="83" textAnchor="start" fill="#d4735e" fontSize="8.3" fontFamily="var(--mono)">读T</text>
                  </g>
                )}

                {/* Path Stage 2 -> Stage 3 -> Output */}
                {modeId === 'fused3' && (
                  <g>
                    <line x1="418" y1="51" x2="504" y2="51" stroke="#52d1a0" strokeWidth="2.2" markerEnd="url(#ch5-fus-arr-green)" />
                    <text x="462" y="45" textAnchor="middle" fill="#52d1a0" fontSize="8.5" fontFamily="var(--mono)">寄存器直通</text>
                    <path d="M 608 51 L 670 51 L 670 95" fill="none" stroke="#52d1a0" strokeWidth="2" markerEnd="url(#ch5-fus-arr-green)" />
                    <text x="656" y="83" textAnchor="end" fill="#52d1a0" fontSize="8.3" fontFamily="var(--mono)">写Z_q</text>
                  </g>
                )}
                {quantBounce && (
                  <g>
                    <rect x="424" y="97" width="76" height="30" rx="5" fill="rgba(212,115,94,0.18)" stroke="#d4735e" strokeWidth="1.3" />
                    <text x="462" y="115" textAnchor="middle" fill="#d4735e" fontSize="9.3" fontWeight="700" fontFamily="var(--mono)">Z (24M)</text>
                    <path d="M 418 51 L 444 51 L 444 95" fill="none" stroke="#d4735e" strokeWidth="1.6" markerEnd="url(#ch5-fus-arr-red)" />
                    <path d="M 480 97 L 480 51 L 504 51" fill="none" stroke="#d4735e" strokeWidth="1.6" markerEnd="url(#ch5-fus-arr-red)" />
                    <text x="438" y="83" textAnchor="end" fill="#d4735e" fontSize="8.3" fontFamily="var(--mono)">写Z</text>
                    <text x="485" y="83" textAnchor="start" fill="#d4735e" fontSize="8.3" fontFamily="var(--mono)">读Z</text>
                    <path d="M 608 51 L 670 51 L 670 95" fill="none" stroke="#d4735e" strokeWidth="1.6" markerEnd="url(#ch5-fus-arr-red)" />
                    <text x="656" y="83" textAnchor="end" fill="#d4735e" fontSize="8.3" fontFamily="var(--mono)">写Z_q</text>
                  </g>
                )}
                {(modeId === 'fused2' || modeId === 'unfused2') && (
                  <path
                    d="M 418 62 L 418 82 L 670 82 L 670 95"
                    fill="none"
                    stroke={modeId === 'fused2' ? '#52d1a0' : '#7ab3f8'}
                    strokeWidth="1.8"
                    markerEnd={modeId === 'fused2' ? 'url(#ch5-fus-arr-green)' : 'url(#ch5-fus-arr-blue)'}
                  />
                )}
              </svg>
            );
          })()}
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: mode.color }}>HBM 总读写流量（时间累加）</strong>
              <span className="mono ch4-bar-sub">{mode.detail}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(mode.trafficMiB / 156) * 100}%`, background: mode.color }} />
            </div>
            <div className="ch4-bar-val mono">
              <span style={{ color: mode.color }}>{`${mode.trafficMiB} MiB`}</span>
            </div>
          </div>

          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#b497f8' }}>空间峰值显存（同时存活）</strong>
              <span className="mono ch4-bar-sub">{`同时保留缓冲区：${mode.buffers.join(' + ')}`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(mode.peakMiB / 156) * 100}%`, background: '#b497f8' }} />
            </div>
            <div className="ch4-bar-val mono">
              <span style={{ color: '#b497f8' }}>{`${mode.peakMiB} MiB`}</span>
            </div>
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Kernel 启动次数</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${mode.kernels} 个`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对未融合 3 核省流量</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${saveTrafficVsUnfused3.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对未融合省峰值显存</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${72 - mode.peakMiB} MiB`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Double Buffering Timeline */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 双缓冲流水线收益上限（n = 4 块）</div>

        <div className="sub-toolbar">
          <button type="button" className="seg-btn" onClick={() => { setTMemUs(1.29); setTCompUs(0.28); }}>
            算例 5.1（访存受限 1.29 / 0.28）
          </button>
          <button type="button" className="seg-btn" onClick={() => { setTMemUs(1.0); setTCompUs(1.0); }}>
            拐点平衡（1.00 / 1.00）
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`单块搬运耗时 t_m：${tMemUs.toFixed(2)} μs`}</span>
            <input type="range" min="0.2" max="2.0" step="0.01" value={tMemUs} onChange={(e) => setTMemUs(Number(e.target.value))} />
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`单块计算耗时 t_c：${tCompUs.toFixed(2)} μs`}</span>
            <div className="ctrl-pills">
              {[0.28, 0.6, 1.0, 1.29].map((v) => (
                <button key={v} type="button" className={`seg-btn ${Math.abs(tCompUs - v) < 0.01 ? 'active' : ''}`} onClick={() => setTCompUs(v)}>
                  {`${v.toFixed(2)} μs`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          {(() => {
            const plotX = 110;
            const plotW = 606;
            const maxT = db.tSerial;
            const tx = (t) => plotX + (t / maxT) * plotW;
            const tw = (dt) => Math.max(0, (dt / maxT) * plotW);

            const mStart = [];
            const mEnd = [];
            const cStart = [];
            const cEnd = [];
            for (let i = 0; i < 4; i += 1) {
              const freeBuf = i >= 2 ? cEnd[i - 2] : 0;
              const prevDma = i >= 1 ? mEnd[i - 1] : 0;
              mStart[i] = Math.max(prevDma, freeBuf);
              mEnd[i] = mStart[i] + tMemUs;
              const prevComp = i >= 1 ? cEnd[i - 1] : 0;
              cStart[i] = Math.max(mEnd[i], prevComp);
              cEnd[i] = cStart[i] + tCompUs;
            }
            const saveW = tw(db.saveUs);
            const bottleneckNote = tMemUs > tCompUs * 1.15
              ? '访存受限：计算轨空闲'
              : tCompUs > tMemUs * 1.15
                ? '计算受限：DMA 轨空闲'
                : '搬算平衡：逼近 2×';
            return (
              <svg viewBox="0 0 740 164" width="100%" role="img" aria-label="双缓冲 DMA 搬运轨与计算轨 4 块甘特时间轴图">
                <defs>
                  <pattern id="ch5-db-hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(212,115,94,0.32)" strokeWidth="2" />
                  </pattern>
                </defs>

                {/* Serial section */}
                <text x="110" y="15" fill="#d4735e" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">
                  {`串行执行 n(t_m + t_c) = ${db.tSerial.toFixed(2)} μs`}
                </text>
                <text x="16" y="37" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">串行 DMA</text>
                <text x="16" y="59" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">串行 计算</text>
                <rect x={plotX} y="24" width={plotW} height="18" rx="3" fill="rgba(255,255,255,0.03)" />
                <rect x={plotX} y="46" width={plotW} height="18" rx="3" fill="rgba(255,255,255,0.03)" />

                {[0, 1, 2, 3].map((i) => {
                  const sm = i * (tMemUs + tCompUs);
                  const sc = sm + tMemUs;
                  const wm = tw(tMemUs);
                  const wc = tw(tCompUs);
                  return (
                    <g key={i}>
                      <rect x={tx(sm)} y="24" width={wm} height="18" rx="2" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="1" />
                      {wm >= 22 && <text x={tx(sm) + wm / 2} y="36" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`M${i}`}</text>}
                      <rect x={tx(sc)} y="24" width={wc} height="18" fill="url(#ch5-db-hatch)" opacity="0.55" />

                      <rect x={tx(sm)} y="46" width={wm} height="18" fill="url(#ch5-db-hatch)" opacity="0.55" />
                      <rect x={tx(sc)} y="46" width={wc} height="18" rx="2" fill="rgba(234,179,84,0.28)" stroke="#eab354" strokeWidth="1" />
                      {wc >= 22 && <text x={tx(sc) + wc / 2} y="58" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`C${i}`}</text>}
                    </g>
                  );
                })}

                <line x1="16" y1="74" x2="722" y2="74" stroke="rgba(255,255,255,0.09)" strokeDasharray="3 3" />

                {/* Double-buffer pipeline section */}
                <text x="110" y="88" fill="#52d1a0" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">
                  {`双缓冲流水 = ${db.tPipe.toFixed(2)} μs（提速 ${db.speedup.toFixed(2)}× · ${bottleneckNote}）`}
                </text>
                <text x="16" y="110" fill="#7ab3f8" fontSize="9.2" fontFamily="var(--mono)">流水 DMA</text>
                <text x="16" y="132" fill="#52d1a0" fontSize="9.2" fontFamily="var(--mono)">流水 计算</text>
                <rect x={plotX} y="97" width={plotW} height="18" rx="3" fill="rgba(255,255,255,0.03)" />
                <rect x={plotX} y="119" width={plotW} height="18" rx="3" fill="rgba(255,255,255,0.03)" />

                {[0, 1, 2, 3].map((i) => {
                  const wm = tw(tMemUs);
                  const wc = tw(tCompUs);
                  const dmaGapStart = i >= 1 ? mEnd[i - 1] : 0;
                  const dmaGapDur = mStart[i] - dmaGapStart;
                  const compGapStart = i >= 1 ? cEnd[i - 1] : 0;
                  const compGapDur = cStart[i] - compGapStart;
                  return (
                    <g key={i}>
                      {dmaGapDur > 0.01 && <rect x={tx(dmaGapStart)} y="97" width={tw(dmaGapDur)} height="18" fill="url(#ch5-db-hatch)" opacity="0.65" />}
                      <rect x={tx(mStart[i])} y="97" width={wm} height="18" rx="2" fill="rgba(122,179,248,0.34)" stroke="#7ab3f8" strokeWidth="1.1" />
                      {wm >= 22 && <text x={tx(mStart[i]) + wm / 2} y="109" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`M${i}`}</text>}

                      {compGapDur > 0.01 && <rect x={tx(compGapStart)} y="119" width={tw(compGapDur)} height="18" fill="url(#ch5-db-hatch)" opacity="0.65" />}
                      <rect x={tx(cStart[i])} y="119" width={wc} height="18" rx="2" fill="rgba(82,209,160,0.34)" stroke="#52d1a0" strokeWidth="1.1" />
                      {wc >= 22 && <text x={tx(cStart[i]) + wc / 2} y="131" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`C${i}`}</text>}
                    </g>
                  );
                })}

                {/* Saved time zone */}
                {saveW > 6 && (
                  <g>
                    <rect x={tx(db.tPipe)} y="97" width={saveW} height="40" rx="3" fill="rgba(99,212,140,0.10)" stroke="#63d48c" strokeWidth="1" strokeDasharray="3 2" />
                    {saveW >= 54 && (
                      <text x={tx(db.tPipe) + saveW / 2} y="121" textAnchor="middle" fill="#63d48c" fontSize="9" fontWeight="700" fontFamily="var(--mono)">
                        {`省 ${db.saveUs.toFixed(2)}μs`}
                      </text>
                    )}
                  </g>
                )}

                {/* Bottom time axis */}
                <line x1={plotX} y1="145" x2={plotX + plotW} y2="145" stroke="rgba(255,255,255,0.2)" />
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const px = plotX + f * plotW;
                  return (
                    <g key={f}>
                      <line x1={px} y1="145" x2={px} y2="149" stroke="rgba(255,255,255,0.25)" />
                      <text x={px} y="159" textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'} fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                        {`${(f * maxT).toFixed(2)} μs`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            );
          })()}
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">省下时间</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${db.saveUs.toFixed(2)} μs (${db.savePct.toFixed(1)}%)`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">提速倍率</div>
            <div className="vlm-kpi-val" style={{ color: db.speedup >= 1.45 ? '#63d48c' : '#eab354' }}>{`${db.speedup.toFixed(2)}×`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步核心公式"
        title="展开逐步数学式解析：双缓冲流水线总耗时 T_pipe"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="双缓冲理想流水总耗时"
            tone="#52d1a0"
            shapeTex={String.raw`T_{\mathrm{pipe}} < T_{\mathrm{serial}}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{pipe}} &= t_m + (n - 1) \max(t_m, t_c) + t_c
\end{aligned}`}
            summary="第 1 块必须先搬进来（t_m），最后 1 块必须等算完收尾（t_c）；中间 n−1 步搬运和计算同时跑，由较慢的那个决定节拍 max(t_m, t_c)。"
            liveStrip={<span className="mono">{`当前：${tMemUs.toFixed(2)} + 3×max(${tMemUs.toFixed(2)}, ${tCompUs.toFixed(2)}) + ${tCompUs.toFixed(2)} = ${db.tPipe.toFixed(2)} μs`}</span>}
          >
            <FormulaDetailFold title="每个符号与两档场景收益对比" tag="符号 + 算例" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>访存严重受限（1.29 vs 0.28）</div>串行 <code>6.28 μs</code> vs 双缓冲 <code>5.44 μs</code>，只省 <code>13.4%</code>（藏掉的那点计算时间太短）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>搬算平衡拐点（1.00 vs 1.00）</div>串行 <code>8.00 μs</code> vs 双缓冲 <code>5.00 μs</code>（<code>n</code> 越大越逼近 <code>2×</code> 加速）！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="逐元素算子轻松融合"
            to="下一节攻克最难的归约融合：FlashAttention"
          >
            Softmax 必须先知道整行最大值才能除，怎么也能装进片上流式融掉？
          </FormulaBridge>
        </div>
      </MathDeepDive>
    </div>
  );
}
