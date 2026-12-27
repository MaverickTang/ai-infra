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
  const maxY = Math.max(25, ...pts.map((p) => Math.max(p.cpu, p.gpu)));
  const sx = (mv) => padL + (Math.log10(mv) / Math.log10(1024)) * W;
  const sy = (ms) => padT + H - (ms / maxY) * H;

  const cpuPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${sy(Math.min(maxY, p.cpu)).toFixed(1)}`).join(' ');
  const gpuPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${sy(Math.min(maxY, p.gpu)).toFixed(1)}`).join(' ');

  // Compute y-cap log or linear cleanly (for AVX-512 at m=1024 cpu is huge, so cap Y to keep curve legible!)
  const yCap = cpuKernel === 'amx' ? 28 : 40;
  const syCapped = (ms) => padT + H - (Math.min(yCap, ms) / yCap) * H;
  const cpuPathCap = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${syCapped(p.cpu).toFixed(1)}`).join(' ');
  const gpuPathCap = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.m).toFixed(1)},${syCapped(p.gpu).toFixed(1)}`).join(' ');

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① 为什么引入 AF 分离 / CPU 就地算？</strong>
          MoE 大模型专家权重太大（<code>Qwen3-235B</code> 占 470 GB），只好放进主存。与其每次通过慢吞吞的 PCIe 搬 <code>288 MiB</code> 权重给 GPU，不如把仅 <code>16 KiB</code> 的输入发给 CPU 就地算完！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 什么时候 CPU 赢，什么时候 GPU 赢？</strong>
          每个专家只来 <strong>1 个 token</strong> 时，CPU 只需 <strong>1.46 ms</strong>（比 GPU 搬权重快 <strong>8.5×</strong>！）；但 token 变多后，GPU 搬一次权重能给所有行复用，过了拐点（<code>AVX-512: m=72</code>，<code>AMX: m=689</code>）GPU 就反超。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 同一批 64 token 为什么读取差 16 倍？</strong>
          分散到 128 个专家要读 <strong>4.5 GiB（22.0 ms）</strong>，集中到 8 个热点专家只读 <strong>288 MiB（1.37 ms）</strong>——算力一模一样（<code>19.3 GFLOPs</code>），内存带宽差整整一个数量级！
        </div>
      </div>

      {/* Interactive CPU vs GPU crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 单层 8 专家（各 36 MiB BF16）路径对决：CPU 就地算 vs 搬权重给 GPU</div>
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
        <div style={{ display: 'none' }}>{cpuPath}{gpuPath}</div>
      </div>

      {/* Lab B: 512 Dispatches Spread Gap */}
      <div className="panel-box">
        <div className="mono panel-kicker">{`实验 B · 64 个 token 选 8 专家（共 512 次分派 · 算力恒为 ${spread.flopsG.toFixed(1)} GFLOPs，读取差 ${spread.readRatio}×！）`}</div>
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
            <FormulaDetailFold label="两个“容易混”的拐点有何区别？">
              <ul>
                <li><strong>内部等时点</strong>（<code>m = C_C / B_D</code>）：只看 CPU 自己何时从等内存变成等算力（AVX-512 为 <code>8.2</code>，AMX 为 <code>96.8</code>）。</li>
                <li><strong>跨设备交点</strong>（<code>m* = 72</code> 或 <code>689</code>）：比较完整 CPU 路径与“先搬权重给 GPU”两条路径。过了内部等时点 CPU 虽然算力受限，但仍比搬权重快，直到累计计算差超过那笔搬运费！</li>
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
            tex={String.raw`\mathbb{E}[U] = E\left[1 - \left(1 - \frac{K}{E}\right)^M\right]`}
            summary="64 个 token 各随机选 8 个专家时，平均踩到 125.9 / 128 个专家（几乎全读一遍！），继续扩 batch 才开始出现复用。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
