import { useState } from 'react';
import { calcFluidQueue } from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function QueueBurstStep() {
  const [skewPct, setSkewPct] = useState(90); // 50 = uniform 50:50, 90 = book 9:1 -> 1:9
  const res = calcFluidQueue({ skewPct });

  // Dual-track SVG geometry (viewBox 0 0 740 242):
  // Upper track: arrival rate vs μ (y = 20..108)
  // Lower track: backlog Q(t) climb & drain (y = 132..216)
  const padL = 68;
  const padR = 28;
  const plotW = 740 - padL - padR; // 644
  const sx = (t) => padL + (t / 150) * plotW;

  const rTop = 20;
  const rBot = 108;
  const rH = rBot - rTop; // 88
  const rMax = 8500;
  const sr = (val) => rBot - (Math.min(Math.max(val, 0), rMax) / rMax) * rH;

  const qTop = 134;
  const qBot = 216;
  const qH = qBot - qTop; // 82
  const qMax = Math.max(145000, res.backlog120 * 1.15);
  const sq = (val) => qBot - (Math.min(Math.max(val, 0), qMax) / qMax) * qH;

  const tDrainEnd = Math.min(150, 120 + res.drainSec);
  const qAtEnd = 120 + res.drainSec <= 150 ? 0 : Math.max(0, res.backlog120 - res.mu * 30);
  const excessRate = Math.max(0, res.aMin2 - res.mu);
  const x60 = sx(60);
  const x120 = sx(120);
  const x150 = sx(150);
  const xDrainEnd = sx(tDrainEnd);
  const yMu = sr(res.mu);
  const yMin1 = sr(res.aMin1);
  const yMin2 = sr(res.aMin2);
  const qPeakY = sq(res.backlog120);
  const qEndY = sq(qAtEnd);
  const qAreaPoints = `${x60},${qBot} ${x120},${qPeakY} ${xDrainEnd},${qEndY} ${xDrainEnd},${qBot}`;
  const qTickMid = 60000;
  const qTickHigh = 120000;

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          前两章算的都是静止单次账，可线上请求偏偏爱扎堆。因为<strong>闲时的空闲算力存不进银行</strong>，第 1 分钟富余的能力直接蒸发，第 2 分钟洪峰一超线就会瞬间排成 4 分钟长队。
        </p>
        <div className="step-lead-meta">
          <span><code>TTFT</code>= Time To First Token（首字延迟：发出请求到吐出第 1 个字，含排队）</span>
          <span><code>TPOT</code>= Time Per Output Token（字间延迟：之后每吐 1 个字平均隔多久）</span>
          <span><code>p95</code>= 95th Percentile（最慢那 5% 用户的等待线，防止平均值掩盖堵车）</span>
        </div>
      </div>

      {/* Main Interactive 2-Minute Fluid Queue Lab */}
      <div className="panel-box">
        <div className="mono panel-kicker">原书实算 · 2 分钟 480 个请求（Qwen3-8B @ 2× RTX PRO 6000，总吞吐 μ = 5,591.33 step/s）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${skewPct === 50 ? 'active' : ''}`} onClick={() => setSkewPct(50)}>
            分布 1：全程 50:50 均匀混合
          </button>
          <button type="button" className={`seg-btn ${skewPct === 90 ? 'active' : ''}`} onClick={() => setSkewPct(90)}>
            分布 2：原书 9:1 → 1:9 偏斜洪峰
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`时间偏斜度：前 1 分钟长输入占比 ${skewPct}%（后 1 分钟反转为长输出 ${skewPct}%）`}</span>
          <input type="range" min="50" max="95" step="5" value={skewPct} onChange={(e) => setSkewPct(Number(e.target.value))} />
        </div>

        <div className="mono" style={{
          marginTop: 10,
          padding: '6px 10px',
          background: '#0c0c0f',
          border: '1px solid rgba(255,255,255,0.08)',
          fontSize: '0.73rem',
          color: '#a19f9a',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}>
          <span style={{ color: '#7ab3f8' }}>{`H̄ = ${res.hBar.toFixed(2)}`}</span>
          <span>{' → '}</span>
          <span style={{ color: '#b497f8' }}>{`单步读取 ${res.rStepGB.toFixed(2)} GB`}</span>
          <span>{' → '}</span>
          <span style={{ color: '#4fd1c5' }}>{`t_step = ${res.tStepMs.toFixed(2)} ms`}</span>
          <span>{' → '}</span>
          <span style={{ color: '#eab354', fontWeight: 700 }}>{`μ = ${res.mu.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} step/s`}</span>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 242" width="100%" role="img" aria-label="0 到 150 秒到达速率台阶与队列水位 Q(t) 攀升泄洪双轨曲线">
            <defs>
              <pattern id="ch3-q-over-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(212,115,94,0.6)" strokeWidth="2.2" />
              </pattern>
              <linearGradient id="ch3-q-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4735e" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#d4735e" stopOpacity="0.04" />
              </linearGradient>
            </defs>

            {/* Track titles */}
            <text x={padL} y={13} fill="#a19f9a" fontSize="9.4" fontFamily="var(--mono)">上轨 · 到达速率 A(t) vs 硬件上限 μ（step/s）</text>
            <text x={padL} y={128} fill="#a19f9a" fontSize="9.4" fontFamily="var(--mono)">下轨 · 队列积压水位 Q(t)（步）</text>

            {/* Upper track gridlines */}
            {[0, 4000, 8000].map((tick) => (
              <g key={`r-${tick}`}>
                <line x1={padL} y1={sr(tick)} x2={x150} y2={sr(tick)} stroke="rgba(255,255,255,0.06)" />
                <text x={padL - 8} y={sr(tick) + 3.5} textAnchor="end" fill="#8c8a85" fontSize="9.2" fontFamily="var(--mono)">
                  {tick}
                </text>
              </g>
            ))}

            {/* Lower track gridlines */}
            {[0, qTickMid, qTickHigh].map((tick) => (
              <g key={`q-${tick}`}>
                <line x1={padL} y1={sq(tick)} x2={x150} y2={sq(tick)} stroke="rgba(255,255,255,0.06)" />
                <text x={padL - 8} y={sq(tick) + 3.5} textAnchor="end" fill="#8c8a85" fontSize="9.2" fontFamily="var(--mono)">
                  {tick === 0 ? '0' : `${tick / 1000}k`}
                </text>
              </g>
            ))}

            {/* Shared vertical phase guides */}
            <line x1={x60} y1={rTop} x2={x60} y2={qBot} stroke="rgba(255,255,255,0.14)" strokeDasharray="3 3" />
            <line x1={x120} y1={rTop} x2={x120} y2={qBot} stroke="rgba(255,255,255,0.14)" strokeDasharray="3 3" />

            {/* Upper track: 0-60s unused capacity band */}
            {res.aMin1 < res.mu && (
              <rect
                x={padL}
                y={yMu}
                width={x60 - padL}
                height={yMin1 - yMu}
                fill="rgba(234,179,84,0.06)"
                stroke="rgba(234,179,84,0.28)"
                strokeWidth="0.8"
                strokeDasharray="3 3"
              />
            )}

            {/* Upper track: 0-60s arrival block */}
            <rect
              x={padL}
              y={yMin1}
              width={x60 - padL}
              height={rBot - yMin1}
              fill="rgba(122,179,248,0.28)"
              stroke="#7ab3f8"
              strokeWidth="1.3"
            />
            <text
              x={(padL + x60) / 2}
              y={rBot - yMin1 >= 22 ? yMin1 + 14 : yMin1 - 6}
              textAnchor="middle"
              fill="#7ab3f8"
              fontSize="9.6"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              {`0–60s: ${res.aMin1.toFixed(0)} step/s`}
            </text>
            {res.aMin1 < res.mu && yMin1 - yMu >= 18 && (
              <text
                x={(padL + x60) / 2}
                y={(yMu + yMin1) / 2 + 3.5}
                textAnchor="middle"
                fill="#eab354"
                fontSize="8.8"
                fontFamily="var(--mono)"
              >
                {`闲置富余 ${(res.mu - res.aMin1).toFixed(0)}/s`}
              </text>
            )}

            {/* Upper track: 60-120s arrival block */}
            {res.overloaded ? (
              <g>
                <rect
                  x={x60}
                  y={yMu}
                  width={x120 - x60}
                  height={rBot - yMu}
                  fill="rgba(212,115,94,0.22)"
                  stroke="#d4735e"
                  strokeWidth="1.1"
                />
                <rect
                  x={x60}
                  y={yMin2}
                  width={x120 - x60}
                  height={yMu - yMin2}
                  fill="url(#ch3-q-over-hatch)"
                  stroke="#d4735e"
                  strokeWidth="1.5"
                />
                <text
                  x={(x60 + x120) / 2}
                  y={yMu - yMin2 >= 18 ? (yMin2 + yMu) / 2 + 3.5 : yMin2 - 5}
                  textAnchor="middle"
                  fill="#f2efe9"
                  fontSize="9.2"
                  fontFamily="var(--mono)"
                  fontWeight="600"
                >
                  {`超线 +${excessRate.toFixed(0)}/s`}
                </text>
                <text
                  x={(x60 + x120) / 2}
                  y={yMu + 18}
                  textAnchor="middle"
                  fill="#d4735e"
                  fontSize="9.4"
                  fontFamily="var(--mono)"
                >
                  {`60–120s: ${res.aMin2.toFixed(0)} step/s`}
                </text>
              </g>
            ) : (
              <g>
                <rect
                  x={x60}
                  y={yMin2}
                  width={x120 - x60}
                  height={rBot - yMin2}
                  fill="rgba(82,209,160,0.24)"
                  stroke="#52d1a0"
                  strokeWidth="1.3"
                />
                <text
                  x={(x60 + x120) / 2}
                  y={yMin2 + 16}
                  textAnchor="middle"
                  fill="#52d1a0"
                  fontSize="9.6"
                  fontFamily="var(--mono)"
                  fontWeight="600"
                >
                  {`60–120s: ${res.aMin2.toFixed(0)} step/s`}
                </text>
              </g>
            )}

            {/* Upper track: 120-150s zero-arrival drain window */}
            <rect
              x={x120}
              y={rBot - 18}
              width={x150 - x120}
              height={18}
              fill="rgba(255,255,255,0.03)"
              stroke="rgba(255,255,255,0.22)"
              strokeDasharray="3 3"
              strokeWidth="0.9"
            />
            <text x={(x120 + x150) / 2} y={rBot - 6} textAnchor="middle" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">
              0 新到达 · 排空窗
            </text>

            {/* Capacity line μ */}
            <line x1={padL} y1={yMu} x2={x150} y2={yMu} stroke="#eab354" strokeWidth="1.8" strokeDasharray="6 4" />
            <rect x={x120 + 4} y={yMu - 20} width="120" height="17" rx="2" fill="#0b0b0c" stroke="rgba(234,179,84,0.55)" />
            <text x={x120 + 64} y={yMu - 8.5} textAnchor="middle" fill="#eab354" fontSize="9.2" fontFamily="var(--mono)">
              μ = 5,591 step/s
            </text>

            {/* Lower track: Q(t) curve */}
            <line x1={padL} y1={qBot} x2={x60} y2={qBot} stroke="#63d48c" strokeWidth="2.2" />
            <text x={(padL + x60) / 2} y={qBot - 10} textAnchor="middle" fill="#eab354" fontSize="9.3">
              闲时富余蒸发（Q 贴 0）
            </text>

            {res.overloaded ? (
              <g>
                <polygon points={qAreaPoints} fill="url(#ch3-q-grad)" />
                <line x1={x60} y1={qBot} x2={x120} y2={qPeakY} stroke="#d4735e" strokeWidth="2.4" />
                <line x1={x120} y1={qPeakY} x2={xDrainEnd} y2={qEndY} stroke="#eab354" strokeWidth="2.2" />
                {tDrainEnd < 150 && (
                  <line x1={xDrainEnd} y1={qBot} x2={x150} y2={qBot} stroke="#63d48c" strokeWidth="2" />
                )}
                <circle cx={x120} cy={qPeakY} r="4" fill="#d4735e" stroke="#0b0b0c" strokeWidth="1.2" />
                <circle cx={xDrainEnd} cy={qEndY} r="3.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1" />
                <text
                  x={x120 - 8}
                  y={Math.max(qTop + 11, Math.min(qBot - 8, qPeakY + 3))}
                  textAnchor="end"
                  fill="#d4735e"
                  fontSize="9.4"
                  fontFamily="var(--mono)"
                  fontWeight="700"
                >
                  {`Q(120)=${Math.round(res.backlog120).toLocaleString()}`}
                </text>
                <rect x={x120 + 6} y={qTop + 2} width="116" height="17" rx="2" fill="#0b0b0c" stroke="rgba(234,179,84,0.45)" />
                <text x={x120 + 64} y={qTop + 13.5} textAnchor="middle" fill="#eab354" fontSize="9.2" fontFamily="var(--mono)">
                  {`排空 ${res.drainSec.toFixed(1)} s`}
                </text>
              </g>
            ) : (
              <g>
                <line x1={x60} y1={qBot} x2={x150} y2={qBot} stroke="#63d48c" strokeWidth="2.2" />
                <text x={(x60 + x120) / 2} y={qBot - 10} textAnchor="middle" fill="#63d48c" fontSize="9.4" fontFamily="var(--mono)">
                  全程零积压（Q = 0）
                </text>
                <text x={(x120 + x150) / 2} y={qBot - 10} textAnchor="middle" fill="#63d48c" fontSize="9.0" fontFamily="var(--mono)">
                  排空 0.0 s
                </text>
              </g>
            )}

            {/* Shared X-axis labels */}
            {[0, 60, 120, 150].map((t) => (
              <g key={`xt-${t}`}>
                <line x1={sx(t)} y1={qBot} x2={sx(t)} y2={qBot + 4} stroke="#8c8a85" />
                <text x={sx(t)} y={232} textAnchor="middle" fill="#a19f9a" fontSize="9.6" fontFamily="var(--mono)">
                  {`${t} s`}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">第 1 分钟白白蒸发的算力</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${Math.round(res.wastedMin1Steps).toLocaleString()} 步`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">第 120 秒末积压工作量 Q</div>
            <div className="vlm-kpi-val" style={{ color: res.overloaded ? '#d4735e' : '#63d48c' }}>
              {`${Math.round(res.backlog120).toLocaleString()} 步`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">额外排空时间 T_drain</div>
            <div className="vlm-kpi-val" style={{ color: res.overloaded ? '#d4735e' : '#63d48c' }}>
              {`${res.drainSec.toFixed(2)} s`}
            </div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: res.overloaded ? '#d4735e' : '#eab354' }}>真实引擎回放更残酷（vLLM 0.17.0, 24 GiB KV 池）：</strong>
          {skewPct === 50 && (
            <span>
              当前为 <strong>50:50 均匀混合</strong>，流体模型预测零积压（排空 0.0 s），但真跑在显卡上时因长短请求动态争抢 KV 显存，仍会触发 <strong>62 次抢占（Preemption）</strong>（把正在生成的请求临时踢出显存重算 Prefill）！
            </span>
          )}
          {skewPct >= 80 && (
            <span>
              当前处于<strong>高偏斜洪峰（{`${skewPct}:${100 - skewPct} → ${100 - skewPct}:${skewPct}`}）</strong>！参考原书 9:1→1:9 实测，真实引擎等待队列会飙至 <strong>286 个请求</strong>，<strong>TTFT p95 高达 258.9 秒</strong>（超过 4 分钟才看到第 1 个字），远比理想流体排空（<strong>{`${res.drainSec.toFixed(1)} s`}</strong>）更惨烈。
            </span>
          )}
          {skewPct > 50 && skewPct < 80 && (
            <span>
              当前偏斜度（<strong>{`${skewPct}:${100 - skewPct}`}</strong>）介于均匀混合（<strong>62 次抢占</strong>）与原书 9:1→1:9 洪峰（<strong>286 请求排队、TTFT p95 = 258.9 s</strong>）之间；理想流体模型下当前理论排空时间为 <strong>{`${res.drainSec.toFixed(1)} s`}</strong>{res.overloaded ? '，已触发超线积压，真实引擎抢占与尾延迟会进一步放大。' : '，尚在硬件吞吐红线内，但真实 KV 池碎片仍可能引起局部抢占。'}
            </span>
          )}
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：流体队列 Q_{k+1} 与排空时间 T_drain"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="流体队列积压递推公式"
            tone="#7ab3f8"
            shapeTex={String.raw`\max(0,\cdot) = \text{积压不为负}`}
            tex={String.raw`\begin{aligned}
Q_{k+1} = \max\!\bigl(0,\; &Q_k + A_k \\
&- \mu_k \times \Delta t\bigr)
\end{aligned}`}
            summary="就像水池蓄水：下一刻剩多少活（Q_{k+1}），等于上一刻剩下的（Q_k）加上新来的（A_k），再减去这段时间干完的（μ_k × Δt）。如果干得比来的快，水池见底归零，多余算力也存不下来——所以外面包一层 max(0, ·)。"
            liveStrip={
              <span className="mono">
                {`第 2 分钟：max(0, 0 + ${res.aMin2.toFixed(1)}×60 − 5,591.33×60) = ${Math.round(res.backlog120).toLocaleString()} 步`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号和 + / − / max 含义" tag="符号含义" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>Q_k（当前积压）</div>第 k 个时间片结束时还排队没做完的解码步数。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>A_k（新到达工作量）</div>这一段时间新涌进系统的全部解码步数（用 <code>+</code> 加上）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>μ_k × Δt（最大消化量）</div>硬件每秒吞吐速率 × 时间长度（秒），用 <code>−</code> 减掉。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>max(0, ·)</div>队列最低只能是 0（不能出现“负排队”），代表闲时富余算力直接蒸发！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="洪峰结束时积压 Q(120s)" to="假设不再来新请求，还要多久消化完？">
            把总积压步数除以满载消化速率 μ，就得到排空时间。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="排空时间 T_drain"
            tone="#d4735e"
            shapeTex={String.raw`\text{步数} \div \text{步/秒} \to \text{秒}`}
            tex={String.raw`T_{\mathrm{drain}} = \frac{Q}{\mu}`}
            summary="除法就是“还有多少活 ÷ 每秒最多干多少 = 还要额外干多少秒”。"
            liveStrip={<span className="mono">{`${Math.round(res.backlog120).toLocaleString()} ÷ 5,591.33 = ${res.drainSec.toFixed(2)} 秒`}</span>}
          >
            <FormulaDetailFold title="符号含义与原书 9:1→1:9 算例核对" tag="符号 + 算例" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>Q（期末积压步数）</div>原书偏斜洪峰在第 120 秒末攒下约 <code>112,792</code> 个未消化解码步。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>μ（硬件满载吞吐）</div>双卡总处理率 <code>5,591.33 step/s</code>，相除得出 <code>20.17 秒</code>额外排空时间（真实引擎因抢占还会更久）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
