import { useState } from 'react';
import { QUANT_FORMATS, calcQuantTraffic } from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

function quantizeInt4Sym(group) {
  const maxAbs = Math.max(...group.map((v) => Math.abs(v)));
  const scale = maxAbs > 0 ? maxAbs / 7 : 1;
  return group.map((x) => {
    const q = Math.max(-7, Math.min(7, Math.round(x / scale)));
    const xHat = q * scale;
    const errPct = x !== 0 ? (Math.abs(xHat - x) / Math.abs(x)) * 100 : 0;
    return { x, scale, q, xHat, errPct };
  });
}

export default function QuantHardwareStep() {
  const [fmtId, setFmtId] = useState('mxfp4');
  const [fused, setFused] = useState(true);
  const [phase, setPhase] = useState('decode'); // 'decode' | 'prefill'
  const [splitGroup, setSplitGroup] = useState(false);
  const [outlier, setOutlier] = useState(100);

  const toyValues = [0.1, 0.2, 0.3, outlier];
  const toyQuant = splitGroup
    ? [...quantizeInt4Sym([0.1, 0.2, 0.3]), ...quantizeInt4Sym([outlier])]
    : quantizeInt4Sym(toyValues);
  const normalScale = toyQuant[0].scale;
  const outlierItem = toyQuant[3];
  const normalCollapsed = toyQuant.slice(0, 3).every((item) => item.q === 0);
  const mapNormalX = (v) => 44 + (Math.max(0, Math.min(0.35, v)) / 0.35) * 430;
  const int4Ticks = splitGroup ? Array.from({ length: 8 }, (_, k) => k * normalScale) : [0];

  const fmt = QUANT_FORMATS.find((f) => f.id === fmtId) || QUANT_FORMATS[2];
  const res = calcQuantTraffic({
    dim: 4096,
    bits: fmt.bits,
    groupSize: fmt.groupSize,
    scaleBytes: fmt.scaleBytes,
    fused,
  });

  const isBf16 = fmt.id === 'bf16';

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={3} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#52d1a0' }}>
        <div className="step-lead-meta">
          <span><code>BF16</code>= Brain Float 16（16 位脑浮点，2 B，训练基准）</span>
          <span><code>FP8 / MXFP4</code>= 8 位浮点 / 微缩放 4 位浮点（每 32 数共用 1 B 比例尺）</span>
          <span><code>INT4</code>= 4 位对称整数（刻度仅 [-7, 7]）</span>
          <span><code>GEMM</code>= General Matrix Multiply（通用矩阵乘法）</span>
          <span><code>W4A16 / W8A8</code>= 权重 4 位激活 16 位 / 权重激活双 8 位量化</span>
        </div>
      </div>

      {/* Lab A: Bit slicing & Group Scaling Volume */}
      <div className="panel-box">
        <div className="mono panel-kicker">比特拆解 · 数值格式结构与 4096×4096 矩阵（16M 参数）真实显存体积</div>

        <div className="sub-toolbar">
          {QUANT_FORMATS.map((q) => (
            <button key={q.id} type="button" className={`seg-btn ${fmtId === q.id ? 'active' : ''}`} onClick={() => setFmtId(q.id)}>
              {q.name}
            </button>
          ))}
        </div>

        <div className="ch4-bit-bar-wrap">
          <div className="ch4-bit-bar">
            {fmt.layout.map((seg) => (
              <div
                key={seg.label}
                className="ch4-bit-seg"
                style={{ flex: seg.bits, background: `${seg.color}28`, borderColor: seg.color, color: seg.color }}
              >
                <span className="mono">{`${seg.bits}b`}</span>
                <span>{seg.label}</span>
              </div>
            ))}
          </div>
          <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{fmt.note}</p>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">量化权重本体</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${res.dataMiB.toFixed(2)} MiB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">分组缩放因子开销</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>
              {`${res.scaleMiB.toFixed(2)} MiB (${res.scaleOverheadPct.toFixed(2)}%)`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">真实总存储 V_W</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>
              {`${res.quantWeightMiB.toFixed(2)} MiB`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对 BF16 (32 MiB) 压缩</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>
              {`${res.compressRatio.toFixed(2)}× (${res.pctOfBf16.toFixed(1)}%)`}
            </div>
          </div>
        </div>
      </div>

      {/* Lab A2: 4-Number Outlier INT4 Group Scaling Toy */}
      <div className="panel-box">
        <div className="mono panel-kicker">原理玩具 · 4 数字离群值量化对照（为什么非要分组缩放？）</div>

        <div className="sub-toolbar">
          <button
            type="button"
            className={`seg-btn ${!splitGroup ? 'active' : ''}`}
            onClick={() => setSplitGroup(false)}
          >
            整组 4 数共用 1 个 INT4 Scale
          </button>
          <button
            type="button"
            className={`seg-btn ${splitGroup ? 'active' : ''}`}
            onClick={() => setSplitGroup(true)}
          >
            拆成两组（隔离离群值）
          </button>
        </div>

        <div className="vlm-slider-row" style={{ marginBottom: 10 }}>
          <span className="mono">{`第 4 个离群值大小：${outlier.toFixed(1)}（前 3 数固定为 0.1, 0.2, 0.3）`}</span>
          <input
            type="range"
            min="10"
            max="100"
            step="10"
            value={outlier}
            onChange={(e) => setOutlier(Number(e.target.value))}
          />
        </div>

        <div className="svg-wrap wide-scroll">
          <svg viewBox="0 0 740 156" width="100%" role="img" aria-label="4 数字离群值在共用与分组 INT4 Scale 下的刻度对比图">
            <rect x="0" y="0" width="740" height="156" fill="#0f0f11" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

            {/* Left Zoom Panel: Normal range [0 .. 0.35] */}
            <rect x="18" y="14" width="482" height="122" fill="#18181d" stroke={splitGroup ? 'rgba(82,209,160,0.4)' : 'rgba(212,115,94,0.42)'} strokeWidth="1.2" />
            <text x="30" y="32" fill="#f2efe9" fontSize="10.2" fontWeight="600">放大刻度区 [0.00 ~ 0.35]（3 个正常权重）</text>
            <text x="488" y="32" textAnchor="end" fill={splitGroup ? '#52d1a0' : '#d4735e'} fontSize="9.2" fontFamily="var(--mono)">
              {splitGroup
                ? `步长 s = ${normalScale.toFixed(3)}（7 格铺满区间）`
                : `步长 s = ${normalScale.toFixed(2)}（远大于 0.35）`}
            </text>

            {/* Axis line */}
            <line x1="44" y1="82" x2="474" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />

            {/* INT4 grid ticks inside [0..0.35] */}
            {int4Ticks.map((tickVal, k) => {
              const tx = mapNormalX(tickVal);
              return (
                <g key={`tick-${k}`}>
                  <line
                    x1={tx}
                    y1={73}
                    x2={tx}
                    y2={91}
                    stroke={splitGroup ? '#52d1a0' : '#d4735e'}
                    strokeWidth={k === 0 ? 1.8 : 1.1}
                    opacity={k === 0 ? 0.9 : 0.45}
                  />
                </g>
              );
            })}

            {!splitGroup && (
              <g>
                <line x1="452" y1="68" x2="484" y2="68" stroke="#d4735e" strokeWidth="1.2" strokeDasharray="3 2" />
                <text x="488" y="102" textAnchor="end" fill="#d4735e" fontSize="8.8" fontFamily="var(--mono)">
                  {`下一格 q=1 在 ${normalScale.toFixed(2)} →`}
                </text>
              </g>
            )}

            {/* Plot 3 normal numbers: original vs quantized */}
            {toyQuant.slice(0, 3).map((item, idx) => {
              const ox = mapNormalX(item.x);
              const qx = mapNormalX(item.xHat);
              const qColor = splitGroup ? '#52d1a0' : '#d4735e';
              return (
                <g key={`norm-${idx}`}>
                  <line x1={ox} y1={71} x2={qx} y2={93} stroke={qColor} strokeWidth="1.2" strokeDasharray={splitGroup ? '2 2' : '3 2'} opacity="0.85" />
                  <circle cx={ox} cy={68} r="4.5" fill="#0f0f11" stroke="#7ab3f8" strokeWidth="2" />
                  <text x={ox} y={55} textAnchor="middle" fill="#7ab3f8" fontSize="9.2" fontFamily="var(--mono)">
                    {`原 ${item.x.toFixed(1)}`}
                  </text>
                  <circle cx={qx} cy={96} r="4.5" fill={qColor} />
                  {splitGroup && (
                    <text x={qx} y={118} textAnchor="middle" fill="#52d1a0" fontSize="8.8" fontFamily="var(--mono)">
                      {`${item.xHat.toFixed(3)} (${item.errPct.toFixed(0)}%)`}
                    </text>
                  )}
                </g>
              );
            })}

            {normalCollapsed && (
              <g>
                <circle cx="44" cy="96" r="8" fill="rgba(212,115,94,0.22)" stroke="#d4735e" strokeWidth="1.4" />
                <text x="44" y="99" textAnchor="middle" fill="#f2efe9" fontSize="8" fontWeight="700" fontFamily="var(--mono)">×3</text>
                <text x="58" y="118" fill="#d4735e" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
                  全部塌缩为 0.00（误差 100%！）
                </text>
              </g>
            )}

            {/* Axis break marker */}
            <text x="508" y="86" textAnchor="middle" fill="#6c6a66" fontSize="11" fontFamily="var(--mono)">//</text>

            {/* Right Panel: Isolated Outlier */}
            <rect x="516" y="14" width="206" height="122" fill="#18181d" stroke={splitGroup ? 'rgba(82,209,160,0.4)' : 'rgba(234,179,84,0.45)'} strokeWidth="1.2" />
            <text x="619" y="32" textAnchor="middle" fill="#eab354" fontSize="10.2" fontWeight="600">{`离群值 [${outlier.toFixed(0)}]`}</text>
            <text x="619" y="49" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
              {`s = ${outlierItem.scale.toFixed(2)} · q = ${outlierItem.q}`}
            </text>

            <line x1="542" y1="82" x2="692" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />
            <line x1="542" y1="74" x2="542" y2="90" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
            <line x1="692" y1="74" x2="692" y2="90" stroke="#eab354" strokeWidth="1.6" />
            <text x="542" y="102" textAnchor="middle" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">0</text>
            <text x="692" y="102" textAnchor="middle" fill="#eab354" fontSize="8.2" fontFamily="var(--mono)">{outlier.toFixed(0)}</text>

            <circle cx="692" cy="68" r="4.5" fill="#0f0f11" stroke="#eab354" strokeWidth="2" />
            <circle cx="692" cy="96" r="4.5" fill="#63d48c" />
            <text x="615" y="72" textAnchor="middle" fill="#eab354" fontSize="8.8" fontFamily="var(--mono)">{`原 ${outlier.toFixed(1)}`}</text>
            <text x="615" y="96" textAnchor="middle" fill="#63d48c" fontSize="8.8" fontFamily="var(--mono)">{`还原 ${outlierItem.xHat.toFixed(1)}`}</text>

            <text x="619" y="120" textAnchor="middle" fill={splitGroup ? '#52d1a0' : '#d4735e'} fontSize="8.8" fontWeight="600">
              {splitGroup ? '独占 Scale · 隔离保护' : '拉爆同组 Scale 污染前 3 数'}
            </text>

            {/* Bottom Legend */}
            <circle cx="30" cy="146" r="3.5" fill="#0f0f11" stroke="#7ab3f8" strokeWidth="1.6" />
            <text x="39" y="149" fill="#a19f9a" fontSize="8.8">空心点：原始浮点值</text>
            <circle cx="172" cy="146" r="3.5" fill={splitGroup ? '#52d1a0' : '#d4735e'} />
            <text x="181" y="149" fill="#a19f9a" fontSize="8.8">实心点：INT4 对称量化还原值 x̂ = q × s（q ∈ [-7, 7]）</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          {toyQuant.map((item, idx) => (
            <div key={`toy-kpi-${idx}`} className="vlm-kpi">
              <div className="vlm-kpi-label">{`原值 ${item.x.toFixed(1)} · q=${item.q}`}</div>
              <div className="vlm-kpi-val" style={{ color: item.errPct >= 50 ? '#d4735e' : '#63d48c' }}>
                {`${item.xHat.toFixed(idx === 3 ? 1 : splitGroup ? 3 : 2)}（误 ${item.errPct.toFixed(1)}%）`}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: Fused vs Unfused Dequant + Decode vs Prefill Selector */}
      <div className="panel-box">
        <div className="mono panel-kicker">访存对决 · 片上随路反量化 vs 落盘灾难 + 何时必须“双量化”</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!fused ? 'active' : ''}`} onClick={() => setFused(false)}>
            错误：未融合（先还原写回显存）
          </button>
          <button type="button" className={`seg-btn ${fused ? 'active' : ''}`} onClick={() => setFused(true)}>
            正确：融合（寄存器内随路反量化）
          </button>
          <button type="button" className={`seg-btn ${phase === 'decode' ? 'active' : ''}`} onClick={() => setPhase('decode')}>
            场景：Decode (M=1)
          </button>
          <button type="button" className={`seg-btn ${phase === 'prefill' ? 'active' : ''}`} onClick={() => setPhase('prefill')}>
            场景：Prefill (M=4096)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 165" width="100%" role="img" aria-label="反量化融合与未融合显存流量对比图">
            {/* HBM Box */}
            <rect x="20" y="34" width="142" height="92" fill="#18181d" stroke="#d4735e" strokeWidth="1.5" />
            <text x="91" y="64" textAnchor="middle" fill="#d4735e" fontSize="11.5" fontWeight="600">HBM 显存大仓库</text>
            <text x="91" y="84" textAnchor="middle" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">
              {isBf16 ? '存 BF16: 32.0 MiB' : `存量化: ${res.quantWeightMiB.toFixed(1)} MiB`}
            </text>
            <text x="91" y="102" textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">
              {isBf16 ? '无需反量化' : `总搬运 ${res.totalHbmMiB.toFixed(1)} MiB`}
            </text>

            {fused || isBf16 ? (
              <>
                <line x1="162" y1="80" x2="310" y2="80" stroke={phase === 'prefill' && !isBf16 ? '#eab354' : '#52d1a0'} strokeWidth="3" />
                <polygon points="310,74 324,80 310,86" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#52d1a0'} />
                <text x="242" y="68" textAnchor="middle" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#52d1a0'} fontSize="10" fontFamily="var(--mono)">
                  {`只读 1 次 ${res.quantWeightMiB.toFixed(1)} MiB`}
                </text>

                <rect
                  x="326"
                  y="34"
                  width="194"
                  height="92"
                  fill={phase === 'prefill' && !isBf16 ? 'rgba(234,179,84,0.12)' : 'rgba(82,209,160,0.12)'}
                  stroke={phase === 'prefill' && !isBf16 ? '#eab354' : '#52d1a0'}
                  strokeWidth="1.5"
                />
                <text x="423" y="62" textAnchor="middle" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#52d1a0'} fontSize="11" fontWeight="600">
                  {isBf16 ? '直接通路（BF16）' : phase === 'prefill' ? '激活+权重双量化' : '片上寄存器（随路还原）'}
                </text>
                <text x="423" y="82" textAnchor="middle" fill="#a19f9a" fontSize="9.8">
                  {isBf16 ? '直接送进 BF16 矩阵核' : phase === 'prefill' ? `${fmt.name} 组内低精度点积` : '乘 Scale 变 BF16 不落盘'}
                </text>
                <text x="423" y="102" textAnchor="middle" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#63d48c'} fontSize="9.8" fontFamily="var(--mono)">
                  {isBf16 ? '基准 32.0 MiB' : phase === 'prefill' ? '组外再乘缩放因子' : `省 ${(100 - res.pctOfBf16).toFixed(1)}% 流量`}
                </text>

                <line x1="520" y1="80" x2="578" y2="80" stroke={phase === 'prefill' && !isBf16 ? '#eab354' : '#7ab3f8'} strokeWidth="3" />
                <polygon points="578,74 592,80 578,86" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#7ab3f8'} />

                <rect
                  x="594"
                  y="34"
                  width="126"
                  height="92"
                  fill="#18181d"
                  stroke={phase === 'prefill' && !isBf16 ? '#eab354' : '#7ab3f8'}
                  strokeWidth="1.5"
                />
                <text x="657" y="68" textAnchor="middle" fill={phase === 'prefill' && !isBf16 ? '#eab354' : '#7ab3f8'} fontSize="10.8" fontWeight="600">
                  {isBf16 || phase === 'decode' ? 'BF16 Tensor Core' : '低精度矩阵核'}
                </text>
                <text x="657" y="88" textAnchor="middle" fill="#a19f9a" fontSize="9.5">
                  {isBf16 ? '标准基准吞吐' : phase === 'prefill' ? '2×–4× 算力加速' : 'W4A16 提速带宽'}
                </text>
              </>
            ) : (
              <>
                <line x1="162" y1="56" x2="290" y2="56" stroke="#eab354" strokeWidth="2.5" />
                <polygon points="290,51 302,56 290,61" fill="#eab354" />
                <text x="230" y="47" textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">
                  {`① 读 ${res.quantWeightMiB.toFixed(1)} MiB`}
                </text>

                <rect x="304" y="30" width="144" height="50" fill="rgba(212,115,94,0.16)" stroke="#d4735e" strokeWidth="1.5" />
                <text x="376" y="52" textAnchor="middle" fill="#d4735e" fontSize="10.5" fontWeight="600">独立反量化核</text>
                <text x="376" y="68" textAnchor="middle" fill="#a19f9a" fontSize="9.5">写回 BF16 (32 MiB)</text>

                <line x1="304" y1="98" x2="174" y2="98" stroke="#d4735e" strokeWidth="2.5" />
                <polygon points="174,93 162,98 174,103" fill="#d4735e" />
                <text x="238" y="114" textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">
                  ② 写回 32.0 MiB（炸！）
                </text>

                <line x1="448" y1="100" x2="578" y2="100" stroke="#d4735e" strokeWidth="2.5" strokeDasharray="5 3" />
                <polygon points="578,95 592,100 578,105" fill="#d4735e" />
                <text x="515" y="90" textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">
                  ③ 再读 32.0 MiB
                </text>

                <rect x="594" y="34" width="126" height="92" fill="#18181d" stroke="#7ab3f8" strokeWidth="1.5" />
                <text x="657" y="72" textAnchor="middle" fill="#7ab3f8" fontSize="11.5" fontWeight="600">BF16 GEMM</text>
                <text x="657" y="92" textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">
                  {`${(res.totalHbmMiB / 32).toFixed(2)}× 反向膨胀`}
                </text>
              </>
            )}
          </svg>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: phase === 'decode' ? '#52d1a0' : '#eab354' }}>
            {phase === 'decode' ? 'Decode (M=1，带宽受限)：' : 'Prefill (M=4096，算力受限)：'}
          </strong>
          <span>
            {phase === 'decode'
              ? '瓶颈全在搬权重！所以只要把权重压到 4-bit 并片上随路反量化（W4A16），不用冒着量化激活掉点的风险，就能白赚近 3.8 倍带宽加速！'
              : '瓶颈已经切到算力峰值！W4A16 还原后还是跑 BF16 矩阵核，速度几乎不变（甚至因为多了反量化指令略慢）。这时必须用 FP8 / W8A8 / MXFP4「激活+权重双量化」才能解锁 2×–4× 的低精度 Tensor Core 吞吐！'}
          </span>
        </div>
        <div className="explain-grid">
          <div className="explain-card tone-ok">
            <h4 className="explain-card-title">用白话看懂：为啥反量化一落盘就变“负优化”？</h4>
            <div className="explain-card-body">
              <p>
                把压缩包裹搬进 <strong>HBM 显存</strong>旁边后，如果先派一个算子拆包还原成 32 MiB 大 BF16 <strong>再塞回显存仓库</strong>，然后再让矩阵乘算子从仓库重新读出来——一来一回白白多搬 <strong>64 MiB</strong>。
              </p>
              <p>
                <strong>正确做法（融合）</strong>：在芯片片上寄存器里边读 4-bit 边乘比例尺，还原完直接喂给计算核，绝不写回显存。
              </p>
            </div>
          </div>
          <div className="explain-card tone-q">
            <h4 className="explain-card-title">4096×4096 矩阵（16M 参）总显存流量对照</h4>
            <div className="data-table-wrap" style={{ marginTop: 4 }}>
              <table className="data-table is-compact">
                <thead>
                  <tr>
                    <th>方案</th>
                    <th>总流量</th>
                    <th>相对 BF16</th>
                    <th>适用阶段</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>BF16 基准</td>
                    <td className="mono">32.0 MiB</td>
                    <td className="mono">1.00×</td>
                    <td>训练 / 精度标杆</td>
                  </tr>
                  <tr>
                    <td>MXFP4 融合</td>
                    <td className="mono" style={{ color: '#63d48c' }}>8.5 MiB</td>
                    <td className="mono" style={{ color: '#63d48c' }}>0.27× (省73%)</td>
                    <td>Decode 带宽受限</td>
                  </tr>
                  <tr>
                    <td>MXFP4 未融合</td>
                    <td className="mono" style={{ color: '#d4735e' }}>72.5 MiB</td>
                    <td className="mono" style={{ color: '#d4735e' }}>2.27× (反慢!)</td>
                    <td>反面教材（严禁）</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：分组量化体积 V_W 与双量化内积分解"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="含缩放因子元数据的真实权重体积"
            tone="#52d1a0"
            shapeTex={String.raw`V_W = \text{Bytes}`}
            tex={String.raw`\begin{aligned}
V_W &= \frac{n \times b}{8} + \frac{n}{g} \times s
\end{aligned}`}
            summary="左边是 n 个权重本身占多少字节（b 位 ÷ 8）；右边是每 g 个权重分成一组后，一共 n/g 组、每组存 s 字节缩放因子。别漏算右边这笔“包装费”！"
            liveStrip={
              <span className="mono">
                {`${fmt.name}：${res.dataMiB.toFixed(2)} MiB + ${res.scaleMiB.toFixed(2)} MiB = ${res.quantWeightMiB.toFixed(2)} MiB`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号与 ÷ / × 含义" tag="符号 + 运算" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">n × b ÷ 8</span>
                    <span className="formula-sym-text"><strong>量化权重本体</strong>：<code>n = 4096² ≈ 16.78M</code> 个参数 × 每个 <code>b = 4</code> 比特 ÷ 8 转字节 = <code>8.0 MiB</code>。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">(n ÷ g) × s</span>
                    <span className="formula-sym-text"><strong>分组缩放元数据</strong>：MXFP4 每 <code>g = 32</code> 个数共用 1 个 <code>s = 1 B</code> 比例尺 → 额外 <code>0.5 MiB</code>（总 8.5 MiB，占 6.25%）。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">未融合代价</span>
                    <span className="formula-sym-text">若先写回再重读 BF16：<code>8.5 + 32.0 + 32.0 = 72.5 MiB</code>，比直接读 BF16 膨胀 <code>2.27×</code>。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="仅量化权重适合 Decode"
            to="Prefill 想提速 2–4 倍需要连激活 x 一起量化"
          >
            借分配律把高精度的缩放因子 a<sub>g</sub>, b<sub>g,j</sub> 提到组外，让整组整数/FP4 点积直接交给低精度矩阵单元。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="激活 + 权重双量化的分组内积"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{FP8/MXFP4 Tensor Core}`}
            tex={String.raw`\begin{aligned}
y_j &\approx \sum_g a_g b_{g,j} \left(\sum_{k \in g} q_{x,k} q_{w,kj}\right)
\end{aligned}`}
            summary="括号里全是 4-bit 或 8-bit 的低精度乘加，硬件矩阵单元一次就能高吞吐吞掉整组；出括号后再乘上这一组的浮点缩放因子 a_g · b_{g,j}，加进 FP32 累加器保住精度。"
            liveStrip={<span className="mono">动态激活量化（g=128）可把相对 L2 误差压在 &lt; 2%，但必须和前序算子融合以免多搬一次激活。</span>}
          >
            <FormulaDetailFold title="为什么必须把缩放因子提到括号外面？" tag="符号 + 分配律" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">q_x, q_w</span>
                    <span className="formula-sym-text"><strong>括号内低精度点积</strong>：同一组 <code>g</code> 里的激活 <code>q_x</code> 和权重 <code>q_w</code> 都是 4-bit/8-bit，低精度 Tensor Core 可以高速整组累加。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">a<sub>g</sub> · b<sub>g,j</sub></span>
                    <span className="formula-sym-text"><strong>括号外浮点还原</strong>：借乘法分配律把比例尺提到求和号外，整组只做 1 次高精度乘法再加进 FP32 累加器，又快又稳。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
