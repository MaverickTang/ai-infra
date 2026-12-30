import { useState } from 'react';
import {
  calcAfLocality,
  calcMoeBatchSpread,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

const M_SAMPLES = [1, 2, 4, 8, 16, 32, 64, 72, 128, 256, 512, 689, 1024];

export default function AfCpuGpuStep() {
  const [m, setM] = useState(1);
  const [cpuKernel, setCpuKernel] = useState('avx512');
  const [dramGBs, setDramGBs] = useState(220);

  const cur = calcAfLocality({ m, cpuKernel, dramGBs });
  const spread = calcMoeBatchSpread({ M: 64, E: 128, K: 8, dramGBs });

  // Log-scale curve SVG (m: 1 -> 1024, y: 0 -> max ms)
  const pts = M_SAMPLES.map((mv) => {
    const r = calcAfLocality({ m: mv, cpuKernel, dramGBs });
    return { m: mv, cpu: r.tCpuMs, gpu: r.tGpuMs };
  });
  const padL = 56;
  const padR = 24;
  const padT = 34;
  const padB = 38;
  const W = 740 - padL - padR;
  const H = 228 - padT - padB;
  const sx = (mv) => padL + (Math.log10(mv) / Math.log10(1024)) * W;

  // Compute y-cap log or linear cleanly (for AVX-512 at m=1024 cpu is huge, so cap Y to keep curve legible!)
  const yCap = cpuKernel === 'amx' ? 28 : 40;
  const syCapped = (ms) => padT + H - (Math.min(yCap, ms) / yCap) * H;
  const cpuPathCap = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${syCapped(p.cpu).toFixed(1)}`).join(' ');
  const gpuPathCap = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${syCapped(p.gpu).toFixed(1)}`).join(' ');

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          MoE 大模型专家权重太大（<code>Qwen3-235B</code> 占 470 GB）只能放进 CPU 主存；如果每个专家只分到 1 个 token，与其走 PCIe 搬 <code>288 MiB</code> 权重给 GPU，不如只送 <code>16 KiB</code> 激活让 CPU 就地算完（快 <strong>8.5×</strong>）。等 token 复用超过拐点（<code>AVX-512: m=72</code>、<code>AMX: m=689</code>），GPU 搬一次权重摊薄给所有行才反超。
        </p>
        <div className="step-lead-meta">
          <span><code>AF 分离</code>（Attention-FFN Disaggregation，注意力与前馈/专家层解耦）</span>
          <span><code>AVX-512</code>（512 位宽向量指令集）/ <code>AMX</code>（Advanced Matrix Extensions，CPU 矩阵乘加速单元）</span>
          <span><code>NUMA</code>（Non-Uniform Memory Access，跨插槽访问主存更慢）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>底层原理：搬重物 vs 搬轻信</strong>
          <p>每个专家的权重足足有 <code>36 MiB</code>（8 个合计 <code>288 MiB</code>），而 1 个 token 的激活向量只有 <code>16 KiB</code>，两者差了上万倍。当 <code>m=1</code> 时，为了算 1 次乘加把 288 MiB 搬过 PCIe（Peripheral Component Interconnect Express）高速总线完全不划算；直接把轻飘飘的激活交给 CPU，就在主存原地算完反而快 8.5 倍。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>只有当批内复用 <code>m</code> 足够大（超过跨设备拐点 <code>m*</code>），GPU 花一次搬运费 <code>W<sub>e</sub>/B<sub>L</sub></code> 就能同时服务几百个 token，强算力优势才盖过搬运成本。代价是 MoE 随机路由极其“散”（64 个 token 平均摸到 125.9 / 128 个专家），主存读取量比理想集中多 16×，必须把 CPU 计算和 GPU 注意力流水错峰。</p>
        </div>
      </div>

      {/* Interactive CPU vs GPU crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 单层 8 专家（各 36 MiB BF16）路径对决：CPU 就地算 vs 搬权重给 GPU</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${cpuKernel === 'avx512' ? 'active' : ''}`} onClick={() => setCpuKernel('avx512')}>
            AVX-512 (1.8 TFLOP/s)
          </button>
          <button type="button" className={`seg-btn ${cpuKernel === 'amx' ? 'active' : ''}`} onClick={() => setCpuKernel('amx')}>
            AMX 矩阵指令 (21.3 TFLOP/s)
          </button>
          <button type="button" className={`seg-btn ${dramGBs === 220 ? 'active' : ''}`} onClick={() => setDramGBs(220)}>
            同插槽内存 (220 GB/s)
          </button>
          <button type="button" className={`seg-btn ${dramGBs === 125 ? 'active' : ''}`} onClick={() => setDramGBs(125)}>
            跨插槽 NUMA (125 GB/s)
          </button>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 8 }}>
          {[1, 16, 72, 128, 689].map((mv) => (
            <button key={mv} type="button" className={`seg-btn ${m === mv ? 'active' : ''}`} onClick={() => setM(mv)}>
              {`m = ${mv}`}
            </button>
          ))}
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`每个专家收到的 token 数 m：${m}（当前最优：${cur.winner === 'cpu' ? 'CPU 就地算' : '搬给 GPU'} · 拐点 m* = ${cur.crossoverM ?? '>4096'}）`}</span>
          <input type="range" min="1" max="1024" step="1" value={m} onChange={(e) => setM(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 228" width="100%" role="img" aria-label="CPU就地算与搬权重给GPU的耗时对数横轴曲线">
            {/* Horizontal top legend row — zero overlap with curves */}
            <g fontSize="10" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 16} y="13" fill="#52d1a0">CPU 就地算 T_C(m)</text>
              <rect x={padL + 165} y="8" width="12" height="3" fill="#7ab3f8" />
              <text x={padL + 181} y="13" fill="#7ab3f8">搬权重给 GPU T_G(m)</text>
              <circle cx={padL + 345} cy="10" r="4" fill="#eab354" />
              <text x={padL + 354} y="13" fill="#eab354">{`拐点 m* = ${cur.crossoverM ?? '—'}`}</text>
            </g>

            {/* Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = padT + H * (1 - f);
              return (
                <g key={f}>
                  <line x1={padL} y1={y} x2={740 - padR} y2={y} stroke="rgba(255,255,255,0.08)" />
                  <text x={padL - 8} y={y + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">
                    {`${(yCap * f).toFixed(0)}ms`}
                  </text>
                </g>
              );
            })}
            {[1, 8, 64, 256, 1024].map((tick) => (
              <text key={tick} x={sx(tick)} y={228 - padB + 15} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">
                {tick}
              </text>
            ))}

            <line x1={padL} y1={padT} x2={padL} y2={228 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={228 - padB} x2={740 - padR} y2={228 - padB} stroke="rgba(255,255,255,0.28)" />

            <path d={cpuPathCap} fill="none" stroke="#52d1a0" strokeWidth="2.4" />
            <path d={gpuPathCap} fill="none" stroke="#7ab3f8" strokeWidth="2.4" strokeDasharray="6 3" />

            {/* Crossover marker */}
            {cur.crossoverM && cur.crossoverM <= 1024 && (
              <line
                x1={sx(cur.crossoverM)}
                y1={padT}
                x2={sx(cur.crossoverM)}
                y2={228 - padB}
                stroke="#eab354"
                strokeDasharray="4 3"
                strokeWidth="1.4"
              />
            )}

            {/* Current m vertical marker */}
            <circle cx={sx(m)} cy={syCapped(cur.tCpuMs)} r="5" fill="#52d1a0" stroke="#0b0b0c" strokeWidth="1.5" />
            <circle cx={sx(m)} cy={syCapped(cur.tGpuMs)} r="5" fill="#7ab3f8" stroke="#0b0b0c" strokeWidth="1.5" />

            <text x={padL + W / 2} y={220} textAnchor="middle" fill="#a19f9a" fontSize="10">
              每专家批内 token 数 m（对数刻度 · 纵轴上限截断以保清晰）
            </text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">CPU 就地算 T_C(m)</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${cur.tCpuMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">搬权重给 GPU T_G(m)</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${cur.tGpuMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">CPU 内部瓶颈</div>
            <div className="vlm-kpi-val" style={{ color: cur.cpuBound === 'compute' ? '#d4735e' : '#eab354', fontSize: '0.9rem' }}>
              {cur.cpuBound === 'compute' ? '算力受限' : '主存带宽受限'}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">CPU 内部等时点</div>
            <div className="vlm-kpi-val" style={{ color: '#f2efe9' }}>{`${cur.mIsoCpu.toFixed(1)} tok`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: 512 Dispatches Spread Gap */}
      <div className="panel-box">
        <div className="mono panel-kicker">{`路由散度 · 64 个 token 选 8 专家（共 512 次分派 · 算力恒为 ${spread.flopsG.toFixed(1)} GFLOPs，读取差 ${spread.readRatio}×！）`}</div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>完全分散 (128 专家)</strong>
              <span className="mono ch4-bar-sub">{`${spread.uniformGiB.toFixed(2)} GiB 主存权重读取`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${spread.uniformMs.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#eab354' }}>{`均匀随机 (E[U]=${spread.expectedU.toFixed(1)})`}</strong>
              <span className="mono ch4-bar-sub">{`${spread.randomGiB.toFixed(2)} GiB 主存权重读取`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(spread.randomMs / spread.uniformMs) * 100}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${spread.randomMs.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>极度集中 (8 专家)</strong>
              <span className="mono ch4-bar-sub">{`${spread.concentratedMiB.toFixed(0)} MiB 主存权重读取`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(spread.concentratedMs / spread.uniformMs) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${spread.concentratedMs.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：CPU/GPU 两条路径耗时与内部瓶颈交点">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="CPU 就地算 vs 搬权重给 GPU"
            tone="#52d1a0"
            shapeTex={String.raw`\text{ms / expert}`}
            tex={String.raw`\begin{aligned}
T_C(m) &= 2\alpha + \frac{2mhb}{B_L} + \max\left(\frac{2mP_e}{C_C},\ \frac{W_e}{B_D}\right) \\
T_G(m) &= \alpha + \frac{W_e}{B_L} + \max\left(\frac{2mP_e}{C_G},\ \frac{W_e}{B_H}\right)
\end{aligned}`}
            summary="CPU 路径省掉搬运整份权重 W_e，只往返传激活（2mhb）；GPU 路径固定先付 W_e/B_L 的搬运门票，但随后算力碾压 CPU。"
            liveStrip={
              <span>{`当前 m=${m}（8 专家合计）：CPU ${cur.tCpuMs.toFixed(2)} ms vs GPU ${cur.tGpuMs.toFixed(2)} ms`}</span>
            }
          >
            <FormulaDetailFold title="两个“容易混”的拐点与全部符号拆解">
              <ul className="formula-sym-list">
                <li><strong><code>2α</code> 与 <code>α</code></strong>：固定通信延迟。CPU 就地算要“激活过去 + 结果回来”往返 2 次，故为 <code>2α</code>；搬权重到 GPU 是单向送权重，故为 <code>α</code>。</li>
                <li><strong><code>2mhb / B<sub>L</sub></code> vs <code>W<sub>e</sub> / B<sub>L</sub></code></strong>：<code>m</code> 是每专家收到的 token 数，<code>h</code> 是隐藏维度，<code>b</code> 是每元素字节数，乘以 <code>2</code> 是进出双向激活字节量；后者是整份专家权重 <code>W<sub>e</sub></code> 除以 PCIe 链路带宽 <code>B<sub>L</sub></code> 的固定门票。</li>
                <li><strong><code>max(2mP<sub>e</sub>/C, W<sub>e</sub>/B)</code></strong>：计算时间（参数量 <code>P<sub>e</sub></code> × <code>2</code> 乘加 × <code>m</code> 行 ÷ 算力 <code>C</code>）和读权重时间（÷ 内存带宽 <code>B<sub>D</sub></code> 或显存带宽 <code>B<sub>H</sub></code>）取慢者。</li>
                <li><strong>两个拐点别混</strong>：内部等时点 <code>m = C<sub>C</sub>/B<sub>D</sub></code> 只看 CPU 何时从等内存变等算力；跨设备交点（<code>m*=72/689</code>）才是 CPU 与 GPU 谁更快的真正分界线。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge>
            既然分散访问会让读取暴涨 16×，那么把 256 个专家拆到更多卡上（大 EP）又会招来什么新麻烦？第 3 步揭晓。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="随机路由下的活跃专家数期望"
            tone="#eab354"
            shapeTex={String.raw`E[U] \le E`}
            tex={String.raw`\begin{aligned}
\mathbb{E}[U] &= E\left[1 - \left(1 - \frac{K}{E}\right)^M\right]
\end{aligned}`}
            summary="64 个 token 各随机选 8 个专家时，平均踩到 125.9 / 128 个专家（几乎全读一遍！），继续扩 batch 才开始出现复用。"
          >
            <FormulaDetailFold title="符号与运算直觉：为何 64 token 几乎把专家全摸了一遍？" tag="概率拆解" tone="#eab354" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>K / E</code></strong>：单个 token 随机挑中某个特定专家的概率（<code>8 / 128 = 6.25%</code>），所以 <strong><code>1 − K/E = 0.9375</code></strong> 是“没选中它”的概率。</li>
                <li><strong><code>(1 − K/E)<sup>M</sup></code></strong>：<code>M=64</code> 个 token 互相独立、<strong>连续全都没选中</strong>该专家的概率（<code>0.9375<sup>64</sup> ≈ 0.016</code>），用 <code>1 −</code> 它就得到“至少被摸到一次”的概率 <code>98.4%</code>。</li>
                <li><strong><code>E × [...]</code></strong>：把单专家命中概率乘以总专家数 <code>128</code>，得出期望活跃专家数 <code>125.9</code>——总算力一模一样，但主存权重读取量比集中态（8 专家）暴涨 <strong>16×</strong>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
