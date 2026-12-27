import { useState } from 'react';
import { QUANT_FORMATS, calcQuantTraffic } from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

export default function QuantHardwareStep() {
  const [fmtId, setFmtId] = useState('mxfp4');
  const [fused, setFused] = useState(true);
  const [phase, setPhase] = useState('decode'); // 'decode' | 'prefill'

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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① 为什么要发明 FP8 / MXFP4？</strong>
          既然搬 1 字节又慢又费电，最直接的办法就是把 2 字节（BF16）的权重压成 1 字节甚至 <strong>0.5 字节（4-bit）</strong>，传送带一下能运 2–4 倍多！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 压完怎么防止数字全糊成一团？</strong>
          按小队“分组缩放”（比如每 32 个数字共用 1 字节缩放系数）。所以真实体积不止 <code>n·b/8</code>，还要加一笔 <strong>元数据账</strong>（MXFP4 多 +6.25%）。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 最致命的反直觉坑在哪？</strong>
          如果写了个笨程序“先把 4-bit 权重还原成 BF16 写回显存，再启动矩阵乘去读”，总流量会暴涨到 <strong>72.5 MiB</strong>，比不量化还慢一倍多！
        </div>
      </div>

      {/* Lab A: Bit slicing & Group Scaling Volume */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 数值比特结构与 4096×4096 矩阵（16M 参数）真实显存体积</div>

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

      {/* Lab B: Fused vs Unfused Dequant + Decode vs Prefill Selector */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 片上随路反量化 vs 落盘灾难 + 何时必须“双量化”</div>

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
              {isBf16 ? '无需反量化' : fused ? `总搬运 ${res.totalHbmMiB.toFixed(1)} MiB` : `总搬运 ${res.totalHbmMiB.toFixed(1)} MiB`}
            </text>

            {fused || isBf16 ? (
              <>
                <line x1="162" y1="80" x2="310" y2="80" stroke="#52d1a0" strokeWidth="3" />
                <polygon points="310,74 324,80 310,86" fill="#52d1a0" />
                <text x="242" y="68" textAnchor="middle" fill="#52d1a0" fontSize="10" fontFamily="var(--mono)">
                  {`只读 1 次 ${res.quantWeightMiB.toFixed(1)} MiB`}
                </text>

                <rect x="326" y="34" width="194" height="92" fill="rgba(82,209,160,0.12)" stroke="#52d1a0" strokeWidth="1.5" />
                <text x="423" y="64" textAnchor="middle" fill="#52d1a0" fontSize="11.5" fontWeight="600">片上寄存器（随路还原）</text>
                <text x="423" y="84" textAnchor="middle" fill="#a19f9a" fontSize="10">
                  {isBf16 ? '直接送进 BF16 矩阵核' : '乘 Scale 变 BF16 不落盘'}
                </text>
                <text x="423" y="103" textAnchor="middle" fill="#63d48c" fontSize="10" fontFamily="var(--mono)">
                  {isBf16 ? '基准 32.0 MiB' : `比 BF16 省 ${(100 - res.pctOfBf16).toFixed(1)}% 流量`}
                </text>

                <line x1="520" y1="80" x2="578" y2="80" stroke="#7ab3f8" strokeWidth="3" />
                <polygon points="578,74 592,80 578,86" fill="#7ab3f8" />

                <rect x="594" y="34" width="126" height="92" fill="#18181d" stroke="#7ab3f8" strokeWidth="1.5" />
                <text x="657" y="72" textAnchor="middle" fill="#7ab3f8" fontSize="11.5" fontWeight="600">Tensor Core</text>
                <text x="657" y="92" textAnchor="middle" fill="#a19f9a" fontSize="10">直接完成乘加</text>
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
            tex={String.raw`V_W = \frac{n \times b}{8} + \frac{n}{g} \times s`}
            summary="左边是 n 个权重本身占多少字节（b 位 ÷ 8）；右边是每 g 个权重分成一组后，一共 n/g 组、每组存 s 字节缩放因子。别漏算右边这笔“包装费”！"
            liveStrip={
              <span className="mono">
                {`${fmt.name}：${res.dataMiB.toFixed(2)} MiB + ${res.scaleMiB.toFixed(2)} MiB = ${res.quantWeightMiB.toFixed(2)} MiB`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号含义" tag="符号含义" tone="#52d1a0" defaultOpen>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>n, b</div>总参数量 n = 4096×4096 ≈ 16.78M；每个权重占 b 个比特（<code>÷8</code> 换算成字节）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>g, s</div>分组大小 g（如 MXFP4 每 32 个一组），每组缩放因子占 s 字节（1 B）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            fromLabel="仅量化权重适合 Decode"
            toLabel="Prefill 想提速 2–4 倍需要连激活 x 一起量化"
            reason="借分配律把高精度的缩放因子 a_g, b_{g,j} 提到组外，让整组整数/FP4 点积直接交给低精度矩阵单元。"
            tone="#7ab3f8"
          />

          <FormulaStepCard
            step={2}
            total={2}
            title="激活 + 权重双量化的分组内积"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{FP8/MXFP4 Tensor Core}`}
            tex={String.raw`y_j \approx \sum_g a_g b_{g,j} \left(\sum_{k \in g} q_{x,k} q_{w,kj}\right)`}
            summary="括号里全是 4-bit 或 8-bit 的低精度乘加，硬件矩阵单元一次就能高吞吐吞掉整组；出括号后再乘上这一组的浮点缩放因子 a_g · b_{g,j}，加进 FP32 累加器保住精度。"
            liveStrip={<span className="mono">动态激活量化（g=128）可把相对 L2 误差压在 &lt; 2%，但必须和前序算子融合以免多搬一次激活。</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
