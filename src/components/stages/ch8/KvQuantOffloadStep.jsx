import { useState } from 'react';
import {
  KV_QUANT_FORMATS,
  calcKvQuantNetSave,
  calcOffloadCost,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function KvQuantOffloadStep() {
  const [dequantMs, setDequantMs] = useState(0.2);
  const [linkGBs, setLinkGBs] = useState(64);
  const [doubleBuf, setDoubleBuf] = useState(true);

  const kvNet = calcKvQuantNetSave({ dequantMs, bwTBps: 1.16, savedMiB: 540 });
  const off = calcOffloadCost({ linkGBs, doubleBuf });

  // Pipeline timeline simulation for 4 consecutive FFN blocks (F0..F3)
  const copyMs = off.stepMs / 9;
  const compMs = 26.26 / 9;
  const blocks = [];
  for (let i = 0; i < 4; i += 1) {
    const prev = i > 0 ? blocks[i - 1] : null;
    const prev2 = i > 1 ? blocks[i - 2] : null;
    const buf = doubleBuf ? (i % 2 === 0 ? 'A' : 'B') : 'S';
    const dmaStart = doubleBuf
      ? (i === 0 ? 0 : Math.max(prev.dmaEnd, prev2 ? prev2.compEnd : 0))
      : (i === 0 ? 0 : prev.compEnd);
    const dmaEnd = dmaStart + copyMs;
    const compStart = i === 0 ? dmaEnd : Math.max(prev.compEnd, dmaEnd);
    const compEnd = compStart + compMs;
    const waitStart = i === 0 ? 0 : prev.compEnd;
    const waitMs = compStart - waitStart;
    blocks.push({ id: `F${i}`, buf, dmaStart, dmaEnd, compStart, compEnd, waitStart, waitMs });
  }
  const pipeTotalMs = blocks[3].compEnd;
  const midStallMs = Math.max(0, ...blocks.slice(1).map((b) => b.waitMs));
  const pipeMaxT = linkGBs === 64 ? 34 : 18;
  const pipeTicks = linkGBs === 64 ? [0, 5, 10, 15, 20, 25, 30, 34] : [0, 3, 6, 9, 12, 15, 18];
  const pPadL = 114;
  const pPadR = 26;
  const pPlotW = 740 - pPadL - pPadR;
  const px = (t) => pPadL + (t / pipeMaxT) * pPlotW;
  const pipeStatus = !doubleBuf
    ? { text: `单缓冲串行 · GPU 累计干等 ${(copyMs * 4).toFixed(1)} ms`, color: '#eab354' }
    : midStallMs > 0.05
      ? { text: `链路太慢，双缓冲仍暴露尾巴 (+${midStallMs.toFixed(2)} ms/块)!`, color: '#d4735e' }
      : { text: '搬运完全隐藏 · 零流水线气泡', color: '#52d1a0' };

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          去重后每条请求仍有私有 KV，只能再靠<strong>量化压缩</strong>或<strong>权重卸载</strong>省显存：但 <code>q8_0</code> 每 32 个值还得带 2 B 缩放因子（实占 <strong>8.5 bit/值</strong>），少读省下的 <code>0.488 ms</code> 一旦被反量化吃掉就会反变慢；而把 9 份 FFN 卸载到主机内存，走 PCIe Gen5（<code>64 GB/s</code>）光搬运 255 步就要 <strong>10.8 s</strong>（直接违约），只有 <code>NVLink-C2C</code>（<code>450 GB/s</code>）才扛得住。
        </p>
        <div className="step-lead-meta">
          <span>
            命名对照（为何这里叫 <strong>q8_0 / q4_0</strong> 而第 4 章叫 <code>INT8 / FP8 / W4A16</code>？）：<code>q8_0 / q4_0</code> 是 <strong>GGUF / llama.cpp</strong> 生态的分组量化命名——固定每 <strong>32 个元素</strong>共享 1 个 2 字节 FP16/BF16 scale（<code>32+2=34 B → 8.5 bit</code>，<code>16+2=18 B → 4.5 bit</code>）；而第 4 章的 <code>INT8 / FP8 / W4A16</code> 是按数值类型与激活/权重位宽记的通用缩写，两者本质都是“低比特主体 + 缩放因子”。
          </span>
        </div>
      </div>

      {/* Lab A: KV Quant byte layout & Net save */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 32 个数值的字节布局 & q8_0 净省时 ΔT = ΔD/β − T_c</div>
        <div className="ch4-bar-list">
          {KV_QUANT_FORMATS.map((f) => (
            <div key={f.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: f.color }}>{f.name}</strong>
                <span className="mono ch4-bar-sub">{`${f.dataBytes} B 数据 + ${f.scaleBytes} B scale = ${f.bytesPer32} B (${f.bitsAvg} bit)`}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(f.bytesPer32 / 64) * 100}%`, background: f.color }} /></div>
              <div className="ch4-bar-val mono">
                <span style={{ color: f.color }}>{`${f.kv8kMiB} MiB`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`q8_0 反量化额外开销 T_c：${dequantMs.toFixed(2)} ms（少读 540 MiB 省 ${kvNet.readSaveMs.toFixed(3)} ms）`}</span>
          <input type="range" min="0" max="1.0" step="0.05" value={dequantMs} onChange={(e) => setDequantMs(Number(e.target.value))} />
        </div>
        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: kvNet.faster ? '#63d48c' : '#d4735e' }}>
            {`净省时 ΔT = ${kvNet.netSaveMs >= 0 ? '+' : ''}${kvNet.netSaveMs.toFixed(3)} ms`}
          </strong>
          <span>
            {kvNet.faster ? '（确实变快了！）' : '（转换开销吃光带宽红利，反而变慢！）'}
            {' · 质量实测（32 次生成）：BF16 KV 28/32 → 原 FP8 26/32 → 只把 Q 恢复 BF16 又回到 28/32！'}
          </span>
        </div>
      </div>

      {/* Lab B: Weight Offload & Decompression Threshold */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 卸载 9 份 FFN（2,592 MiB = 2.72 GB）的链路与缓冲账本</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${linkGBs === 64 ? 'active' : ''}`} onClick={() => setLinkGBs(64)}>
            PCIe Gen5 x16 (64 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 450 ? 'active' : ''}`} onClick={() => setLinkGBs(450)}>
            GH200 NVLink-C2C (450 GB/s)
          </button>
          <button type="button" className={`seg-btn ${!doubleBuf ? 'active' : ''}`} onClick={() => setDoubleBuf(false)}>
            单缓冲 (扣 288 MiB)
          </button>
          <button type="button" className={`seg-btn ${doubleBuf ? 'active' : ''}`} onClick={() => setDoubleBuf(true)}>
            双缓冲 (扣 576 MiB)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10, marginBottom: 12 }}>
          <svg viewBox="0 0 740 168" width="100%" role="img" aria-label="权重卸载单缓冲与双缓冲流水线时序图">
            <defs>
              <pattern id="ch8-off-idle" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" fill="rgba(140,138,133,0.08)" />
                <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(140,138,133,0.28)" strokeWidth="2" />
              </pattern>
              <pattern id="ch8-off-stall" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" fill="rgba(212,115,94,0.14)" />
                <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(212,115,94,0.42)" strokeWidth="2" />
              </pattern>
            </defs>

            {/* Header */}
            <text x={12} y={17} fill="#c9c6bf" fontSize="9.5" fontFamily="var(--mono)">
              {`4 块 FFN 卸载时序（搬运 ${copyMs.toFixed(2)} ms/块 · 计算 ${compMs.toFixed(2)} ms/块）`}
            </text>
            <text x={722} y={17} textAnchor="end" fill={pipeStatus.color} fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              {pipeStatus.text}
            </text>

            {/* Track labels */}
            <text x={106} y={55} textAnchor="end" fill="#7ab3f8" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              DMA 搬运轨
            </text>
            <text x={106} y={68} textAnchor="end" fill="#8c8a85" fontSize="8.3" fontFamily="var(--mono)">
              Host → GPU
            </text>
            <text x={106} y={107} textAnchor="end" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              GPU 计算轨
            </text>
            <text x={106} y={120} textAnchor="end" fill="#8c8a85" fontSize="8.3" fontFamily="var(--mono)">
              当前 FFN 块
            </text>

            {/* Track backgrounds */}
            <rect x={pPadL} y={40} width={pPlotW} height={34} rx="3" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" />
            <rect x={pPadL} y={90} width={pPlotW} height={34} rx="3" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" />

            {/* Vertical grid + ticks */}
            {pipeTicks.map((t) => (
              <g key={t}>
                <line x1={px(t)} y1={36} x2={px(t)} y2={136} stroke="rgba(255,255,255,0.07)" />
                <line x1={px(t)} y1={136} x2={px(t)} y2={140} stroke="rgba(255,255,255,0.3)" />
                <text x={px(t)} y={151} textAnchor={t === pipeMaxT ? 'end' : 'middle'} fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                  {t === pipeMaxT ? `${t} ms` : `${t}`}
                </text>
              </g>
            ))}

            {/* DMA & Compute blocks */}
            {blocks.map((b, idx) => {
              const dX = px(b.dmaStart);
              const dW = Math.max(2, px(b.dmaEnd) - dX);
              const cX = px(b.compStart);
              const cW = Math.max(2, px(b.compEnd) - cX);
              const wX = px(b.waitStart);
              const wW = Math.max(0, px(b.compStart) - wX);
              const dmaFill = !doubleBuf ? 'rgba(234,179,84,0.82)' : b.buf === 'A' ? 'rgba(122,179,248,0.82)' : 'rgba(180,151,248,0.82)';
              const dmaStroke = !doubleBuf ? '#eab354' : b.buf === 'A' ? '#7ab3f8' : '#b497f8';
              const isMidStall = doubleBuf && idx > 0 && b.waitMs > 0.05;

              return (
                <g key={b.id}>
                  {/* DMA rect */}
                  <rect x={dX} y={43} width={dW} height={28} rx="3" fill={dmaFill} stroke={dmaStroke} strokeWidth="1">
                    <title>{`${b.id} DMA ${b.buf === 'S' ? '单缓冲' : `Buf ${b.buf}`}: ${b.dmaStart.toFixed(2)}–${b.dmaEnd.toFixed(2)} ms`}</title>
                  </rect>
                  {dW >= 46 ? (
                    <text x={dX + dW / 2} y={60.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                      {doubleBuf ? `${b.id} (${b.buf})` : `${b.id}`}
                    </text>
                  ) : (
                    <text x={dX + dW / 2} y={35} textAnchor="middle" fill={dmaStroke} fontSize="8.3" fontFamily="var(--mono)">
                      {b.id}
                    </text>
                  )}

                  {/* GPU wait / stall bubble */}
                  {wW >= 3 ? (
                    <g>
                      <rect
                        x={wX}
                        y={93}
                        width={wW}
                        height={28}
                        rx="2"
                        fill={isMidStall ? 'url(#ch8-off-stall)' : 'url(#ch8-off-idle)'}
                        stroke={isMidStall ? '#d4735e' : 'rgba(140,138,133,0.5)'}
                        strokeDasharray="3 2"
                      >
                        <title>{`GPU 干等 DMA: ${b.waitMs.toFixed(2)} ms`}</title>
                      </rect>
                      {wW >= 54 ? (
                        <text x={wX + wW / 2} y={110.5} textAnchor="middle" fill={isMidStall ? '#ff9e8a' : '#a19f9a'} fontSize="8.6" fontFamily="var(--mono)">
                          干等 DMA
                        </text>
                      ) : isMidStall && wW >= 24 ? (
                        <text x={wX + wW / 2} y={110.5} textAnchor="middle" fill="#ff9e8a" fontSize="8" fontFamily="var(--mono)">
                          等
                        </text>
                      ) : null}
                    </g>
                  ) : null}

                  {/* Compute rect */}
                  <rect x={cX} y={93} width={cW} height={28} rx="3" fill="rgba(82,209,160,0.8)" stroke={doubleBuf ? dmaStroke : '#52d1a0'} strokeWidth={doubleBuf ? '1.4' : '1'}>
                    <title>{`${b.id} GPU 计算: ${b.compStart.toFixed(2)}–${b.compEnd.toFixed(2)} ms`}</title>
                  </rect>
                  {cW >= 38 ? (
                    <text x={cX + cW / 2} y={110.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                      {doubleBuf ? `${b.id} (${b.buf})` : `${b.id}`}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {/* Axis baseline */}
            <line x1={pPadL} y1={136} x2={740 - pPadR} y2={136} stroke="rgba(255,255,255,0.28)" />

            {/* Total elapsed marker */}
            <line x1={px(pipeTotalMs)} y1={34} x2={px(pipeTotalMs)} y2={138} stroke={pipeStatus.color} strokeDasharray="3 3" strokeWidth="1.2" />
            <text
              x={px(pipeTotalMs)}
              y={163}
              textAnchor={pipeTotalMs > pipeMaxT * 0.7 ? 'end' : 'middle'}
              fill={pipeStatus.color}
              fontSize="9"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              {`4 块总耗时 ${pipeTotalMs.toFixed(2)} ms`}
            </text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">净释放显存</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${off.netFreedMiB.toLocaleString()} MiB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每步搬运下界 T_copy</div>
            <div className="vlm-kpi-val" style={{ color: off.stepMs > 26.26 ? '#d4735e' : '#63d48c' }}>
              {`${off.stepMs.toFixed(1)} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">255 步累计搬运</div>
            <div className="vlm-kpi-val" style={{ color: off.total255S > 7 ? '#d4735e' : '#63d48c' }}>
              {`${off.total255S.toFixed(2)} s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">1/4 压缩传输解压门槛</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`> ${off.minDecompGBs.toFixed(1)} GB/s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式" title="展开逐步数学式解析：压缩净省时与解压吞吐门槛">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="KV 压缩端到端净节省时间"
            tone="#eab354"
            shapeTex={String.raw`\Delta T > 0 \text{ 才划算}`}
            tex={String.raw`\Delta T = \frac{\Delta D}{\beta} - T_c`}
            summary="只有少读字节省下来的传输时间 ΔD/β，大于反量化/转换额外花掉的时间 T_c，KV 压缩才真的能提速。"
            liveStrip={
              <span className="mono">
                {`当前：ΔD/β = ${kvNet.readSaveMs.toFixed(3)} ms − T_c(${dequantMs.toFixed(2)} ms) = ${kvNet.netSaveMs >= 0 ? '+' : ''}${kvNet.netSaveMs.toFixed(3)} ms（${kvNet.faster ? '净提速' : '反变慢'}）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 盈亏平衡反量化耗时" tag="净收益判据" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>ΔD ÷ β（少读显存省下的时间）</div>
                  <code>q8_0</code> 相比 <code>BF16</code> 将单条 8K KV 从 <code>1,152</code> 压到 <code>612 MiB</code>，少读 <code>ΔD = 540 MiB</code>；除以实测有效带宽 <code>β = 1.16 TB/s</code> 得省时 <strong><code>0.488 ms</code></strong>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>T_c（反量化/转换额外耗时）与减号 −</div>
                  GPU 在算 Attention 前必须把压缩整数还原成浮点（<code>T_c</code>）。<code>ΔT &gt; 0</code> 表示真提速，一旦 <code>T_c &gt; 0.488 ms</code> 就赔本。
                </div>
              </div>
              <p>
                <strong>当前滑块代入（T_c = {dequantMs.toFixed(2)} ms）：</strong>
                <code>ΔT = 0.488 − {dequantMs.toFixed(2)} = {kvNet.netSaveMs >= 0 ? '+' : ''}{kvNet.netSaveMs.toFixed(3)} ms</code> → <strong>{kvNet.faster ? '带宽红利大于转换开销，确实更快' : '转换开销吞掉了带宽红利，反而变慢'}</strong>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="压缩后搬运更快" to="但接收端解压跟不上照样白搭">
            链路越快，留给解压器的时间越短！
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="压缩卸载最低解压吞吐"
            tone="#d4735e"
            shapeTex={String.raw`64\text{ GB/s} \to >85.3\text{ GB/s}`}
            tex={String.raw`\begin{aligned}
R_{\mathrm{dec}} &> \frac{B_{\mathrm{link}}}{1 - r}
\end{aligned}`}
            summary="压缩到 1/4（r=0.25）时，PCIe Gen5 64 GB/s 要求解压吞吐必须大于 85.3 GB/s（原始输出计）。"
            liveStrip={
              <span className="mono">
                {`当前链路 B_link = ${linkGBs} GB/s，r = 0.25 → 解压需 > ${off.minDecompGBs.toFixed(1)} GB/s（否则解压反成瓶颈）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：为何除以 (1 − r) 而不是乘 4？" tag="解压门槛" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>B_link（外部搬运链路带宽）</div>
                  PCIe Gen5 x16 为 <code>64 GB/s</code>，GH200 <code>NVLink-C2C</code> 为 <code>450 GB/s</code>，决定每秒最多能把多少“压缩包”送进芯片。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>r（压缩后保留比例）与 R_dec</div>
                  注意这里口径：本公式中 <code>r</code> 取 <strong><code>0.25</code></strong>（代码里按 <code>linkGBs / (1 − 0.25)</code> 算出相对<strong>增量原始流量</strong>的解压门槛），即 <code>64 ÷ 0.75 = 85.3 GB/s</code>；若换成更快的 <code>NVLink-C2C</code>（<code>450 GB/s</code>），解压门槛会飙到 <strong><code>600.0 GB/s</code></strong>，普通 CPU 解压根本跟不上。
                </div>
              </div>
              <p>
                <strong>当前链路代入（{linkGBs} GB/s）：</strong>
                <code>R_dec &gt; {linkGBs} ÷ (1 − 0.25) = {off.minDecompGBs.toFixed(1)} GB/s</code>；同时 255 步累计搬运 <code>2,592 MiB</code> 需 <strong>{off.total255S.toFixed(2)} s</strong>（{off.total255S > 7 ? '已超 7s 时限！' : '满足 7s 时限'}）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
