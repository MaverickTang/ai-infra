import { useState } from 'react';
import {
  KV_FORMATS,
  PD_WORKLOAD_PRESETS,
  calcPdCluster,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

export default function PdDisaggRatioStep() {
  const [presetId, setPresetId] = useState('base');
  const [a100P, setA100P] = useState(4);
  const [h20P, setH20P] = useState(0);
  const [kvFormat, setKvFormat] = useState('gqa');
  const [linkGBs, setLinkGBs] = useState(25);

  const preset = PD_WORKLOAD_PRESETS.find((p) => p.id === presetId) || PD_WORKLOAD_PRESETS[0];

  const applyPreset = (id) => {
    const p = PD_WORKLOAD_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setA100P(p.bestA100P);
    setH20P(p.bestH20P);
  };

  const pd = calcPdCluster({
    a100P,
    h20P,
    newPrefillTok: preset.newPrefillTok,
    decodeSteps: preset.decodeSteps,
    linkGBs,
    kvFormat,
  });

  const maxBar = Math.max(6.5, pd.muP, pd.muD, pd.coLocatedReqS);
  const swapped = calcPdCluster({
    a100P: 0,
    h20P: 4,
    newPrefillTok: preset.newPrefillTok,
    decodeSteps: preset.decodeSteps,
    linkGBs,
    kvFormat,
  });

  const barRows = [
    { label: '混布 4A100+4H20', sub: '同卡既读长文又吐字', val: pd.coLocatedReqS, color: '#8c8a85' },
    { label: '反配 4H20-P / 4A100-D', sub: '用短板做主力', val: swapped.muSystem, color: '#d4735e' },
    { label: '当前 Prefill 池 μ_P', sub: `${pd.a100P}×A100 + ${pd.h20P}×H20`, val: pd.muP, color: '#7ab3f8' },
    { label: '当前 Decode 池 μ_D', sub: `${pd.a100D}×A100 + ${pd.h20D}×H20`, val: pd.muD, color: '#52d1a0' },
    { label: '当前木桶短板 μ_PD', sub: `瓶颈在 ${pd.bottleneck === 'Link' ? '交接链路' : `${pd.bottleneck} 池`}`, val: pd.muSystem, color: '#63d48c' },
  ];

  // Visual 8-card slot board
  const pSlots = [
    ...Array.from({ length: pd.a100P }, (_, i) => ({ label: `A${i}`, type: 'A100', color: '#7ab3f8' })),
    ...Array.from({ length: pd.h20P }, (_, i) => ({ label: `H${i}`, type: 'H20', color: '#52d1a0' })),
  ];
  const dSlots = [
    ...Array.from({ length: pd.a100D }, (_, i) => ({ label: `A${pd.a100P + i}`, type: 'A100', color: '#7ab3f8' })),
    ...Array.from({ length: pd.h20D }, (_, i) => ({ label: `H${pd.h20P + i}`, type: 'H20', color: '#52d1a0' })),
  ];

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          读长文（Prefill）吃算力，逐字吐（Decode）吃显存带宽；混跑在 <strong>4×A100 + 4×H20</strong> 上时，两类卡都在用短板拖后腿，吞吐卡死在 <strong>3.02 req/s</strong>。拆成 P 池（A100）和 D 池（H20）再经链路交接 KV 快照后，同一批卡能拉到 <strong>4.55 req/s（1.51×）</strong>——切换下方配比与链路亲自看三段木桶怎么挪瓶颈。
        </p>
        <div className="step-lead-meta">
          <span><code>PD 分离</code>（Prefill-Decode Disaggregation，预填充与解码池解耦）</span>
          <span><code>GQA / MLA</code>（Grouped-Query / Multi-Head Latent Attention，分组查询 / 多头潜在注意力）</span>
          <span><code>μ</code> = 单池每秒处理请求上限（req/s）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为什么混跑会让两类卡都干等？</strong>
          <p>读长文（Prefill）一次处理上千个 token，算力单元满载但带宽绰绰有余；逐字吐（Decode）每步只算 1 个 token，却要把整份权重与历史 KV（Key-Value 键值缓存）全读一遍，带宽跑满而算力闲置。强行混跑在同一批卡上，就像让卡车和跑车轮流拉货、轮流飙车，谁都被短板卡住。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>把高算力的 A100 划成 P 池专吃长文，把高带宽的 H20 划成 D 池专吐新词，吞吐立刻从 <code>3.02</code> 跳到 <code>4.55 req/s</code>。新代价是 P 池算完必须把 KV 快照跨网交接给 D 池——若网线太慢或用未压缩的 GQA，交接链路会变成新的最矮木板；而同构卡强拆 PD 换的是延迟隔离，并非白捡吞吐。</p>
        </div>
      </div>

      {/* Interactive 8-card allocator */}
      <div className="panel-box">
        <div className="mono panel-kicker">原理图解 · 8 卡异构池切分（4×A100 80G + 4×H20 96G · Qwen3-8B）</div>
        <div className="sub-toolbar">
          {PD_WORKLOAD_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${presetId === p.id ? 'active' : ''}`}
              onClick={() => applyPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 8 }}>
          <button type="button" className={`seg-btn ${kvFormat === 'gqa' ? 'active' : ''}`} onClick={() => setKvFormat('gqa')}>
            {KV_FORMATS.gqa.short}
          </button>
          <button type="button" className={`seg-btn ${kvFormat === 'mla' ? 'active' : ''}`} onClick={() => setKvFormat('mla')}>
            {KV_FORMATS.mla.short}
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 25 ? 'active' : ''}`} onClick={() => setLinkGBs(25)}>
            200 GbE (25 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 50 ? 'active' : ''}`} onClick={() => setLinkGBs(50)}>
            400 GbE (50 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 1.25 ? 'active' : ''}`} onClick={() => setLinkGBs(1.25)}>
            10 GbE (1.25 GB/s)
          </button>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 10, marginBottom: 4 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>拓扑配比预设：</span>
          {[
            { id: 'direct', label: '直连 PD (4A P + 4H D)', a: 4, h: 0 },
            { id: 'swap', label: '反配踩坑 (4H P + 4A D)', a: 0, h: 4 },
            { id: 'allp', label: '偏 P 重配 (4A+3H P)', a: 4, h: 3 },
            { id: 'bal', label: '双池均衡 (2A P + 2H P)', a: 2, h: 2 },
          ].map((p) => {
            const on = a100P === p.a && h20P === p.h;
            return (
              <button key={p.id} type="button" className={`seg-btn ${on ? 'active' : ''}`} onClick={() => { setA100P(p.a); setH20P(p.h); }}>
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Visual slot board */}
        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 120" width="100%" role="img" aria-label="8张异构GPU分为Prefill池和Decode池的拓扑示意">
            <rect x="8" y="10" width="318" height="98" fill="rgba(122,179,248,0.06)" stroke="rgba(122,179,248,0.35)" />
            <text x="20" y="28" fill="#7ab3f8" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
              {`Prefill 池 (读长文) · μ_P = ${pd.muP.toFixed(2)} req/s`}
            </text>
            {pSlots.length === 0 ? (
              <text x="167" y="68" textAnchor="middle" fill="#8c8a85" fontSize="10.5">空池（无法处理 Prefill）</text>
            ) : (
              pSlots.map((c, idx) => {
                const col = idx % 4;
                const row = Math.floor(idx / 4);
                const x = 20 + col * 74;
                const y = 38 + row * 32;
                return (
                  <g key={`p-${c.label}`}>
                    <rect x={x} y={y} width="66" height="24" fill="rgba(255,255,255,0.05)" stroke={c.color} strokeWidth="1.2" />
                    <text x={x + 33} y={y + 15} textAnchor="middle" fill={c.color} fontSize="10" fontFamily="var(--mono)" fontWeight="600">
                      {`${c.label} ${c.type}`}
                    </text>
                  </g>
                );
              })
            )}

            {/* Handoff bridge */}
            <line x1="328" y1="59" x2="410" y2="59" stroke={pd.bottleneck === 'Link' ? '#d4735e' : '#eab354'} strokeWidth="2.5" strokeDasharray="5 3" />
            <polygon points="410,54 418,59 410,64" fill={pd.bottleneck === 'Link' ? '#d4735e' : '#eab354'} />
            <text x="370" y="45" textAnchor="middle" fill={pd.bottleneck === 'Link' ? '#d4735e' : '#eab354'} fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              {`KV ${pd.kvMiB >= 1024 ? `${pd.kvGiB.toFixed(3)}G` : `${pd.kvMiB}M`}`}
            </text>
            <text x="370" y="75" textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              {`${pd.tHandoffMs.toFixed(1)} ms`}
            </text>
            <text x="370" y="90" textAnchor="middle" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">
              {`上限 ${pd.muLink.toFixed(1)}/s`}
            </text>

            <rect x="418" y="10" width="314" height="98" fill="rgba(82,209,160,0.06)" stroke="rgba(82,209,160,0.35)" />
            <text x="430" y="28" fill="#52d1a0" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
              {`Decode 池 (逐字吐) · μ_D = ${pd.muD.toFixed(2)} req/s`}
            </text>
            {dSlots.length === 0 ? (
              <text x="575" y="68" textAnchor="middle" fill="#8c8a85" fontSize="10.5">空池（无法处理 Decode）</text>
            ) : (
              dSlots.map((c, idx) => {
                const col = idx % 4;
                const row = Math.floor(idx / 4);
                const x = 430 + col * 73;
                const y = 38 + row * 32;
                return (
                  <g key={`d-${c.label}`}>
                    <rect x={x} y={y} width="65" height="24" fill="rgba(255,255,255,0.05)" stroke={c.color} strokeWidth="1.2" />
                    <text x={x + 32.5} y={y + 15} textAnchor="middle" fill={c.color} fontSize="10" fontFamily="var(--mono)" fontWeight="600">
                      {`${c.label} ${c.type}`}
                    </text>
                  </g>
                );
              })
            )}
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">系统木桶吞吐 μ_PD</div>
            <div className="vlm-kpi-val" style={{ color: pd.muSystem >= 3.5 ? '#63d48c' : '#d4735e' }}>
              {`${pd.muSystem.toFixed(2)} req/s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对混布 3.02 提升</div>
            <div className="vlm-kpi-val" style={{ color: pd.speedupVsColoc >= 1 ? '#52d1a0' : '#d4735e' }}>
              {`${pd.speedupVsColoc.toFixed(2)}×`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单请求交接时间</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${pd.tHandoffMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前预设最优</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8', fontSize: '0.88rem' }}>{preset.note}</div>
          </div>
        </div>
      </div>

      {/* Throughput Comparison Bars */}
      <div className="panel-box">
        <div className="mono panel-kicker">木桶对比 · 混布 / 反配 / 当前三段能力上限（到达率目标线 λ = 3.5 req/s）</div>
        <div className="ch4-bar-list">
          {barRows.map((row) => (
            <div key={row.label} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: row.color }}>{row.label}</strong>
                <span className="mono ch4-bar-sub">{row.sub}</span>
              </div>
              <div className="ch4-bar-track" style={{ position: 'relative' }}>
                <div
                  className="ch4-bar-fill"
                  style={{ width: `${Math.min(100, (row.val / maxBar) * 100)}%`, background: row.color }}
                />
                <div
                  title="λ = 3.5 req/s"
                  style={{
                    position: 'absolute',
                    left: `${Math.min(99, (3.5 / maxBar) * 100)}%`,
                    top: -2,
                    bottom: -2,
                    width: 2,
                    background: '#f2efe9',
                    opacity: 0.65,
                  }}
                />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: row.color }}>{`${row.val.toFixed(2)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>req/s</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          {`提示：同构 8×A100 混布 = ${pd.homo8A100ReqS.toFixed(2)} req/s，强拆 3P+5D 反而跌至 ${pd.homo3P5DReqS.toFixed(2)} req/s——同构卡做 PD 换的是延迟隔离，异构卡做 PD 才是真正白捡吞吐！`}
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：PD 木桶吞吐上限与 KV 交接时间">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="异构 PD 池三段木桶能力"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{req/s}`}
            tex={String.raw`\begin{aligned}
\mu_{\mathrm{PD}} &= \min\left(\mu_P,\ \mu_D,\ \frac{B_{\mathrm{net}}}{V_{\mathrm{KV}}}\right) \\
\mu_P &= \frac{n_{A,P}}{t_{P,A}} + \frac{n_{H,P}}{t_{P,H}}, \quad
\mu_D = \frac{n_{A,D}}{t_{D,A}} + \frac{n_{H,D}}{t_{D,H}}
\end{aligned}`}
            summary="整体每秒最多接多少请求，取决于三件事里最慢的那个：P 池算多快、D 池吐多快、跨卡网线每秒能运走几份 KV 快照。"
            liveStrip={
              <span>{`当前代入：min(μ_P=${pd.muP.toFixed(2)}, μ_D=${pd.muD.toFixed(2)}, B/V=${pd.muLink.toFixed(2)}) = ${pd.muSystem.toFixed(2)} req/s`}</span>
            }
          >
            <FormulaDetailFold title="符号与运算意义逐项拆解">
              <ul className="formula-sym-list">
                <li><strong><code>n<sub>A,P</sub>, n<sub>H,P</sub></code> / <code>t<sub>P,A</sub>, t<sub>P,H</sub></code></strong>：分别是 Prefill 池里 A100、H20 的卡数，以及单卡跑完 1 次 8K Prefill 的秒数（基准 A100 约 <code>0.856 s</code>）。<strong>相除</strong>得单类卡每秒完成几单，<strong>相加</strong>得整个 P 池并行总能力 <code>μ<sub>P</sub></code>。</li>
                <li><strong><code>μ<sub>D</sub></code></strong>：Decode 池同理，把 A100/H20 的吐字吞吐相加（H20 显存带宽高，单卡吐字更快）。</li>
                <li><strong><code>B<sub>net</sub> / V<sub>KV</sub></code></strong>：跨池链路有效字节率除以单请求 KV 快照体积（GQA 为 <code>1.208 GB</code>），得出网线每秒最多交接几单。</li>
                <li><strong><code>min(·)</code></strong>：请求必须依次走完 P 池 → 网络交接 → D 池三段，任一段堵住都会卡死整条流水线，所以整体吞吐取三者最小值。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge>
            P 池把长文算完后必须交接 KV 状态——下一步算清换成紧凑 MLA 后，交接时间与带宽门槛怎么减半。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="一次 KV 快照交接时间"
            tone="#eab354"
            shapeTex={String.raw`\text{ms}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{handoff}} &= \alpha + \frac{V_{\mathrm{KV}}}{B_{\mathrm{net}}}
\end{aligned}`}
            summary="固定启动开销 α（约 5 μs）加上“总字节数 ÷ 有效网速”。GQA 1.125 GiB 走 25 GB/s 要 48.32 ms，MLA 549 MiB 只要 23.03 ms。"
            liveStrip={
              <span>{`当前代入：0.005 ms + ${pd.kvGiB.toFixed(3)} GiB ÷ ${linkGBs} GB/s = ${pd.tHandoffMs.toFixed(2)} ms`}</span>
            }
          >
            <FormulaDetailFold title="为什么换成 MLA 后链路门槛直接减半？" tag="交接拆解" tone="#eab354" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>α</code>（固定启动开销）</strong>：RDMA（远程直接内存访问）发包、建连与同步的固定延迟（约 <code>5 μs</code>），传上百 MiB 时几乎可忽略，但在小包或低速链路下占比上升。</li>
                <li><strong><code>V<sub>KV</sub> / B<sub>net</sub></code>（传输时间）</strong>：字节量 ÷ 带宽。GQA 每份 8K KV 快照约 <code>1.125 GiB</code>（走 200 GbE 需 <code>48.32 ms</code>）；MLA 将其压成低秩潜变量仅 <code>549 MiB</code>（<code>23.03 ms</code>），<strong>相加</strong>后交接耗时与所需带宽门槛双双减半。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
