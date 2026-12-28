import { useMemo, useState } from 'react';
import {
  GPUS,
  GPU_ORDER,
  MODELS,
  PRECISIONS,
  PRECISION_ORDER,
  calcCapacity,
  calcTimeBounds,
} from '../../../data/ch1Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch1FormulaLadder from './Ch1FormulaLadder.jsx';

const BATCH_MARKS = [1, 2, 4, 8, 16, 32, 64, 128, 148, 256, 512];

export default function BatchRooflineStep() {
  const [gpuId, setGpuId] = useState('h100');
  const [precisionId, setPrecisionId] = useState('int8');
  const [batchIdx, setBatchIdx] = useState(0); // index into BATCH_MARKS
  const [includeKv, setIncludeKv] = useState(false);

  const gpu = GPUS[gpuId];
  const prec = PRECISIONS[precisionId];
  const batch = BATCH_MARKS[batchIdx];
  const model = MODELS.llama70b;

  const weightReadGB = precisionId === 'int8' ? 70 : model.weightGB[precisionId];
  const effBw = weightReadGB / (model.approxParams / 1e9);
  const kvReadGB = includeKv ? (batch * 8192 * model.kvKiBPerTok * 1024) / 1e9 : 0;
  const res = calcTimeBounds({
    params: model.approxParams,
    bytesPerParam: prec.bytesPerParam,
    weightReadGB,
    kvReadGB,
    batch,
    bwGBs: gpu.bwGBs,
    piTflops: gpu.piTflops,
    overlap: true,
  });

  // Check if VRAM actually allows holding this batch of 8K requests on 1 card!
  const cap = calcCapacity({
    modelId: 'llama70b',
    precisionId,
    gpuId,
    gpuCount: 1,
    ctx: 8192,
    batch,
  });

  // Log-log Roofline SVG geometry (viewBox 0 0 760 280)
  const plot = useMemo(() => {
    const padL = 62;
    const padR = 26;
    const padT = 26;
    const padB = 46;
    const W = 760 - padL - padR;
    const H = 280 - padT - padB;
    const xMin = Math.log10(0.5);
    const xMax = Math.log10(2048);
    const yMin = Math.log10(1);
    const yMax = Math.log10(1500);

    const sx = (iVal) => padL + ((Math.log10(Math.max(iVal, 0.5)) - xMin) / (xMax - xMin)) * W;
    const sy = (pVal) => padT + H - ((Math.log10(Math.max(pVal, 1)) - yMin) / (yMax - yMin)) * H;

    const ridgeI = res.ridgePoint;
    const xStart = 0.5;
    const yStart = (gpu.bwGBs * xStart) / 1000;
    const xEnd = 2048;

    const pathD = `M ${sx(xStart).toFixed(1)} ${sy(yStart).toFixed(1)} L ${sx(ridgeI).toFixed(1)} ${sy(gpu.piTflops).toFixed(1)} L ${sx(xEnd).toFixed(1)} ${sy(gpu.piTflops).toFixed(1)}`;
    const areaD = `${pathD} L ${sx(xEnd).toFixed(1)} ${sy(1).toFixed(1)} L ${sx(xStart).toFixed(1)} ${sy(1).toFixed(1)} Z`;

    return {
      padL, padR, padT, padB, W, H, sx, sy, pathD, areaD, ridgeI,
      xTicks: [1, 4, 16, 64, 256, 1024],
      yTicks: [1, 10, 100, 1000],
      dotX: sx(res.arithmeticIntensity),
      dotY: sy(res.achievedTflops),
    };
  }, [gpu, res]);

  return (
    <div className="stage-stack">
      <Ch1FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          既然单用户 Decode 搬 1 趟权重（心算近似 <code>70 GB</code>，对应第 3 节精确账本 <code>73.73 GB</code>）几乎全花在等数据上，那就把 <strong>B 个用户拼成一批</strong>共享这一次搬运——拖动 B 看工作点怎么沿斜坡爬上 Roofline 拐点，同时留意「吞吐涨了，单用户没变快」和 8K KV 显存反噬。
        </p>
      </div>

      <div className="panel-box">
        {/* Controls */}
        <div className="ctrl-grid">
          <div className="ctrl-row">
            <span className="mono ctrl-label">目标显卡</span>
            <div className="ctrl-pills">
              {GPU_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${gpuId === id ? 'active' : ''}`}
                  onClick={() => setGpuId(id)}
                >
                  {GPUS[id].short}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-row">
            <span className="mono ctrl-label">权重精度</span>
            <div className="ctrl-pills">
              {PRECISION_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${precisionId === id ? 'active' : ''}`}
                  onClick={() => setPrecisionId(id)}
                >
                  {PRECISIONS[id].short}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 10 }}>
          <span className="mono" style={{ color: '#f2efe9', fontWeight: 600 }}>
            {`同时服务的用户数 B = ${batch}`}
          </span>
          <input
            type="range"
            min="0"
            max={BATCH_MARKS.length - 1}
            step="1"
            value={batchIdx}
            onChange={(e) => setBatchIdx(Number(e.target.value))}
          />
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => setBatchIdx(BATCH_MARKS.indexOf(8))}
          >
            试看 B=8
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => setBatchIdx(BATCH_MARKS.indexOf(148))}
          >
            跳到 B=148
          </button>
          <button
            type="button"
            className={`seg-btn ${includeKv ? 'active' : ''}`}
            onClick={() => setIncludeKv((v) => !v)}
          >
            {includeKv ? '✓ 已含 8K KV 读取' : '含 8K KV 读取'}
          </button>
        </div>

        {/* Roofline Log-Log SVG */}
        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 760 280" width="100%" role="img" aria-label="对数坐标 Roofline 屋顶线图">
            {/* Grid */}
            {plot.xTicks.map((t) => (
              <g key={`x-${t}`}>
                <line x1={plot.sx(t)} y1={plot.padT} x2={plot.sx(t)} y2={280 - plot.padB} stroke="rgba(255,255,255,0.06)" />
                <text x={plot.sx(t)} y={280 - plot.padB + 17} textAnchor="middle" fill="#8c8a85" fontSize="10.5" fontFamily="var(--mono)">
                  {t}
                </text>
              </g>
            ))}
            {plot.yTicks.map((t) => (
              <g key={`y-${t}`}>
                <line x1={plot.padL} y1={plot.sy(t)} x2={760 - plot.padR} y2={plot.sy(t)} stroke="rgba(255,255,255,0.06)" />
                <text x={plot.padL - 8} y={plot.sy(t) + 4} textAnchor="end" fill="#8c8a85" fontSize="10.5" fontFamily="var(--mono)">
                  {t}
                </text>
              </g>
            ))}

            {/* Axes */}
            <line x1={plot.padL} y1={plot.padT} x2={plot.padL} y2={280 - plot.padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={plot.padL} y1={280 - plot.padB} x2={760 - plot.padR} y2={280 - plot.padB} stroke="rgba(255,255,255,0.28)" />

            {/* Roofline shaded area + line */}
            <path d={plot.areaD} fill="rgba(122,179,248,0.06)" />
            <path d={plot.pathD} fill="none" stroke={gpu.tone} strokeWidth="2.4" />

            {/* Ridge Point dashed vertical line */}
            <line
              x1={plot.sx(plot.ridgeI)}
              y1={plot.sy(gpu.piTflops)}
              x2={plot.sx(plot.ridgeI)}
              y2={280 - plot.padB}
              stroke="rgba(234,179,84,0.5)"
              strokeDasharray="4 4"
            />
            <circle cx={plot.sx(plot.ridgeI)} cy={plot.sy(gpu.piTflops)} r="4" fill="#eab354" />
            <rect
              x={plot.sx(plot.ridgeI) - 78}
              y={280 - plot.padB - 28}
              width="156"
              height="20"
              rx="2"
              fill="#0b0b0c"
              stroke="rgba(234,179,84,0.45)"
              strokeWidth="0.9"
            />
            <text
              x={plot.sx(plot.ridgeI)}
              y={280 - plot.padB - 14}
              textAnchor="middle"
              fill="#eab354"
              fontSize="10.2"
              fontFamily="var(--mono)"
            >
              {`拐点 I*=${plot.ridgeI.toFixed(0)} (B*≈${res.turningBatch.toFixed(0)})`}
            </text>

            {/* Zone labels */}
            <text x={plot.padL + 14} y={plot.padT + 20} fill="#d4735e" fontSize="11" fontFamily="var(--mono)">
              ← 带宽斜坡（Memory-Bound）
            </text>
            <text x={760 - plot.padR - 8} y={plot.sy(gpu.piTflops) - 8} textAnchor="end" fill="#52d1a0" fontSize="10.8" fontFamily="var(--mono)">
              算力平顶（Compute-Bound）→
            </text>

            {/* Live Operating Point */}
            <line
              x1={plot.dotX}
              y1={plot.dotY}
              x2={plot.dotX}
              y2={280 - plot.padB}
              stroke="rgba(242,239,233,0.35)"
              strokeDasharray="3 3"
            />
            <circle cx={plot.dotX} cy={plot.dotY} r="7" fill="#f2efe9" stroke={gpu.tone} strokeWidth="2.5" />
            {(() => {
              const labelW = 216;
              const rawX = plot.dotX > 480 ? plot.dotX - labelW - 10 : plot.dotX + 10;
              const clampedX = Math.max(plot.padL + 6, Math.min(760 - plot.padR - labelW - 4, rawX));
              const rawY = plot.dotY < 96 ? plot.dotY + 14 : plot.dotY - 28;
              const clampedY = Math.max(plot.padT + 4, Math.min(280 - plot.padB - 54, rawY));
              return (
                <g>
                  <rect
                    x={clampedX}
                    y={clampedY}
                    width={labelW}
                    height="22"
                    rx="2"
                    fill="rgba(11,11,12,0.94)"
                    stroke={gpu.tone}
                    strokeWidth="0.9"
                  />
                  <text
                    x={clampedX + labelW / 2}
                    y={clampedY + 14.5}
                    textAnchor="middle"
                    fill="#f2efe9"
                    fontSize="10.5"
                    fontFamily="var(--mono)"
                    fontWeight="600"
                  >
                    {`B=${batch} · I=${res.arithmeticIntensity.toFixed(1)} · ${res.achievedTflops.toFixed(1)} T/s`}
                  </text>
                </g>
              );
            })()}

            {/* Axis Titles */}
            <text x={plot.padL + plot.W / 2} y={272} textAnchor="middle" fill="#a19f9a" fontSize="11">
              算术强度 I = 每读 1 字节顺手做几次浮点运算（FLOPs / Byte，对数坐标）
            </text>
            <text
              x={16}
              y={plot.padT + plot.H / 2}
              textAnchor="middle"
              fill="#a19f9a"
              fontSize="11"
              transform={`rotate(-90 16 ${plot.padT + plot.H / 2})`}
            >
              理论吞吐 (TFLOP/s)
            </text>
          </svg>
        </div>

        {/* Live KPIs */}
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">系统总吞吐</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${res.systemTps.toFixed(1)} tok/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每用户仍要等的时间</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${res.tStepMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">均摊单 Token 时间</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${res.amortizedMs.toFixed(2)} ms`}</div>
          </div>
        </div>

        {/* Two Reality-Check Callouts */}
        <div className="vlm-note-grid">
          <div className="vlm-note-card">
            <div className="vlm-note-card-title">现实提醒 1 · 吞吐涨了，单用户没变快！</div>
            <p style={{ margin: 0 }}>
              只要 <code>B &lt; B*</code>（当前拐点 <code>{res.turningBatch.toFixed(0)}</code>），每多加 1 个用户，整批权重依然只读 1 遍，<strong>系统总吞吐成倍涨</strong>（如 <code>B=1 → B=8</code>），但<strong>每个用户还是要等整批走完的 {res.tStepMs.toFixed(2)} ms</strong>！
            </p>
          </div>
          <div className="vlm-note-card" style={!cap.fits ? { borderColor: 'var(--hot-border)', background: 'rgba(212,115,94,0.08)' } : undefined}>
            <div className="vlm-note-card-title" style={{ color: cap.fits ? '#63d48c' : '#d4735e' }}>
              {cap.fits ? '现实提醒 2 · 当前单卡显存装得下' : '现实提醒 2 · 显存容量会先卡死 B！'}
            </div>
            <p style={{ margin: 0 }}>
              {cap.fits ? (
                <>按每条 8K 上下文算，单张 {gpu.short} 总占用 <code>{cap.totalGB.toFixed(1)} GB ≤ {gpu.capGB} GB</code>，还能稳稳跑。</>
              ) : (
                <>按每条 8K 上下文算，单张 {gpu.short} 需要 <code>{cap.totalGB.toFixed(1)} GB &gt; {gpu.capGB} GB</code>，根本<strong>凑不到 B={batch}</strong>！这就是为什么必须学多卡切分和 KV 压缩（第 2、6、8 章）。</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：算术强度 I → 拐点 B* → 含 KV 的完整单步公式"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="算术强度 I：每搬 1 字节，顺手算了几次？"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{FLOPs / Byte}`}
            tex={String.raw`\begin{aligned}
I(B) &= \frac{F(B)}{R_W} = \frac{2 \times B \times N}{b_W \times N} \\
&= \frac{2 B}{b_W}
\end{aligned}`}
            summary="用“总运算次数 F(B) 除以 总权重读取量 R_W”。神奇的是参数量 N 在分子分母里同时出现、直接约掉了——所以不管模型是 8B 还是 70B，只要每参数字节数 b_W 和并发 B 一样，它们的“计算/搬运比”几乎相同！"
            liveStrip={
              <span className="mono">
                {includeKv
                  ? `当前（含 8K KV）：B=${batch}, R_总=${res.totalReadGB.toFixed(2)} GB (权重 ${weightReadGB.toFixed(1)} + KV ${kvReadGB.toFixed(2)}) → I = ${res.flopsG.toFixed(0)} G ÷ ${res.totalReadGB.toFixed(2)} GB = ${res.arithmeticIntensity.toFixed(1)} FLOPs/Byte`
                  : `当前：B=${batch}, R_W=${weightReadGB.toFixed(2)} GB (等效 b_W=${effBw.toFixed(2)} B/参) → I = ${res.flopsG.toFixed(0)} G ÷ ${res.totalReadGB.toFixed(2)} GB = ${res.arithmeticIntensity.toFixed(1)} FLOPs/Byte`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号和 ÷ 含义：为什么 N 能约掉？" tag="符号含义" tone="#7ab3f8">
              <ul className="symbol-list">
                <li><strong>分子 <code>2 × B × N</code></strong>：B 个用户每人每个参数做 2 次运算（乘 + 加）。</li>
                <li><strong>分母 <code>b_W × N</code></strong>：权重只从显存搬 1 遍，所以<strong>不乘 B</strong>！</li>
                <li><strong>除法 <code>÷</code></strong>：算出“平均每搬运 1 字节数据，顺手完成多少次浮点运算”，这就是决定你撞带宽墙还是撞算力墙的钥匙。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="上一步拿到：工作自带的算术强度 2B / b_W" to="下一步对齐显卡自身的平衡比 Π / β">
            当“工作每搬 1 字节要算多少次”刚好等于“显卡每搬 1 字节的时间里能算多少次”，就找到了从“卡搬运”切换到“卡算力”的黄金拐点。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={3}
            title="批处理转折点 B*（Roofline 拐点）"
            tone="#d4735e"
            shapeTex={String.raw`I^* = \Pi / \beta`}
            tex={String.raw`\begin{aligned}
\frac{2 B_*}{b_W} &= \frac{\Pi}{\beta} \\
\Longrightarrow\; B_* &= \frac{b_W \times \Pi}{2 \times \beta}
\end{aligned}`}
            summary="左边 2B*/b_W 是“任务要求每搬 1 字节顺手算几次”，右边 Π/β 是“显卡硬件每搬 1 字节的时间里最多能算几次”。令两者相等解出 B*：B < B* 卡在带宽斜坡，B > B* 撞上算力平顶。"
            liveStrip={
              <span className="mono">
                {`${gpu.short}: (${prec.bytesPerParam} × ${gpu.piTflops}×10³) ÷ (2 × ${gpu.bwGBs}) ≈ ${res.turningBatch.toFixed(1)}`}
              </span>
            }
          >
            <FormulaDetailFold
              tag="符号 + 除法含义"
              title="Π ÷ β 到底是什么意思？为什么和 2B*/b_W 划等号就能算出 B*？"
              tone="#d4735e"
            >
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Π · 算力峰值（FLOPs / 秒）</div>
                  车间手速上限：这块显卡每秒钟最多能做多少次浮点运算。以 H100 为例，BF16 稠密峰值是 <code>989.4 × 10¹²</code> 次/秒（989.4 TFLOP/s）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>β · 显存带宽（Bytes / 秒）</div>
                  传送带速度上限：每秒钟最多能从 HBM 搬多少字节进芯片。H100 是 <code>3.35 × 10¹²</code> 字节/秒（3,350 GB/s）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>Π ÷ β · 硬件平衡比（FLOPs / Byte）</div>
                  两个“每秒”上下约掉！算出的就是<strong>“传送带每送进 1 字节的这段时间里，车间最多能顺手做多少次算术”</strong>。H100 是 <code>989.4 ÷ 3.35 ≈ 295.3</code> 次/字节。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>为什么划等号解出 B*？</div>
                  左边 <code>2B ÷ b_W</code> 是“工作要算几次/字节”，右边 <code>Π ÷ β</code> 是“硬件能算几次/字节”。两者相等时车间既不饿着也不爆表——两边同乘 <code>b_W</code> 再除以 <code>2</code>，就解出 <strong><code>B* = (b_W × Π) ÷ (2 × β)</code></strong>。
                </div>
              </div>
              <p>
                <strong>大白话代入 H100 + 8-bit（<code>b_W = 1 B</code>）：</strong>传送带运 1 个参数（1 字节）的时间里，H100 能做 <strong>295 次算术</strong>；而 1 个用户用这个参数只做 <strong>2 次算术</strong>（1 乘 + 1 加）。那要凑多少个用户才能刚好喂饱它？<code>295 ÷ 2 ≈ 148 个用户</code>！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="只读固定权重 R_W" to="加上每人一份的历史 KV 缓存">
            真实线上服务里，每多 1 个用户不只增加计算量，还要额外多读一份他自己的历史聊天记录（R_state,1）。
          </FormulaBridge>

          <FormulaStepCard
            step={3}
            total={3}
            title="修正后的完整单步下界（含 KV 读取）"
            tone="#4fd1c5"
            shapeTex={String.raw`R_{\mathrm{total}} = R_W + B \cdot R_{\mathrm{state},1}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{step}} \approx \max\!\Biggl(&\frac{B \times F_1}{\Pi}, \\
&\frac{R_W + B \times R_{\mathrm{state},1}}{\beta}\Biggr)
\end{aligned}`}
            summary="注意分母里谁乘了 B、谁没乘 B：权重 R_W 全员共享读 1 遍，所以不乘 B；但每人聊天内容不同，必须每人读一份，所以 R_state,1 要乘 B！"
          >
            <FormulaDetailFold title="反直觉追问：为什么每张卡都在追求更低的 b_W（量化）？" tag="直觉" tone="#eab354">
              <p>
                看转折点公式 <code>B* = (b_W × Π) ÷ (2 × β)</code>：把权重从 BF16（2B）压到 8-bit（1B）或 4-bit（0.5B），拐点 <code>B*</code> 直接砍半再砍半——只需要更少的用户并发，就能把显卡的算力吃满！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
