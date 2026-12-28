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
          <span>跨章口径对照：本章默认使用 <strong>BF16 梯度（16 B/参）</strong>；第 3 章内存估算用的是 <strong>FP32 梯度（18 B/参）</strong>，多出的 2 B/参就是梯度精度差异（详见实验 A 与第 2 步切换器）。<code>B_noise</code>（梯度噪声尺度）直觉上是“batch 大到多少后梯度里的随机噪声已经压得足够低，再继续放大 batch 几乎不再减少收敛所需步数”。</span>
        </div>
      </div>

      {/* Lab A: Qwen3-8B 5-state stacked bar */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · Qwen3-8B 全参数训练常驻状态分解（16 B/参 = 131.1 GB = 8× 推理权重）</div>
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
        <div className="mono panel-kicker">实验 B · 临界 batch size 划清弱扩展 vs 强扩展（100B token · 48 卡基准 19.4 天）</div>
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
            <FormulaDetailFold title="为什么弱扩展和强扩展差这么多？">
              <ul>
                <li><strong>弱扩展</strong>：每卡工作量不变，靠放大全局 batch 减步数，卡数到 1536 也撞死在梯度噪声墙上（12.1 天）。</li>
                <li><strong>强扩展</strong>：全局 batch 固定在 384 条序列，单卡工作随卡数线性砍小（0.8 天），直到固定通信/输入等待 <code>0.58 s</code> 占比飙升到 <code>26.6%</code>。</li>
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
            <FormulaDetailFold title="16 B/参 vs 18 B/参：各字节分别存了什么？" tag="字节拆账" tone="#7ab3f8" defaultOpen={false}>
              <ul>
                <li><strong>常驻 16 B/参（本章 BF16 梯度口径）</strong>：BF16 权重 <code>2 B</code> + BF16 梯度 <code>2 B</code> + FP32 主权重 <code>4 B</code> + Adam <code>m / v</code> 两份 FP32 动量 <code>8 B</code> = <code>16 B</code>。若改存 FP32 梯度（第 3 章口径），梯度变 <code>4 B</code>，合计 <code>18 B/参</code>。</li>
                <li><strong>max<sub>t</sub>[·] 的陷阱</strong>：OOM 发生在“三项之和同时达到最高的那一瞬间”，而不是平均值——例如前向最深层还没释放激活时，临时收集本层权重就会顶破上限。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
