import { useState } from 'react';
import {
  calcCpCausalBalance,
  calcMoeExpectedExperts,
  calcPpBubble,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

// Deterministic fixed permutation of 128 experts so lit cells expand monotonically as m grows
const EXPERT_ORDER = Array.from({ length: 128 }, (_, i) => (i * 37 + 19) % 128);

export default function CpPpMoeStep() {
  const [cpMode, setCpMode] = useState('contiguous');
  const [ppQ, setPpQ] = useState(4);
  const [ppB, setPpB] = useState(4);
  const [moeM, setMoeM] = useState(16);

  const cp = calcCpCausalBalance(cpMode);
  const pp = calcPpBubble({ q: ppQ, b: ppB });
  const moe = calcMoeExpectedExperts({ E: 128, k: 8, m: moeM });

  const blocks = [1, 2, 3, 4, 5, 6, 7, 8];
  const gpu0Set = new Set(cp.gpu0);

  // PP Bubble staircase chart geometry
  const shownB = Math.min(ppB, 10);
  const totalCols = ppQ + shownB - 1;
  const ppGx = 38;
  const ppGy = 28;
  const ppGw = 310;
  const ppGh = 112;
  const cellW = ppGw / totalCols;
  const cellH = ppGh / ppQ;

  // MoE 128-expert deterministic heatmap
  const litCount = Math.round(moe.expected);
  const litSet = new Set(EXPERT_ORDER.slice(0, litCount));
  const litColor = moe.pct > 60 ? '#eab354' : '#52d1a0';

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          把 TP 锁在单机高速域后，往外扩展会接连撞上三件事：<strong>CP 因果掩码</strong>让顺序切分变成 <strong>10 vs 26</strong>（必须用 Zig-Zag 首尾配平到 <strong>18:18</strong>）；<strong>PP 流水线</strong>在启动/排空时有气泡（微批次从 4 扩到 16，利用率从 <strong>57.1% → 84.2%</strong>）；而 128 选 8 的 <strong>MoE</strong> 只要来 <code>m=64</code> 个 Token 就能摸遍 <strong>125.9 个专家</strong>，逼着用 EP 把专家拆开。
        </p>
        <div className="step-lead-meta">
          <span><code>CP</code>（Context Parallelism，上下文并行）/ <code>PP</code>（Pipeline Parallelism，流水线并行）</span>
          <span><code>EP</code>（Expert Parallelism，专家并行）/ <code>Zig-Zag</code>（首尾对称配平切分）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：为何 CP、PP、EP 会各自长出失衡与气泡？</strong>
          <p>因果掩码是下三角形，顺序切半会导致卡 0 只算开头轻三角（<code>10</code> 块）、卡 1 独扛末尾重梯形（<code>26</code> 块）；PP 串联多阶段时，首尾填充和排空期必然有显卡干等；而 MoE 的随机路由像撒豆子，哪怕只来 64 个 token 也会几乎踩遍全部 128 个专家。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>CP 用 <strong>Zig-Zag 首尾配对</strong>把两张卡精准拉平到 <code>18:18</code>；PP 把大步切成更多微批 <code>b</code> 压薄气泡（代价是激活留存增加）；MoE 必须靠 EP 把专家拆到多卡并配负载均衡器，控制跨卡 All-to-All 通信。</p>
        </div>
      </div>

      {/* Lab A: CP 8x8 Causal Lower-Triangle Grid */}
      <div className="panel-box">
        <div className="mono panel-kicker">配平图解 · 上下文并行 CP 因果掩码（蓝色 = 卡 0，橙色 = 卡 1，暗格 = 未来被遮罩）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${cpMode === 'contiguous' ? 'active' : ''}`} onClick={() => setCpMode('contiguous')}>
            顺序连续切分 (10 vs 26 · 2.6×)
          </button>
          <button type="button" className={`seg-btn ${cpMode === 'zigzag' ? 'active' : ''}`} onClick={() => setCpMode('zigzag')}>
            Zig-Zag 首尾配平 (18 vs 18 · 均衡!)
          </button>
        </div>

        <div className="ch6-cp-wrap">
          <div className="ch6-cp-grid">
            {blocks.map((r) => (
              blocks.map((c) => {
                const valid = c <= r;
                const isGpu0 = gpu0Set.has(r);
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`ch6-cp-cell mono ${valid ? (isGpu0 ? 'is-g0' : 'is-g1') : 'is-mask'}`}
                    title={valid ? `块 (${r},${c}) → ${isGpu0 ? '卡 0' : '卡 1'}` : '因果遮罩（不计算）'}
                  >
                    {valid ? (isGpu0 ? '0' : '1') : ''}
                  </div>
                );
              })
            ))}
          </div>
          <div className="ch6-cp-stats">
            <div className="vlm-kpi">
              <div className="vlm-kpi-label" style={{ color: '#7ab3f8' }}>卡 0 分配行与块对数</div>
              <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`{${cp.gpu0.join(',')}} → ${cp.work0}`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label" style={{ color: '#d4735e' }}>卡 1 分配行与块对数</div>
              <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`{${cp.gpu1.join(',')}} → ${cp.work1}`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">负载失衡比</div>
              <div className="vlm-kpi-val" style={{ color: cp.ratio === 1 ? '#63d48c' : '#d4735e' }}>
                {`${cp.ratio.toFixed(1)}×`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: PP Bubble & MoE Expected Active Experts */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理规律 · PP 流水线气泡 & MoE 批次激活专家期望（E=128, k=8）</div>
        <div className="stage-grid-2">
          <div>
            <div className="ctrl-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <span className="mono ctrl-label">{`流水级数 q：${ppQ} 级`}</span>
              <div className="ctrl-pills">
                {[2, 4, 8].map((q) => (
                  <button key={q} type="button" className={`seg-btn ${ppQ === q ? 'active' : ''}`} onClick={() => setPpQ(q)}>
                    {`${q} 级`}
                  </button>
                ))}
              </div>
            </div>
            <div className="vlm-slider-row">
              <span className="mono">{`微批次数 b：${ppB} 个`}</span>
              <input type="range" min="1" max="32" step="1" value={ppB} onChange={(e) => setPpB(Number(e.target.value))} />
            </div>
            <div className="ch4-stacked-wrap" style={{ marginTop: 8 }}>
              <div className="ch4-stacked-bar">
                <div style={{ width: `${pp.utilPct}%`, background: '#52d1a0' }} />
                <div style={{ width: `${pp.bubblePct}%`, background: '#d4735e' }} />
              </div>
              <div className="ch4-stacked-legend mono">
                <span style={{ color: '#52d1a0' }}>{`有效 ${pp.utilPct.toFixed(1)}%`}</span>
                <span style={{ color: '#d4735e' }}>{`气泡 ${pp.bubblePct.toFixed(1)}%`}</span>
              </div>
            </div>

            <div className="svg-wrap" style={{ marginTop: 10 }}>
              <svg
                viewBox="0 0 360 178"
                role="img"
                aria-label={`PP 流水线阶梯气泡时空图：${ppQ} 级流水，微批 ${ppB} 个，气泡占比 ${pp.bubblePct.toFixed(1)}%`}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              >
                <rect x="4" y="4" width="352" height="170" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
                <text x="14" y="19" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">
                  {`PP 流水线时空图（${ppQ} 级 × ${shownB} 微批）`}
                </text>
                {ppB > 10 && (
                  <text x="346" y="19" textAnchor="end" fill="#eab354" fontSize="8.2" fontFamily="var(--mono)">
                    {`前 10/${ppB} 微批`}
                  </text>
                )}

                {Array.from({ length: ppQ }).map((_, s) => (
                  <g key={`pp-row-${s}`}>
                    <text
                      x={ppGx - 6}
                      y={ppGy + s * cellH + cellH / 2 + 3}
                      textAnchor="end"
                      fill="#a19f9a"
                      fontSize="8.2"
                      fontFamily="var(--mono)"
                    >
                      {`S${s}`}
                    </text>
                    {Array.from({ length: totalCols }).map((__, t) => {
                      const active = t >= s && t < s + shownB;
                      const mb = t - s + 1;
                      const cx = ppGx + t * cellW + 1;
                      const cy = ppGy + s * cellH + 1;
                      const cw = Math.max(2, cellW - 2);
                      const ch = Math.max(2, cellH - 2);
                      return (
                        <g key={`pp-c-${s}-${t}`}>
                          <rect
                            x={cx}
                            y={cy}
                            width={cw}
                            height={ch}
                            rx="2"
                            fill={active ? '#52d1a0' : 'rgba(212,115,94,0.10)'}
                            fillOpacity={active ? 0.88 : 1}
                            stroke={active ? '#0f0f11' : 'rgba(212,115,94,0.48)'}
                            strokeWidth={active ? 0.8 : 0.9}
                            strokeDasharray={active ? undefined : '2 2'}
                          />
                          {active && cw >= 16 && ch >= 12 && (
                            <text
                              x={cx + cw / 2}
                              y={cy + ch / 2 + 3}
                              textAnchor="middle"
                              fill="#0b0b0c"
                              fontSize="8"
                              fontWeight="700"
                              fontFamily="var(--mono)"
                            >
                              {mb}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                ))}

                <rect x="86" y="147" width="8" height="7" rx="1" fill="#52d1a0" />
                <text x="98" y="153.5" fill="#a19f9a" fontSize="7.8" fontFamily="var(--mono)">干活 (b 微批)</text>
                <rect x="190" y="147" width="8" height="7" rx="1" fill="rgba(212,115,94,0.14)" stroke="rgba(212,115,94,0.55)" strokeDasharray="2 1" />
                <text x="202" y="153.5" fill="#d4735e" fontSize="7.8" fontFamily="var(--mono)">{`气泡 (每行 ${ppQ - 1} 拍)`}</text>

                <text x="180" y="168" textAnchor="middle" fill="#f2efe9" fontSize="8.6" fontFamily="var(--mono)">
                  {`总拍 q+b−1 = ${ppQ + ppB - 1} · 气泡 ${pp.bubblePct.toFixed(1)}%`}
                </text>
              </svg>
            </div>
          </div>

          <div>
            <div className="sub-toolbar">
              {[1, 16, 64].map((m) => (
                <button key={m} type="button" className={`seg-btn ${moeM === m ? 'active' : ''}`} onClick={() => setMoeM(m)}>
                  {`m = ${m}`}
                </button>
              ))}
            </div>
            <div className="vlm-slider-row">
              <span className="mono">{`批次 Token 数 m：${moeM}`}</span>
              <input type="range" min="1" max="96" step="1" value={moeM} onChange={(e) => setMoeM(Number(e.target.value))} />
            </div>
            <div className="vlm-kpi" style={{ marginTop: 8 }}>
              <div className="vlm-kpi-label">期望命中的不重复专家数 E[E_active]</div>
              <div className="vlm-kpi-val" style={{ color: moe.pct > 60 ? '#eab354' : '#63d48c' }}>
                {`${moe.expected.toFixed(1)} / 128 (${moe.pct.toFixed(1)}%)`}
              </div>
            </div>

            <div className="svg-wrap" style={{ marginTop: 10 }}>
              <svg
                viewBox="0 0 340 156"
                role="img"
                aria-label={`128 个专家激活热力格：已命中约 ${litCount} 个（${moe.pct.toFixed(1)}%）`}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              >
                <rect x="4" y="4" width="332" height="148" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
                <text x="170" y="20" textAnchor="middle" fill={litColor} fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
                  {`已命中 ≈ ${litCount} / 128 专家 (${moe.pct.toFixed(1)}%)`}
                </text>

                {Array.from({ length: 128 }).map((_, idx) => {
                  const col = idx % 16;
                  const row = Math.floor(idx / 16);
                  const isLit = litSet.has(idx);
                  return (
                    <rect
                      key={`exp-${idx}`}
                      x={16 + col * 19.4}
                      y={30 + row * 12.8}
                      width="16"
                      height="9.8"
                      rx="2"
                      fill={isLit ? litColor : 'rgba(255,255,255,0.08)'}
                      fillOpacity={isLit ? 0.9 : 1}
                    />
                  );
                })}

                <rect x="26" y="138" width="9" height="7" rx="1" fill={litColor} />
                <text x="39" y="144.5" fill="#a19f9a" fontSize="7.8" fontFamily="var(--mono)">{`已激活 (${litCount})`}</text>
                <rect x="128" y="138" width="9" height="7" rx="1" fill="rgba(255,255,255,0.12)" />
                <text x="141" y="144.5" fill="#6c6a66" fontSize="7.8" fontFamily="var(--mono)">{`未命中 (${128 - litCount})`}</text>
                <text x="318" y="144.5" textAnchor="end" fill="#6c6a66" fontSize="7.4" fontFamily="var(--mono)">均匀路由近似</text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：PP 气泡与 MoE 期望命中专家数"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="PP 流水线有效利用率与气泡占比"
            tone="#b497f8"
            shapeTex={String.raw`\text{无量纲比例}`}
            tex={String.raw`\begin{aligned}
\eta_{\mathrm{PP}} &= \frac{b}{q + b - 1} \\
\mathrm{Bubble} &= \frac{q - 1}{q + b - 1}
\end{aligned}`}
            summary="b 个微批次真正干活，(q−1) 拍耗在启动与排空。增大 b 就能把气泡占比迅速压下去。"
            liveStrip={<span className="mono">{`q=${ppQ}, b=${ppB} → 有效 ${pp.utilPct.toFixed(1)}% / 气泡 ${pp.bubblePct.toFixed(1)}%`}</span>}
          >
            <FormulaDetailFold title="逐符号拆解 + 当前滑块代入验算" tag="流水线气泡" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#b497f8' }}>q（流水线级数）与 b（微批次数）</div>
                  模型按层切成 <code>q</code> 段放在不同卡上；一个大 Batch 再切成 <code>b</code> 个微批次依次灌入流水线。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>分母 q + b − 1 的几何意义</div>
                  第 1 个微批次走完 <code>q</code> 级要 <code>q</code> 拍，后面 <code>b−1</code> 个微批次每拍吐出 1 个，总耗时 <code>q + b − 1</code> 拍，其中任意一卡真正干活只有 <code>b</code> 拍，空转气泡共 <code>q−1</code> 拍。
                </div>
              </div>
              <p>
                <strong>当前代入（q={ppQ}, b={ppB}）：</strong>
                总拍数 = <code>{ppQ} + {ppB} − 1 = {ppQ + ppB - 1}</code> 拍；有效利用率 η = <code>{ppB} ÷ {ppQ + ppB - 1} = {pp.utilPct.toFixed(1)}%</code>；气泡占比 = <code>{ppQ - 1} ÷ {ppQ + ppB - 1} = {pp.bubblePct.toFixed(1)}%</code>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清流水线切层"
            to="再看 MoE 按专家切分（EP）的必然性"
          >
            就算单 Token 只选 8 个专家，批里只要来几十个 Token 就几乎把 128 个专家全摸一遍！
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="批次内不重复激活专家期望"
            tone="#52d1a0"
            shapeTex={String.raw`\text{128 选 8}`}
            tex={String.raw`\begin{aligned}
\mathbb{E}[E_{\mathrm{active}}(m)] &= E\!\left[1 - \left(1 - \frac{k}{E}\right)^m\right]
\end{aligned}`}
            summary="单个专家被 1 个 Token 跳过的概率是 1−k/E，连着被 m 个 Token 都跳过是它的 m 次方；用 1 减掉就是至少命中 1 次的概率。"
            liveStrip={<span className="mono">{`m=${moeM} → 命中 ${moe.expected.toFixed(1)} 个专家（读 ${moe.pct.toFixed(1)}% 专家权重）`}</span>}
          >
            <FormulaDetailFold title="逐符号拆解 + 为什么 m=16 就摸遍一大半专家？" tag="概率连乘" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>E, k, m（专家总数、每词选几个、批内词数）</div>
                  这里 <code>E = 128</code> 个专家、每 Token 路由选 <code>k = 8</code> 个，当前批次共有 <code>m = {moeM}</code> 个 Token（按均匀独立路由近似）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>(1 − k/E)^m 与外层 1 − (·)</div>
                  <code>1 − k/E = 120/128 = 0.9375</code> 是单个专家被 1 个 Token 漏掉的概率；连乘 <code>m</code> 次表示整个批次都没叫到它；用 <code>1</code> 减去它再乘总数 <code>E</code>，即期望被激活的不重复专家数。
                </div>
              </div>
              <p>
                <strong>当前代入（m={moeM}）：</strong>
                单个专家全程不被叫到的概率 = <code>0.9375^{moeM} = {(Math.pow(1 - 8 / 128, moeM) * 100).toFixed(2)}%</code>；因此期望命中 <code>128 × (1 − 0.9375^{moeM}) = {moe.expected.toFixed(1)}</code> 个专家（占 <strong>{moe.pct.toFixed(1)}%</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
