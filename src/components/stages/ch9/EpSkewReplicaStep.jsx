import { useState } from 'react';
import {
  EP_PIPELINE_EX95,
  V41_PROD_CONFIG,
  calcEpSkew,
  calcReplicaPayback,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

export default function EpSkewReplicaStep() {
  const [ep, setEp] = useState(256);
  const [hotMult, setHotMult] = useState(4);
  const [copyMode, setCopyMode] = useState('nvlink');

  const sk = calcEpSkew({ ep, hotMult });
  const payNv = calcReplicaPayback({ bwGBs: 450 });
  const payNet = calcReplicaPayback({ bwGBs: 50 });
  const payCur = copyMode === 'nvlink' ? payNv : payNet;

  const epList = [8, 32, 64, 256];
  const epBars = epList.map((e) => calcEpSkew({ ep: e, hotMult }));

  // Lab A: Representative 8-GPU load distribution SVG geometry
  const normalCardRatio = (ep - sk.moeLb) / (ep - 1);
  const skewYMax = Math.max(2.2, hotMult * 1.15);
  const sPadL = 52;
  const sPadR = 88;
  const sPadT = 26;
  const sPadB = 30;
  const sPlotW = 740 - sPadL - sPadR;
  const sPlotH = 156 - sPadT - sPadB;
  const sBaseY = sPadT + sPlotH;
  const sValToY = (v) => sBaseY - (Math.min(skewYMax, Math.max(0, v)) / skewYMax) * sPlotH;
  const sColW = sPlotW / 8;
  const sBarW = 48;
  const sBarOffset = (sColW - sBarW) / 2;
  const sGpuBars = Array.from({ length: 8 }, (_, idx) => ({
    idx,
    isHot: idx === 0,
    ratio: idx === 0 ? sk.moeLb : normalCardRatio,
    x: sPadL + idx * sColW + sBarOffset,
    cx: sPadL + idx * sColW + sColW / 2,
  }));
  const yIdeal = sValToY(1.0);
  const yHotTop = sValToY(sk.moeLb);
  const yNormTop = sValToY(normalCardRatio);
  const waitRectX = sGpuBars[1].x - 4;
  const waitRectW = sGpuBars[7].x + sBarW + 4 - waitRectX;
  const waitRectH = Math.max(0, yNormTop - yHotTop);
  const waitLabelCx = waitRectX + waitRectW / 2;
  const waitLabelInside = waitRectH >= 20;
  const waitLabelY = waitLabelInside ? yHotTop + waitRectH / 2 : Math.max(sPadT + 10, yHotTop - 10);
  const normBarH = sBaseY - yNormTop;

  // Lab B: Ex 9.5 pipeline overlap timeline SVG geometry
  const exBalanced = EP_PIPELINE_EX95.find((r) => r.id === 'balanced') || EP_PIPELINE_EX95[0];
  const exHotspot = EP_PIPELINE_EX95.find((r) => r.id === 'hotspot') || EP_PIPELINE_EX95[1];
  const exPipe2 = EP_PIPELINE_EX95.find((r) => r.id === 'pipe2') || EP_PIPELINE_EX95[2];
  const tlMaxMs = Math.max(...EP_PIPELINE_EX95.map((r) => r.totalMs), 2.068) * 1.09;
  const tlPadL = 104;
  const tlPadR = 112;
  const tlPlotW = 740 - tlPadL - tlPadR;
  const tlX = (ms) => tlPadL + (ms / tlMaxMs) * tlPlotW;
  const tlW = (ms) => Math.max(0, (ms / tlMaxMs) * tlPlotW);
  const serialSegments = (row) => {
    const rawSum = row.dispatchMs + row.gemmMs + row.combineMs;
    const scale = rawSum > 0 ? row.totalMs / rawSum : 1;
    const dMs = row.dispatchMs * scale;
    const gMs = row.gemmMs * scale;
    const cMs = row.combineMs * scale;
    return [
      { key: 'disp', start: 0, dur: dMs, label: row.id === 'hotspot' ? `Dispatch ${row.dispatchMs.toFixed(3)}` : 'Disp', fill: 'rgba(122,179,248,0.72)' },
      { key: 'gemm', start: dMs, dur: gMs, label: row.id === 'hotspot' ? `GEMM ${row.gemmMs.toFixed(3)}` : '算', fill: 'rgba(82,209,160,0.82)' },
      { key: 'comb', start: dMs + gMs, dur: cMs, label: row.id === 'hotspot' ? `Combine ${row.combineMs.toFixed(3)}` : 'Comb', fill: 'rgba(180,151,248,0.72)' },
    ];
  };
  const pipeRawComm = exPipe2.dispatchMs + exPipe2.combineMs;
  const pipeScale = pipeRawComm > 0 ? exPipe2.totalMs / pipeRawComm : 1;
  const pipeDispHalf = (exPipe2.dispatchMs * pipeScale) / 2;
  const pipeCombHalf = (exPipe2.combineMs * pipeScale) / 2;
  const pipeCommSegs = [
    { key: 'da', start: 0, dur: pipeDispHalf, label: 'D-A', fill: 'rgba(122,179,248,0.78)' },
    { key: 'db', start: pipeDispHalf, dur: pipeDispHalf, label: 'D-B', fill: 'rgba(122,179,248,0.52)' },
    { key: 'ca', start: pipeDispHalf * 2, dur: pipeCombHalf, label: 'C-A', fill: 'rgba(180,151,248,0.78)' },
    { key: 'cb', start: pipeDispHalf * 2 + pipeCombHalf, dur: pipeCombHalf, label: 'C-B', fill: 'rgba(180,151,248,0.52)' },
  ];
  const pipeGemmHalf = exPipe2.gemmMs / 2;
  const pipeCompSegs = [
    { key: 'ga', start: pipeDispHalf, dur: pipeGemmHalf, label: 'A' },
    { key: 'gb', start: pipeDispHalf * 2 + pipeCombHalf * 0.25, dur: pipeGemmHalf, label: 'B' },
  ];
  const pipeSavePct = ((exBalanced.totalMs - exPipe2.totalMs) / exBalanced.totalMs) * 100;
  const tlTicks = [0, 0.5, 1.0, 1.5, 2.0].filter((t) => t <= tlMaxMs - 0.05);

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          专家切得越碎（如 <code>EP256</code> 每卡只放 1 个专家），一个 <strong>4× 热点专家</strong>就再也没有同卡的冷专家帮忙摊薄，直接让那张卡拖慢 <strong>4.0×</strong>、其他卡干等 <strong>75%</strong>。工程上用冗余副本分流热点，但要算清几批能把搬运成本赚回来——机内 NVLink 只要 <strong>3 批</strong>，跨机网卡却要 <strong>23 批</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>EP</code>（Expert Parallelism，专家并行：把不同 MoE 专家分散到不同 GPU）</span>
          <span><code>EPLB</code>（Expert Parallel Load Balancer，专家并行负载均衡器：快统计 + 慢重排）</span>
          <span><code>moe_lb</code> = 最忙卡负载 ÷ 全卡平均负载（1.0 为绝对均衡）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为什么卡越多，1 个热点越致命？</strong>
          <p>MoE 每层算完都要等 All-to-All（全互换）同步屏障才能进下一层，速度由<strong>最慢那张卡</strong>决定。当 <code>EP8</code> 每卡装 32 个专家时，1 个 4× 热点会被 31 个冷门专家“平均掉”；但切到 <code>EP256</code> 每卡只剩 1 个专家时，热点卡独扛 4× 行数，其余 255 张卡只能原地空等 <strong>75%</strong> 的时间。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>两条路并行：一是给热点专家多摆几份<strong>冗余副本</strong>把流量劈开，但这要耗费额外显存与搬运带宽（NVLink 3 批回本，跨机网卡 23 批回本）；二是用<strong>双微批流水重叠</strong>把 Dispatch / Combine 通信藏进计算后面，并用快统计 + 慢重排防止副本刚搬完热点就飘走。</p>
        </div>
      </div>

      {/* Lab A: EP Skew Amplifier */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理规律 · 大 EP 热点放大效应（n=1024, k=8, E=256 · 均值 32 行/专家）</div>
        <div className="sub-toolbar">
          {epList.map((e) => (
            <button key={e} type="button" className={`seg-btn ${ep === e ? 'active' : ''}`} onClick={() => setEp(e)}>
              {`EP${e} (${256 / e} 专家/卡)`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`最热单个专家的倍率：${hotMult}× 均值（${(hotMult * 32).toFixed(0)} 行）`}</span>
          <input type="range" min="1" max="8" step="0.5" value={hotMult} onChange={(e) => setHotMult(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          {epBars.map((b) => {
            const pct = Math.min(100, (b.moeLb / Math.max(4, hotMult)) * 100);
            const active = b.ep === ep;
            return (
              <div key={b.ep} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: active ? '#d4735e' : '#a19f9a' }}>{`EP${b.ep} (${b.perCardExp} exp/卡)`}</strong>
                  <span className="mono ch4-bar-sub">{`纯随机抖动基线 ${b.randomBaseline.toFixed(2)}×`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div
                    className="ch4-bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: b.moeLb >= 2 ? '#d4735e' : b.moeLb >= 1.3 ? '#eab354' : '#52d1a0',
                    }}
                  />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: b.moeLb >= 2 ? '#d4735e' : '#f2efe9' }}>{`${b.moeLb.toFixed(2)}×`}</span>
                  <span style={{ color: 'var(--ink-subtle)' }}>{`+${b.extraPct.toFixed(0)}%`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 156" width="100%" role="img" aria-label="代表性8张GPU负载分布与干等同步屏障柱状图">
            <defs>
              <pattern id="ch9-wait-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(212,115,94,0.28)" strokeWidth="2" />
              </pattern>
            </defs>

            {/* Header & legend */}
            <text x={sPadL} y="14" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              {`EP${ep} ${ep === 8 ? '全部 8 卡' : `代表性 8/${ep} 卡`}负载（正常卡 ${normalCardRatio.toFixed(2)}×）`}
            </text>
            <g fontSize="9" fontFamily="var(--mono)">
              <rect x="456" y="7" width="10" height="8" fill="#d4735e" />
              <text x="470" y="14" fill="#d4735e">热点卡</text>
              <rect x="514" y="7" width="10" height="8" fill="#52d1a0" fillOpacity="0.8" />
              <text x="528" y="14" fill="#52d1a0">正常卡</text>
              <rect x="572" y="7" width="10" height="8" fill="url(#ch9-wait-hatch)" stroke="rgba(212,115,94,0.65)" strokeDasharray="2 1" />
              <text x="586" y="14" fill="#a19f9a">干等同步屏障</text>
            </g>

            {/* Grid lines & Y-axis ticks */}
            <line x1={sPadL} y1={sPadT} x2={sPadL + sPlotW} y2={sPadT} stroke="rgba(255,255,255,0.06)" />
            <line x1={sPadL} y1={sBaseY} x2={sPadL + sPlotW} y2={sBaseY} stroke="rgba(255,255,255,0.2)" />
            <g fontSize="8.5" fontFamily="var(--mono)" fill="#6c6a66" textAnchor="end">
              <text x={sPadL - 6} y={sPadT + 3}>{`${skewYMax.toFixed(1)}×`}</text>
              <text x={sPadL - 6} y={yIdeal + 3} fill="#f2efe9">1.0×</text>
              <text x={sPadL - 6} y={sBaseY + 3}>0</text>
            </g>

            {/* Wait zone across GPU 1..7 */}
            {waitRectH >= 3 && (
              <g>
                <rect
                  x={waitRectX}
                  y={yHotTop}
                  width={waitRectW}
                  height={waitRectH}
                  fill="url(#ch9-wait-hatch)"
                  stroke="rgba(212,115,94,0.55)"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
                <rect
                  x={waitLabelCx - 106}
                  y={waitLabelY - 8}
                  width="212"
                  height="16"
                  rx="3"
                  fill="rgba(11,11,12,0.88)"
                  stroke="rgba(212,115,94,0.4)"
                  strokeWidth="0.8"
                />
                <text
                  x={waitLabelCx}
                  y={waitLabelY + 3}
                  textAnchor="middle"
                  fill="#eab354"
                  fontSize="8.8"
                  fontFamily="var(--mono)"
                  fontWeight="600"
                >
                  {`干等同步屏障 · 均值卡等待 ${sk.idlePctAvg.toFixed(1)}%`}
                </text>
              </g>
            )}
            {waitRectH < 3 && (
              <text x={waitLabelCx} y={Math.max(sPadT + 14, yIdeal - 16)} textAnchor="middle" fill="#63d48c" fontSize="9" fontFamily="var(--mono)">
                全卡均衡 · 零干等等待
              </text>
            )}

            {/* 8 representative GPU bars */}
            {sGpuBars.map((bar) => {
              const yTop = sValToY(bar.ratio);
              const barH = Math.max(2, sBaseY - yTop);
              const fill = bar.isHot
                ? (bar.ratio >= 2 ? '#d4735e' : bar.ratio > 1.05 ? '#eab354' : '#52d1a0')
                : 'rgba(82,209,160,0.72)';
              return (
                <g key={bar.idx}>
                  <rect x={bar.x} y={yTop} width={sBarW} height={barH} fill={fill} rx="1" />
                  {bar.isHot && (
                    <text
                      x={bar.cx}
                      y={Math.max(sPadT + 9, yTop - 4)}
                      textAnchor="middle"
                      fill={bar.ratio >= 2 ? '#d4735e' : bar.ratio > 1.05 ? '#eab354' : '#63d48c'}
                      fontSize="9"
                      fontFamily="var(--mono)"
                      fontWeight="600"
                    >
                      {`${bar.ratio.toFixed(2)}×`}
                    </text>
                  )}
                  {!bar.isHot && normBarH >= 16 && (
                    <text
                      x={bar.cx}
                      y={yTop + normBarH / 2 + 3}
                      textAnchor="middle"
                      fill="#0b0b0c"
                      fontSize="8"
                      fontFamily="var(--mono)"
                      fontWeight="600"
                    >
                      {`${bar.ratio.toFixed(2)}×`}
                    </text>
                  )}
                  <text
                    x={bar.cx}
                    y="138"
                    textAnchor="middle"
                    fill={bar.isHot ? '#f2efe9' : '#a19f9a'}
                    fontSize="8.8"
                    fontFamily="var(--mono)"
                    fontWeight={bar.isHot ? '600' : '400'}
                  >
                    {`GPU ${bar.idx}`}
                  </text>
                  {bar.isHot && (
                    <text x={bar.cx} y="150" textAnchor="middle" fill="#d4735e" fontSize="8" fontFamily="var(--mono)">
                      (热点卡)
                    </text>
                  )}
                </g>
              );
            })}

            {/* Ideal mean 1.0x reference line */}
            <line
              x1={sPadL}
              y1={yIdeal}
              x2={sPadL + sPlotW}
              y2={yIdeal}
              stroke="#f2efe9"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              strokeOpacity="0.72"
            />
            <text
              x={sPadL + sPlotW + 6}
              y={yIdeal + 3}
              fill="#f2efe9"
              fontSize="8.8"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              理想均值 1.0×
            </text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`EP${ep} 最忙卡负载`}</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${Math.round(sk.hotCardRows)} / ${Math.round(sk.idealCardRows)} 行`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">moe_lb 均衡比</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${sk.moeLb.toFixed(3)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">均值卡干等比例</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${sk.idlePctAvg.toFixed(1)}%`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Ex 9.5 Pipeline & Ex 9.6 Replica Payback */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 例 9.5 通信计算流水 & 例 9.6 热点副本回本批数（7×36 = 252 MiB）</div>
        <div className="ch4-bar-list">
          {EP_PIPELINE_EX95.map((row) => (
            <div key={row.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: row.color }}>{row.label}</strong>
                <span className="mono ch4-bar-sub">{row.note}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(row.totalMs / 2.1) * 100}%`, background: row.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: row.color }}>{`${row.totalMs.toFixed(3)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>ms</span>
              </div>
            </div>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 144" width="100%" role="img" aria-label="例9.5无流水串行与双微批重叠流水时序对比图">
            {/* Legend row */}
            <g fontSize="8.8" fontFamily="var(--mono)">
              <rect x={tlPadL} y="7" width="10" height="8" fill="rgba(122,179,248,0.75)" />
              <text x={tlPadL + 14} y="14" fill="#7ab3f8">Dispatch (D)</text>
              <rect x={tlPadL + 90} y="7" width="10" height="8" fill="rgba(82,209,160,0.85)" />
              <text x={tlPadL + 104} y="14" fill="#52d1a0">GEMM 计算</text>
              <rect x={tlPadL + 174} y="7" width="10" height="8" fill="rgba(180,151,248,0.75)" />
              <text x={tlPadL + 188} y="14" fill="#b497f8">Combine (C)</text>
              <rect x={tlPadL + 266} y="7" width="10" height="8" fill="none" stroke="#d4735e" strokeWidth="1.2" strokeDasharray="2 1" />
              <text x={tlPadL + 280} y="14" fill="#d4735e">同步拖垮</text>
              <text x="728" y="14" textAnchor="end" fill="#6c6a66">例 9.5 · 共享时间轴 (ms)</text>
            </g>

            {/* Vertical guide lines for pipe2 & balanced end times */}
            <line x1={tlX(exPipe2.totalMs)} y1="24" x2={tlX(exPipe2.totalMs)} y2="124" stroke="#52d1a0" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.55" />
            <line x1={tlX(exBalanced.totalMs)} y1="24" x2={tlX(exBalanced.totalMs)} y2="124" stroke="#7ab3f8" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.45" />

            {/* Lane 1: Balanced serial */}
            <g>
              <text x={tlPadL - 8} y="39" textAnchor="end" fill={exBalanced.color} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                {exBalanced.label}
              </text>
              <text x={tlPadL - 8} y="50" textAnchor="end" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">
                无流水串行
              </text>
              {serialSegments(exBalanced).map((seg) => (
                <g key={`bal-${seg.key}`}>
                  <rect x={tlX(seg.start)} y="30" width={Math.max(1, tlW(seg.dur) - 1)} height="22" fill={seg.fill} rx="1" />
                  {tlW(seg.dur) >= 24 && (
                    <text
                      x={tlX(seg.start) + tlW(seg.dur) / 2}
                      y="44"
                      textAnchor="middle"
                      fill="#0b0b0c"
                      fontSize="8.2"
                      fontFamily="var(--mono)"
                      fontWeight="600"
                    >
                      {seg.label}
                    </text>
                  )}
                </g>
              ))}
              <text x={tlX(exBalanced.totalMs) + 7} y="44" fill={exBalanced.color} fontSize="9" fontFamily="var(--mono)" fontWeight="600">
                {`${exBalanced.totalMs.toFixed(3)} ms（无流水）`}
              </text>
            </g>

            {/* Lane 2: Hotspot serial */}
            <g>
              <text x={tlPadL - 8} y="69" textAnchor="end" fill={exHotspot.color} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                {exHotspot.label}
              </text>
              <text x={tlPadL - 8} y="80" textAnchor="end" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">
                同步屏障串行
              </text>
              <rect
                x={tlPadL - 1}
                y="58"
                width={tlW(exHotspot.totalMs) + 2}
                height="26"
                fill="rgba(212,115,94,0.08)"
                stroke="#d4735e"
                strokeWidth="1"
                strokeDasharray="4 2"
                rx="2"
              />
              {serialSegments(exHotspot).map((seg) => (
                <g key={`hot-${seg.key}`}>
                  <rect x={tlX(seg.start)} y="60" width={Math.max(1, tlW(seg.dur) - 1)} height="22" fill={seg.fill} rx="1" />
                  {tlW(seg.dur) >= 64 && (
                    <text
                      x={tlX(seg.start) + tlW(seg.dur) / 2}
                      y="74"
                      textAnchor="middle"
                      fill="#0b0b0c"
                      fontSize="8.2"
                      fontFamily="var(--mono)"
                      fontWeight="600"
                    >
                      {seg.label}
                    </text>
                  )}
                </g>
              ))}
              <text x={tlX(exHotspot.totalMs) + 7} y="74" fill={exHotspot.color} fontSize="9" fontFamily="var(--mono)" fontWeight="600">
                {`${exHotspot.totalMs.toFixed(3)} ms（拖垮屏障）`}
              </text>
            </g>

            {/* Lane 3: Dual-microbatch overlap pipeline */}
            <g>
              <text x={tlPadL - 8} y="102" textAnchor="end" fill={exPipe2.color} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                {exPipe2.label}
              </text>
              <text x={tlPadL - 8} y="113" textAnchor="end" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">
                A/B 重叠隐藏
              </text>
              {pipeCommSegs.map((seg) => (
                <g key={`p-comm-${seg.key}`}>
                  <rect x={tlX(seg.start)} y="92" width={Math.max(1, tlW(seg.dur) - 1)} height="13" fill={seg.fill} rx="1" />
                  <text
                    x={tlX(seg.start) + tlW(seg.dur) / 2}
                    y="101.5"
                    textAnchor="middle"
                    fill="#0b0b0c"
                    fontSize="7.4"
                    fontFamily="var(--mono)"
                    fontWeight="600"
                  >
                    {seg.label}
                  </text>
                </g>
              ))}
              {pipeCompSegs.map((seg) => (
                <g key={`p-comp-${seg.key}`}>
                  <rect x={tlX(seg.start)} y="107" width={Math.max(2, tlW(seg.dur))} height="10" fill="#52d1a0" rx="1" />
                  <text
                    x={tlX(seg.start) + tlW(seg.dur) / 2}
                    y="114.5"
                    textAnchor="middle"
                    fill="#0b0b0c"
                    fontSize="7.2"
                    fontFamily="var(--mono)"
                    fontWeight="700"
                  >
                    {seg.label}
                  </text>
                </g>
              ))}
              <text x={tlX(exPipe2.totalMs) + 7} y="107" fill={exPipe2.color} fontSize="9" fontFamily="var(--mono)" fontWeight="600">
                {`${exPipe2.totalMs.toFixed(3)} ms · 较均衡省 ${pipeSavePct.toFixed(1)}%（算 ${exPipe2.gemmMs.toFixed(3)} ms 重叠）`}
              </text>
            </g>

            {/* Bottom time axis */}
            <line x1={tlPadL} y1="126" x2={tlPadL + tlPlotW} y2="126" stroke="rgba(255,255,255,0.22)" />
            {tlTicks.map((t) => (
              <g key={`tick-${t}`}>
                <line x1={tlX(t)} y1="124" x2={tlX(t)} y2="128" stroke="rgba(255,255,255,0.35)" />
                <text x={tlX(t)} y="138" textAnchor="middle" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">
                  {t === 0 ? '0' : `${t.toFixed(1)} ms`}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${copyMode === 'nvlink' ? 'active' : ''}`} onClick={() => setCopyMode('nvlink')}>
            机内 HGX NVLink (450 GB/s)
          </button>
          <button type="button" className={`seg-btn ${copyMode === 'cx7' ? 'active' : ''}`} onClick={() => setCopyMode('cx7')}>
            跨机 ConnectX-7 (50 GB/s)
          </button>
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">串行复制准备耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${payCur.prepMs.toFixed(3)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每批稳态节省</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${payCur.savePerBatchMs.toFixed(3)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最少回本批数</div>
            <div className="vlm-kpi-val" style={{ color: copyMode === 'nvlink' ? '#63d48c' : '#d4735e' }}>
              {`第 ${payCur.paybackBatches} 批`}
            </div>
          </div>
        </div>
      </div>

      {/* V4.1 Production Contrast Table */}
      <div className="panel-box">
        <div className="mono panel-kicker">真实生产对照 · DeepSeek V4.1 的双时间尺度 EPLB（快统计 · 慢重排）</div>
        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>阶段</th>
                <th>并行度</th>
                <th>冗余副本</th>
                <th>EPLB 快慢窗口</th>
                <th>实测 moe_lb</th>
                <th>核心原因</th>
              </tr>
            </thead>
            <tbody>
              {V41_PROD_CONFIG.map((r) => (
                <tr key={r.stage}>
                  <td><strong style={{ color: r.color }}>{r.stage}</strong></td>
                  <td className="mono">{r.ep}</td>
                  <td className="mono">{r.redundant}</td>
                  <td className="mono">{r.window}</td>
                  <td className="mono" style={{ color: '#63d48c' }}>{r.lb}</td>
                  <td>{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：EP Skew 放大公式与副本回本批数">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="最忙卡负载比 moe_lb"
            tone="#d4735e"
            shapeTex={String.raw`\ge 1.0`}
            tex={String.raw`\begin{aligned}
\mathrm{moe\_lb} &= \frac{h \cdot \bar r + (E/\mathrm{EP} - 1) r_{\mathrm{other}}}{nk / \mathrm{EP}}
\end{aligned}`}
            summary="分母是每张卡的理想平均行数；当每卡专家数 E/EP 降到 1（如 EP256），热点再也没有同卡的冷门专家帮忙平均摊薄！"
            liveStrip={<span>{`当前 EP${ep}, ${hotMult}× 热点 → moe_lb = ${sk.moeLb.toFixed(3)}（均值卡等待 ${sk.idlePctAvg.toFixed(1)}%）`}</span>}
          >
            <FormulaDetailFold title="符号逐项拆解：为何 EP8 能吸收热点、EP256 却直接爆掉？" tag="数值对照" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>E / EP</code></strong>：每张卡平均托管的专家数。<code>EP8</code> 为 <code>32</code>，<code>EP256</code> 降为 <code>1</code>。</li>
                <li><strong><code>h · r̄</code> 与 <code>(E/EP − 1) · r<sub>other</sub></code></strong>：分子是“最忙卡”收到的总行数——由 1 个热点专家（平均行数 <code>r̄</code> 乘倍率 <code>h</code>）加上同卡剩下 <code>E/EP − 1</code> 个冷门专家组成。</li>
                <li><strong><code>nk / EP</code></strong>：分母是理想绝对均衡时每卡应分的平均行数（<code>n</code> token × 每 token 选 <code>k</code> 专家 ÷ 卡数 <code>EP</code>）。<code>EP256</code> 时同卡冷专家数为 <code>0</code>，<code>moe_lb</code> 直接裸奔等于 <code>h = 4.0×</code>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            既然单卡不能再靠冷专家对冲，工程上就给热点多放几份副本——用“一次拷贝”换“后续每批省时”。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="副本复制成本回本条件"
            tone="#eab354"
            shapeTex={String.raw`\text{batches}`}
            tex={String.raw`\begin{aligned}
N_{\mathrm{pay}} &= \left\lceil \frac{c\alpha + (c W_e / B_{\mathrm{link}})}{\Delta t_{\mathrm{batch}}} \right\rceil
\end{aligned}`}
            summary="先核查每卡是否装得下冗余权重；再看热点能持续多少批——若热点 10 批就飘走，跨机 23 批才回本的做法反而亏本！"
            liveStrip={<span>{`当前 ${copyMode === 'nvlink' ? 'NVLink' : 'CX-7'}：${payCur.prepMs.toFixed(3)} ms ÷ ${payCur.savePerBatchMs.toFixed(3)} ms → ${payCur.paybackBatches} 批`}</span>}
          >
            <FormulaDetailFold title="符号与双时间尺度：为何把“统计窗口”和“重排周期”拆开？">
              <ul className="formula-sym-list">
                <li><strong>分子 <code>cα + cW<sub>e</sub>/B<sub>link</sub></code></strong>：一次复制 <code>c</code> 份热点专家权重 <code>W<sub>e</sub></code> 的总搬运门票（固定启动延迟 <code>α</code> + 数据传输时长），除以分母每批稳态省下的时间 <code>Δt<sub>batch</sub></code>，再用 <code>⌈·⌉</code> 向上取整得出最少回本批数。</li>
                <li><strong>短统计窗口（<code>100–1,000</code> 步）</strong>：负责敏锐发现流量漂移，及时掌握最新热点分布。</li>
                <li><strong>长重排周期（<code>1,000–10,000</code> 步）</strong>：确保搬运成本能摊薄到足够多批次里，避免热点刚搬过去又移走导致无效抖动。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
