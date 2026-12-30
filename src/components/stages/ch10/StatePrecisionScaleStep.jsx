import { useState } from 'react';
import {
  PRECISION_FORMATS,
  TRAINING_STATES_QWEN8B,
  calcCriticalBatchScaling,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

const CARD_LIST = [48, 96, 192, 384, 1536];

export default function StatePrecisionScaleStep() {
  const [bNoiseM, setBNoiseM] = useState(2);
  const [cards, setCards] = useState(1536);

  const cur = calcCriticalBatchScaling({ cards, bNoiseM });
  const rows = CARD_LIST.map((c) => calcCriticalBatchScaling({ cards: c, bNoiseM }));

  // SVG Weak vs Strong scaling curve
  const padL = 54;
  const padR = 24;
  const padT = 34;
  const padB = 36;
  const W = 740 - padL - padR;
  const H = 216 - padT - padB;
  const sx = (c) => padL + (Math.log2(c / 48) / Math.log2(1536 / 48)) * W;
  const sy = (d) => padT + H - (Math.min(22, d) / 22) * H;

  const weakPath = rows.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.cards).toFixed(1)},${sy(r.weakDays).toFixed(1)}`).join(' ');
  const strongPath = rows.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.cards).toFixed(1)},${sy(r.strongDays).toFixed(1)}`).join(' ');

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          推理只要把权重放进显存就能跑，训练却得额外养着梯度、FP32 主权重和 Adam 两份动量状态——<code>Qwen3-8B</code> 瞬间膨胀 <strong>8×</strong> 到 <strong>131.1 GB（122.1 GiB）</strong>，而 FP8 只压矩阵操作数副本（16.4→8.2 GB），救不了常驻账本。加卡也不是万能药：batch 撞上梯度噪声上限后，弱扩到 1536 卡也只快 <strong>1.64×</strong>（12.1 天）。
        </p>
        <div className="step-lead-meta">
          <span><code>FP8 / BF16 / FP32</code>（8 位浮点 / 16 位脑浮点 / 32 位单精度浮点）</span>
          <span><code>Adam m / v</code>（Adaptive Moment Estimation，一阶动量与二阶方差状态，各占 4 B/参）</span>
          <span><code>B_noise</code>（梯度噪声尺度：batch 大到足够压低随机噪声的阈值）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为何训练显存瞬间暴涨 8×？</strong>
          <p>推理时权重只读，<code>Qwen3-8B</code> 用 BF16 只占 <code>16.4 GB</code>；但训练为了稳定更新权重，必须保留一份高精度 FP32 主权重（4 B/参）防止微小梯度被舍入吃掉，再加上两份 Adam 动量状态 <code>m, v</code>（共 8 B/参）和梯度（2 B/参），合起来常驻 <code>16 B/参 = 131.1 GB</code>（若用 FP32 梯度则为第 3 章的 <code>18 B/参</code>）。FP8 只压缩矩阵乘副本，救不了主权重和动量账本。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>加速训练有两条路：<strong>弱扩展</strong>靠放大全局 batch 换更少步数，但一旦越过临界批大小 <code>B_noise</code>，梯度已足够平滑，继续加卡也压不破最少收敛步数 <code>S_min</code>（1536 卡只快 1.64×）；<strong>强扩展</strong>固定全局 batch 把单卡切小，但固定通信/调度等待占比会迅速飙升，吞掉并行收益。</p>
        </div>
      </div>

      {/* Lab A: Qwen3-8B 5-state stacked bar */}
      <div className="panel-box">
        <div className="mono panel-kicker">账本拆解 · Qwen3-8B 全参数训练常驻状态分解（16 B/参 = 131.1 GB = 8× 推理权重）</div>
        <div className="ch4-stacked-wrap" style={{ marginTop: 8 }}>
          <div className="ch4-stacked-bar">
            {TRAINING_STATES_QWEN8B.map((st) => (
              <div
                key={st.id}
                title={`${st.label}: ${st.gb} GB (${st.bytesPerParam} B/参)`}
                style={{ width: `${(st.bytesPerParam / 16) * 100}%`, background: st.color }}
              />
            ))}
          </div>
          <div className="ch4-stacked-legend mono">
            {TRAINING_STATES_QWEN8B.map((st) => (
              <span key={st.id} style={{ color: st.color }}>{`■ ${st.label} ${st.gb}G`}</span>
            ))}
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>矩阵操作数格式</th>
                <th>每参字节（含 scale）</th>
                <th>Qwen3-8B 读取</th>
                <th>缩放机制</th>
                <th>主要数值风险</th>
              </tr>
            </thead>
            <tbody>
              {PRECISION_FORMATS.map((f) => (
                <tr key={f.id}>
                  <td><strong style={{ color: f.color }}>{f.name}</strong></td>
                  <td className="mono">{f.bytes}</td>
                  <td className="mono">{f.readGB}</td>
                  <td>{f.scale}</td>
                  <td>{f.risk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lab B: Critical Batch Size Weak vs Strong Scaling */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理边界 · 临界 batch size 划清弱扩展 vs 强扩展（100B token · 48 卡基准 19.4 天）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${bNoiseM === 2 ? 'active' : ''}`} onClick={() => setBNoiseM(2)}>
            B_noise = 2M token (弱扩上限 1.64×)
          </button>
          <button type="button" className={`seg-btn ${bNoiseM === 20 ? 'active' : ''}`} onClick={() => setBNoiseM(20)}>
            B_noise = 20M token (弱扩上限 7.36×)
          </button>
        </div>
        <div className="sub-toolbar" style={{ marginTop: 8 }}>
          {CARD_LIST.map((c) => (
            <button key={c} type="button" className={`seg-btn ${cards === c ? 'active' : ''}`} onClick={() => setCards(c)}>
              {`${c} 卡`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 216" width="100%" role="img" aria-label="弱扩展与强扩展完成时间随卡数变化曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#eab354" />
              <text x={padL + 16} y="13" fill="#eab354">弱扩展（放大全局 batch）</text>
              <rect x={padL + 185} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 201} y="13" fill="#52d1a0">强扩展（固定全局 batch）</text>
              <text x={740 - padR} y="13" textAnchor="end" fill="#7ab3f8">{`弱扩上限 ${cur.weakMaxSpeedup.toFixed(2)}×`}</text>
            </g>

            {[0, 5, 10, 15, 20].map((d) => (
              <g key={d}>
                <line x1={padL} y1={sy(d)} x2={740 - padR} y2={sy(d)} stroke="rgba(255,255,255,0.08)" />
                <text x={padL - 8} y={sy(d) + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${d}d`}</text>
              </g>
            ))}
            {CARD_LIST.map((c) => (
              <text key={c} x={sx(c)} y={216 - padB + 15} textAnchor="middle" fill={c === cards ? '#f2efe9' : '#8c8a85'} fontSize="9.5" fontFamily="var(--mono)">
                {`${c}`}
              </text>
            ))}

            <line x1={padL} y1={padT} x2={padL} y2={216 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={216 - padB} x2={740 - padR} y2={216 - padB} stroke="rgba(255,255,255,0.28)" />

            <path d={weakPath} fill="none" stroke="#eab354" strokeWidth="2.4" />
            <path d={strongPath} fill="none" stroke="#52d1a0" strokeWidth="2.4" />

            <circle cx={sx(cards)} cy={sy(cur.weakDays)} r="5.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />
            <circle cx={sx(cards)} cy={sy(cur.strongDays)} r="5.5" fill="#52d1a0" stroke="#0b0b0c" strokeWidth="1.5" />

            <text x={padL + W / 2} y={210} textAnchor="middle" fill="#a19f9a" fontSize="10">GPU 卡数（对数刻度）· 纵轴为纯训练完成天数</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${cards} 卡 · 弱扩展天数`}</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${cur.weakDays.toFixed(1)} 天`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${cards} 卡 · 强扩展天数`}</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${cur.strongDays.toFixed(1)} 天`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">强扩固定等待占比</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${cur.strongWaitPct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最少收敛步数 S_min</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${Math.round(cur.sMin).toLocaleString()} 步`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：临界 batch size 与训练峰值">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="步数与样本数的经验双曲线"
            tone="#eab354"
            shapeTex={String.raw`S_{\min} = 19{,}434`}
            tex={String.raw`\begin{aligned}
\left(\frac{S}{S_{\min}} - 1\right)\left(\frac{E}{E_{\min}} - 1\right) &= 1 \\
B_{\mathrm{crit}} &= \frac{E_{\min}}{S_{\min}}
\end{aligned}`}
            summary="batch 远小于临界值 B_noise 时，放大 batch 几乎能让步数减半；一旦超过 B_noise，步数再怎么拼命加卡也降不到 S_min 以下。"
            liveStrip={<span>{`当前 B_noise=${bNoiseM}M → S_min=${Math.round(cur.sMin)}, E_min=${cur.eMinB.toFixed(2)}B, 上限 ${cur.weakMaxSpeedup.toFixed(2)}×`}</span>}
          >
            <FormulaDetailFold title="符号逐项拆解：为何弱扩展和强扩展差这么多？">
              <ul className="formula-sym-list">
                <li><strong><code>S / S_min</code> 与 <code>E / E_min</code></strong>：<code>S</code> 是实际更新步数，<code>S_min</code> 是即使无限放大 batch 也绕不开的最少步数；<code>E</code> 是总训练样本数，<code>E_min</code> 是最小样本下界。两者构成经验双曲线——越往右压步数，白算的样本就越多。</li>
                <li><strong><code>B_crit = E_min / S_min</code></strong>：临界批大小，把“加卡几乎线性变快”与“撞上梯度噪声墙”一刀切开。</li>
                <li><strong>弱扩展 vs 强扩展</strong>：弱扩展到 1536 卡仍困在 <code>12.1 天</code>；强扩展固定全局 batch（384 条）压到 <code>0.8 天</code>，但固定等待 <code>0.58 s</code> 占比飙至 <code>26.6%</code>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge>
            既然时间预算锁在 67.9 s/步，下一步先解决眼前的“装不下”——怎么把 122.1 GiB 常驻训练状态塞进 22 GiB 的 RTX 4090？
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="显存峰值由三项同屏最大值决定"
            tone="#7ab3f8"
            shapeTex={String.raw`16N = 131.1\text{ GB}`}
            tex={String.raw`\begin{aligned}
M_{\mathrm{peak},i} = \max_t \bigl[&M_{\mathrm{persist},i}(t) + M_{\mathrm{act},i}(t) \\
&+ M_{\mathrm{temp},i}(t)\bigr]
\end{aligned}`}
            summary="常驻训练状态（16N）、前向留给反向的激活、收集参数的临时缓冲区，谁在同一时刻并存就要一起占空间！"
          >
            <FormulaDetailFold title="16 B/参 vs 18 B/参：各字节与 max_t[·] 拆账" tag="字节拆账" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>M_persist</code>（常驻 16 B/参，BF16 梯度口径）</strong>：BF16 权重 <code>2 B</code> + BF16 梯度 <code>2 B</code> + FP32 主权重 <code>4 B</code> + Adam <code>m / v</code> 两份 FP32 动量 <code>8 B</code> = <code>16 B</code>。若改存 FP32 梯度（第 3 章口径），梯度变 <code>4 B</code>，合计 <code>18 B/参</code>。</li>
                <li><strong><code>M_act</code> + <code>M_temp</code></strong>：分别是前向留给反向算梯度的激活值，以及 ZeRO-3/通信时临时拼装整层权重的缓冲区。</li>
                <li><strong><code>max_t[·]</code> 陷阱</strong>：OOM（Out Of Memory，显存溢出）发生在“三项之和<strong>同一瞬间</strong>冲顶”的时刻，而不是平均值——比如前向最深处还没释放激活、却刚好又要拉入本层临时权重。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
