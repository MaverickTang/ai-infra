import { useState } from 'react';
import { STATE_ARCHITECTURES, calcStateMiB } from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

const CTX_STOPS = [1024, 4096, 8192, 32768, 131072, 1048576];
const CTX_LABELS = {
  1024: '1K',
  4096: '4K',
  8192: '8K',
  32768: '32K',
  131072: '128K',
  1048576: '1M',
};

function fmtSizeMiB(mib) {
  if (mib >= 1024) return `${(mib / 1024).toFixed(2)} GiB`;
  return `${mib.toFixed(1)} MiB`;
}

export default function StateCompressionStep() {
  const [ctxIdx, setCtxIdx] = useState(2); // Default 8K
  const [absorbMode, setAbsorbMode] = useState('absorb'); // 'expand' | 'absorb'
  const H = CTX_STOPS[ctxIdx];

  const rows = STATE_ARCHITECTURES.map((a) => ({ ...a, mib: calcStateMiB(a, H) }));
  const maxMiB = Math.max(...rows.map((r) => r.mib), 1);

  // Multi-curve log-scale chart geometry (viewBox 740×216)
  const plotL = 68;
  const plotR = 596;
  const plotW = plotR - plotL;
  const plotT = 28;
  const plotB = 184;
  const plotH = plotB - plotT;

  const yMinMiB = 6; // slight bottom cushion below 10 MiB tick so 8.1 MiB stays visible
  const yMaxMiB = 144 * 1024; // 144 GiB top tick
  const logMin = Math.log10(yMinMiB);
  const logMax = Math.log10(yMaxMiB);
  const yOfMiB = (mib) => {
    const clamped = Math.max(mib, 0.1);
    const ratio = (Math.log10(clamped) - logMin) / (logMax - logMin);
    return plotB - ratio * plotH;
  };
  const xOfIdx = (idx) => plotL + (idx / (CTX_STOPS.length - 1)) * plotW;
  const xOfH = (hVal) => {
    for (let i = 0; i < CTX_STOPS.length - 1; i += 1) {
      const a = CTX_STOPS[i];
      const b = CTX_STOPS[i + 1];
      if (hVal >= a && hVal <= b) {
        const t = (Math.log2(hVal) - Math.log2(a)) / (Math.log2(b) - Math.log2(a));
        return xOfIdx(i + t);
      }
    }
    return hVal < CTX_STOPS[0] ? plotL : plotR;
  };

  const yTicks = [
    { val: 10, label: '10 MiB' },
    { val: 100, label: '100 MiB' },
    { val: 1024, label: '1 GiB' },
    { val: 10240, label: '10 GiB' },
    { val: 144 * 1024, label: '144 GiB' },
  ];

  // Crossover points where fixed state == linear KV term
  const xCrossQwen = xOfH(3168);
  const yCrossQwen = yOfMiB(calcStateMiB(STATE_ARCHITECTURES[3], 3168));
  const xCrossKimi = xOfH(16438);
  const yCrossKimi = yOfMiB(calcStateMiB(STATE_ARCHITECTURES[2], 16438));
  const cursorX = xOfIdx(ctxIdx);

  // Short legend names for right column
  const shortArchName = {
    mha: 'MHA 全存',
    gqa: 'GQA 4:1',
    kimiK3: 'Kimi K3',
    qwen36: 'Qwen3.6',
    v41Flash: 'V4.1 Flash',
  };

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          标准 KV Cache 随对话长度 <code>H</code> 线性狂涨，到 1M 上下文时单条请求就吃掉 <strong>144 GiB</strong>。工程师摸出三条瘦身路线：少存几组头（GQA）、只存瘦压缩向量靠乘法结合律吸收还原（MLA），以及把多数层换成定长记忆矩阵或跨层共用 KV（KDA / CED）。
        </p>
        <div className="step-lead-meta">
          <span><code>GQA（分组查询注意力）</code>= 多个 Q 头共用 1 组 K/V</span>
          <span><code>MLA（多头潜在注意力）</code>= 只存压缩向量 c，查时吸收矩阵</span>
          <span><code>KDA（带门控线性递推）</code>= 用固定大小矩阵记历史，不随长度变大</span>
          <span><code>CED（跨层 KV 共享）</code>= 深层直接借用少数全局层的 KV</span>
        </div>
      </div>

      {/* Main Interactive Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">交互对比 · 同一篇对话长度 H 下，5 代架构的单请求状态显存占用</div>
        <div className="sub-toolbar">
          {CTX_STOPS.map((val, idx) => (
            <button
              key={val}
              type="button"
              className={`seg-btn ${ctxIdx === idx ? 'active' : ''}`}
              onClick={() => setCtxIdx(idx)}
            >
              {CTX_LABELS[val]}
            </button>
          ))}
        </div>

        {/* 1K -> 1M Log-scale multi-curve crossover chart */}
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 740 216" width="100%" role="img" aria-label="1K 到 1M 五代架构单请求状态体积对数曲线与交叉点示意图">
            <defs>
              <clipPath id="ch2-state-clip">
                <rect x={plotL} y={plotT} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* Plot frame */}
            <rect x={plotL} y={plotT} width={plotW} height={plotH} rx="3" fill="#0f1217" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />

            {/* Horizontal log grid lines & Y tick labels */}
            {yTicks.map((t) => {
              const yy = yOfMiB(t.val);
              return (
                <g key={t.label}>
                  <line x1={plotL} y1={yy} x2={plotR} y2={yy} stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3,4" />
                  <text x={plotL - 8} y={yy + 3.5} textAnchor="end" fill="#8c8a85" fontSize="10" fontFamily="var(--mono)">
                    {t.label}
                  </text>
                </g>
              );
            })}

            {/* Vertical context ticks & X labels */}
            {CTX_STOPS.map((val, idx) => {
              const xx = xOfIdx(idx);
              const isAct = idx === ctxIdx;
              return (
                <g key={val}>
                  <line x1={xx} y1={plotT} x2={xx} y2={plotB} stroke={isAct ? 'rgba(242,239,233,0.22)' : 'rgba(255,255,255,0.05)'} strokeWidth="1" />
                  <text
                    x={xx}
                    y={plotB + 17}
                    textAnchor="middle"
                    fill={isAct ? '#f2efe9' : '#8c8a85'}
                    fontSize="10.5"
                    fontFamily="var(--mono)"
                    fontWeight={isAct ? '700' : '400'}
                  >
                    {CTX_LABELS[val]}
                  </text>
                </g>
              );
            })}

            {/* Crossover guide lines: H* ≈ 3.2K (Qwen3.6) & H* ≈ 16.4K (Kimi K3) */}
            <line x1={xCrossQwen} y1={plotT} x2={xCrossQwen} y2={plotB} stroke="rgba(82,209,160,0.45)" strokeWidth="1" strokeDasharray="4,3" />
            <rect x={xCrossQwen - 36} y={7} width="72" height="16" rx="3" fill="rgba(82,209,160,0.14)" stroke="rgba(82,209,160,0.45)" strokeWidth="0.8" />
            <text x={xCrossQwen} y={18.5} textAnchor="middle" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              H*≈3.2K
            </text>

            <line x1={xCrossKimi} y1={plotT} x2={xCrossKimi} y2={plotB} stroke="rgba(180,151,248,0.45)" strokeWidth="1" strokeDasharray="4,3" />
            <rect x={xCrossKimi - 39} y={7} width="78" height="16" rx="3" fill="rgba(180,151,248,0.14)" stroke="rgba(180,151,248,0.45)" strokeWidth="0.8" />
            <text x={xCrossKimi} y={18.5} textAnchor="middle" fill="#b497f8" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              H*≈16.4K
            </text>

            {/* Five real architecture polylines */}
            <g clipPath="url(#ch2-state-clip)">
              {STATE_ARCHITECTURES.map((arch) => {
                const pts = CTX_STOPS.map((val, idx) => `${xOfIdx(idx).toFixed(1)},${yOfMiB(calcStateMiB(arch, val)).toFixed(1)}`).join(' ');
                return (
                  <polyline
                    key={arch.id}
                    points={pts}
                    fill="none"
                    stroke={arch.color}
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    opacity="0.92"
                  />
                );
              })}

              {/* Crossover dots on curves */}
              <circle cx={xCrossQwen} cy={yCrossQwen} r="3.6" fill="#0f1217" stroke="#52d1a0" strokeWidth="1.8" />
              <circle cx={xCrossKimi} cy={yCrossKimi} r="3.6" fill="#0f1217" stroke="#b497f8" strokeWidth="1.8" />

              {/* Active dots on vertical cursor */}
              {STATE_ARCHITECTURES.map((arch) => {
                const yy = yOfMiB(calcStateMiB(arch, H));
                return (
                  <circle
                    key={`dot-${arch.id}`}
                    cx={cursorX}
                    cy={yy}
                    r="4"
                    fill={arch.color}
                    stroke="#0f1217"
                    strokeWidth="1.4"
                  />
                );
              })}
            </g>

            {/* Active cursor line */}
            <line x1={cursorX} y1={plotT} x2={cursorX} y2={plotB} stroke="rgba(242,239,233,0.45)" strokeWidth="1.2" />

            {/* Note for MHA clipping above 144 GiB near 1M (placed cleanly above plot top edge) */}
            <text x={plotR} y={18} textAnchor="end" fill="#d4735e" fontSize="9.4" fontFamily="var(--mono)">
              ↑ MHA 1M = 576 GiB
            </text>

            {/* Right-side compact legend synced with selected H */}
            <text x="612" y="20" fill="#a19f9a" fontSize="9.8" fontFamily="var(--mono)">
              {`H = ${CTX_LABELS[H]} 实时`}
            </text>
            {STATE_ARCHITECTURES.map((arch, i) => {
              const ly = 40 + i * 31;
              return (
                <g key={`leg-${arch.id}`}>
                  <rect x="612" y={ly - 7} width="8" height="8" rx="2" fill={arch.color} />
                  <text x="625" y={ly + 0.5} fill="#e6e3dd" fontSize="10.2" fontWeight="500">
                    {shortArchName[arch.id] || arch.id}
                  </text>
                  <text x="625" y={ly + 13} fill={arch.color} fontSize="9.8" fontFamily="var(--mono)">
                    {fmtSizeMiB(calcStateMiB(arch, H))}
                  </text>
                </g>
              );
            })}

            <text x={plotL + plotW / 2} y="213" textAnchor="middle" fill="#6f7278" fontSize="9.5">
              对数纵轴 · 混合架构在跨过各自 H*（固定项 = 线性项）后斜率优势全面拉开
            </text>
          </svg>
        </div>

        <div className="kv-stair-rows">
          {rows.map((r) => {
            const pct = Math.max((r.mib / maxMiB) * 100, 1.5);
            return (
              <div key={r.id} className="state-bar-card">
                <div className="state-bar-top">
                  <div>
                    <strong style={{ color: r.color }}>{r.label}</strong>
                    <span className="state-bar-model">{` · ${r.model}`}</span>
                  </div>
                  <span className="mono" style={{ color: r.color, fontWeight: 600 }}>{fmtSizeMiB(r.mib)}</span>
                </div>
                <div className="vram-track" style={{ height: 14, marginTop: 4 }}>
                  <div className="vram-seg" style={{ width: `${pct}%`, background: r.color }} />
                </div>
                <div className="state-bar-note">{r.note}</div>
              </div>
            );
          })}
        </div>

        {/* Crossover insight callout */}
        <div className="lens-explain" style={{ marginTop: 12 }}>
          <strong style={{ color: '#52d1a0' }}>反直觉发现 · 混合线性注意力的交叉点 H*：</strong>
          <span>
            看 <code>1K</code> 时，Kimi K3（<code>{fmtSizeMiB(calcStateMiB(STATE_ARCHITECTURES[2], 1024))}</code>）反而比 Qwen3-8B（<code>144.0 MiB</code>）更占空间！因为它的 69 层 KDA 必须提前预留固定矩阵（<code>414 MiB</code>，另加约 <code>19 MiB</code> 缓冲）。
            直到对话长度跨过交叉点 <strong><code>H*</code>（Qwen3.6 约为 3,168 tok，Kimi K3 约为 16.4K tok）</strong>，定长矩阵的优势才彻底碾压传统 KV 列表。
          </span>
        </div>
      </div>

      {/* MLA Matrix Absorption Mini-Demo */}
      <div className="panel-box">
        <div className="mono panel-kicker">巧妙一招 · MLA 为什么要“吸收矩阵”（Kimi K3 24 层 MLA 省 53 倍）？</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${absorbMode === 'expand' ? 'active' : ''}`} onClick={() => setAbsorbMode('expand')}>
            笨办法：先还原成展开 K/V（8K 占 11.25 GiB）
          </button>
          <button type="button" className={`seg-btn ${absorbMode === 'absorb' ? 'active' : ''}`} onClick={() => setAbsorbMode('absorb')}>
            聪明办法：把 U_K 吸收进 q（8K 仅 216 MiB！）
          </button>
        </div>

        {/* MLA Matrix Bracket Absorption Diagram */}
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 740 128" width="100%" role="img" aria-label="MLA 矩阵括号吸收示意图：展开 vs 吸收">
            {/* Row 1: Expand (naive) */}
            <g opacity={absorbMode === 'expand' ? 1 : 0.48}>
              <rect
                x="10"
                y="10"
                width="720"
                height="48"
                rx="6"
                fill={absorbMode === 'expand' ? 'rgba(212,115,94,0.10)' : '#101318'}
                stroke={absorbMode === 'expand' ? 'rgba(212,115,94,0.72)' : 'rgba(255,255,255,0.10)'}
                strokeWidth={absorbMode === 'expand' ? 1.6 : 1}
              />
              <rect x="20" y="23" width="54" height="22" rx="4" fill="rgba(212,115,94,0.20)" />
              <text x="47" y="38" textAnchor="middle" fill="#d4735e" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
                展开法
              </text>

              <rect x="88" y="21" width="66" height="26" rx="4" fill="#171b22" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <text x="121" y="38" textAnchor="middle" fill="#f2efe9" fontSize="11" fontFamily="var(--mono)">q [1,d]</text>

              <text x="166" y="38" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">×</text>
              <text x="180" y="39" textAnchor="middle" fill="#d4735e" fontSize="16" fontFamily="var(--mono)" fontWeight="700">(</text>

              <rect x="190" y="21" width="70" height="26" rx="4" fill="#1b1822" stroke="rgba(180,151,248,0.45)" strokeWidth="1" />
              <text x="225" y="38" textAnchor="middle" fill="#b497f8" fontSize="11" fontFamily="var(--mono)">c [H,r]</text>

              <text x="271" y="38" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">×</text>

              <rect x="282" y="21" width="80" height="26" rx="4" fill="#1b1c22" stroke="rgba(212,115,94,0.5)" strokeWidth="1" />
              <text x="322" y="38" textAnchor="middle" fill="#f2efe9" fontSize="11" fontFamily="var(--mono)">U_K [r,d]</text>

              <text x="372" y="39" textAnchor="middle" fill="#d4735e" fontSize="16" fontFamily="var(--mono)" fontWeight="700">)</text>
              <text x="392" y="38" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">→</text>

              <rect x="408" y="18" width="310" height="32" rx="4" fill="rgba(212,115,94,0.16)" stroke="#d4735e" strokeWidth="1.2" strokeDasharray="4,2" />
              <text x="563" y="38" textAnchor="middle" fill="#f2a290" fontSize="11" fontFamily="var(--mono)" fontWeight="600">
                显存爆出 H×d 大展开矩阵（8K: 11.25 GiB）
              </text>
            </g>

            {/* Row 2: Absorb (smart) */}
            <g opacity={absorbMode === 'absorb' ? 1 : 0.48}>
              <rect
                x="10"
                y="70"
                width="720"
                height="48"
                rx="6"
                fill={absorbMode === 'absorb' ? 'rgba(99,212,140,0.10)' : '#101318'}
                stroke={absorbMode === 'absorb' ? 'rgba(99,212,140,0.72)' : 'rgba(255,255,255,0.10)'}
                strokeWidth={absorbMode === 'absorb' ? 1.6 : 1}
              />
              <rect x="20" y="83" width="54" height="22" rx="4" fill="rgba(99,212,140,0.20)" />
              <text x="47" y="98" textAnchor="middle" fill="#63d48c" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
                吸收法
              </text>

              <text x="86" y="99" textAnchor="middle" fill="#63d48c" fontSize="16" fontFamily="var(--mono)" fontWeight="700">(</text>

              <rect x="96" y="81" width="66" height="26" rx="4" fill="#171b22" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
              <text x="129" y="98" textAnchor="middle" fill="#f2efe9" fontSize="11" fontFamily="var(--mono)">q [1,d]</text>

              <text x="173" y="98" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">×</text>

              <rect x="184" y="81" width="84" height="26" rx="4" fill="#122119" stroke="rgba(99,212,140,0.55)" strokeWidth="1" />
              <text x="226" y="98" textAnchor="middle" fill="#63d48c" fontSize="11" fontFamily="var(--mono)">U_Kᵀ [d,r]</text>

              <text x="278" y="99" textAnchor="middle" fill="#63d48c" fontSize="16" fontFamily="var(--mono)" fontWeight="700">)</text>
              <text x="294" y="98" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">×</text>

              <rect x="306" y="81" width="70" height="26" rx="4" fill="#1b1822" stroke="rgba(180,151,248,0.5)" strokeWidth="1" />
              <text x="341" y="98" textAnchor="middle" fill="#b497f8" fontSize="11" fontFamily="var(--mono)">cᵀ [r,H]</text>

              <text x="392" y="98" textAnchor="middle" fill="#a19f9a" fontSize="13" fontFamily="var(--mono)">→</text>

              <rect x="408" y="78" width="310" height="32" rx="4" fill="rgba(99,212,140,0.16)" stroke="#63d48c" strokeWidth="1.2" />
              <text x="563" y="98" textAnchor="middle" fill="#8be3ab" fontSize="10.2" fontFamily="var(--mono)" fontWeight="600">
                1 新词乘 U_Kᵀ · 显存只存 c（216 MiB · 省 53×）
              </text>
            </g>
          </svg>
        </div>

        <div className="vlm-note-grid">
          <div className="vlm-note-card" style={absorbMode === 'expand' ? { borderColor: 'var(--hot-border)', background: 'rgba(212,115,94,0.08)' } : undefined}>
            <div className="vlm-note-card-title" style={{ color: '#d4735e' }}>笨办法 · 把 8,192 份压缩包全解压</div>
            <p style={{ margin: 0 }}>
              先算 <code>K = c × U_K</code>，把所有历史 <code>c</code> 还原成 64 个头的大矩阵再和 <code>q</code> 相乘——结果显存里得存 <strong><code>11,520 MiB (11.25 GiB)</code></strong>！
            </p>
          </div>
          <div className="vlm-note-card" style={absorbMode === 'absorb' ? { borderColor: 'var(--ok-border)', background: 'rgba(99,212,140,0.08)' } : undefined}>
            <div className="vlm-note-card-title" style={{ color: '#63d48c' }}>聪明办法 · 乘法结合律改括号位置</div>
            <p style={{ margin: 0 }}>
              <code>q · (c · U_K)ᵀ = (q · U_Kᵀ) · cᵀ</code>！只给当前<strong>那 1 个新词 q</strong> 乘一次 <code>U_Kᵀ</code>，显存里永远只存瘦瘦的 <code>c</code>——<strong><code>216 MiB</code>（小了 53 倍！）</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：混合状态公式 M_fixed + c×H 与交叉点 H*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="混合注意力的状态体积通用公式"
            tone="#52d1a0"
            shapeTex={String.raw`\text{固定项} + \text{线性项}`}
            tex={String.raw`\begin{aligned}
M_{\mathrm{state}}(H) &= M_{\mathrm{fixed}} + c_{\mathrm{state}} \times H
\end{aligned}`}
            summary="不管你混搭了多少层线性递推和多少层传统注意力，总状态永远拆成两块相加：不随长度变的固定矩阵（M_fixed）+ 每多 1 词才增加的列表开销（c_state × H）。"
            liveStrip={
              <span className="mono">
                {`Qwen3.6 @ H=${CTX_LABELS[H]}: 61.88 MiB + ${(20 * H / 1024).toFixed(1)} MiB = ${fmtSizeMiB(calcStateMiB(STATE_ARCHITECTURES[3], H))}`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号和 + / × 含义" tag="符号含义" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#b497f8' }}>M_fixed（固定状态）</div>像线性注意力 / KDA 的二维递推矩阵，写 100 字还是 100 万字，大小都纹丝不动（Qwen3.6 为 <code>61.875 MiB</code>）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>c_state × H（增长部分）</div>剩下的传统注意力层每词新增 <code>c_state</code> 字节（Qwen3.6 为 <code>20 KiB</code>），乘上总长度 <code>H</code>，两者用 <code>+</code> 相加。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="知道固定项与增长项" to="什么时候长文本优势才显现？">
            让“不动的固定项”刚好等于“随长度长出来的增长项”，就得到了交叉点 H*。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="固定状态与线性增长的交叉点 H*"
            tone="#b497f8"
            shapeTex={String.raw`\text{短文 vs 长文分水岭}`}
            tex={String.raw`\begin{aligned}
H_* &= \frac{M_{\mathrm{fixed}}}{c_{\mathrm{state}}}
\end{aligned}`}
            summary="用固定项除以每词斜率：当对话长度 H < H* 时，固定矩阵占大头；只有当 H > H* 时，线性增长部分才会反超固定项，混合架构的长文红利全面爆发。"
            liveStrip={<span className="mono">{`Qwen3.6: 61.875 MiB ÷ 20 KiB/tok = 3,168 tok`}</span>}
          >
            <FormulaDetailFold title="符号含义与两代模型交叉点核对" tag="算例对比" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Qwen3.6（斜率 20 KiB/tok）</div><code>61.875 × 1024 ÷ 20 = 3,168 tok</code>；短于 3K 时固定矩阵反而比线性 KV 重。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#b497f8' }}>Kimi K3（斜率 27 KiB/tok）</div>固定缓冲约 <code>433.4 MiB</code>，除以 <code>27 KiB/tok</code> 得 <code>H* ≈ 16,438 tok</code>（约 16K）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
