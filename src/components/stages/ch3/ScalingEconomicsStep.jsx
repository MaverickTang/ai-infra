import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  WORKLOAD_SUMMARY_TABLE,
  calcGpuCalendar,
  calcLifecycleBreakEven,
} from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function ScalingEconomicsStep({ onJumpChapter }) {
  const [extraTrainM, setExtraTrainM] = useState(4.0); // $M extra upfront training
  const [savePer1M, setSavePer1M] = useState(80); // $ saved per 1M calls
  const [totalCallsB, setTotalCallsB] = useState(100); // Billion calls
  const [gpuHoursM, setGpuHoursM] = useState(1.0); // 1M GPU hours
  const [numGpus, setNumGpus] = useState(1000);

  const lc = calcLifecycleBreakEven({ extraTrainM, savePer1MCalls: savePer1M, totalCallsB });
  const cal = calcGpuCalendar({ gpuHoursM, numGpus });

  // SVG line chart geometry (viewBox 0 0 740 220)
  const padL = 60;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const W = 740 - padL - padR;
  const H = 220 - padT - padB;
  const maxQ = 160; // billion calls
  const maxY = Math.max(lc.baseTrainA + (maxQ * lc.costA1M) / 1000, lc.baseTrainA + extraTrainM + (maxQ * lc.costB1M) / 1000, 10) * 1.08;
  const sx = (q) => padL + (q / maxQ) * W;
  const sy = (costM) => padT + H - (costM / maxY) * H;
  const qStarClamped = Math.min(maxQ, lc.qStarB);
  const yStar = lc.baseTrainA + (qStarClamped * lc.costA1M) / 1000;
  const endAY = sy(lc.baseTrainA + (maxQ * lc.costA1M) / 1000);
  const endBY = sy(lc.baseTrainA + extraTrainM + (maxQ * lc.costB1M) / 1000);
  const aIsHigherOnScreen = endAY <= endBY;
  const labelGap = Math.abs(endAY - endBY);
  const clampLabelY = (y) => Math.max(padT + 12, Math.min(220 - padB - 6, y));
  let labelAY = clampLabelY(aIsHigherOnScreen ? endAY - 8 : endAY + 14);
  let labelBY = clampLabelY(aIsHigherOnScreen ? endBY + 14 : endBY - 8);
  if (labelGap < 22) {
    if (aIsHigherOnScreen) {
      labelAY = clampLabelY(Math.min(labelAY, labelBY - 18));
      labelBY = clampLabelY(Math.max(labelBY, labelAY + 18));
    } else {
      labelBY = clampLabelY(Math.min(labelBY, labelAY - 18));
      labelAY = clampLabelY(Math.max(labelAY, labelBY + 18));
    }
  }

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          按经典 <strong>Chinchilla 缩放律</strong>（只追求训练最省钱，每 1 个参数配 20 个 Token），8B 模型训 0.16T 就该收手；可 Qwen3-8B 硬是猛训了 <strong>36T（超标 225 倍）</strong>——因为真正算的是“一次性训练 + 几百亿次推理”的全生命周期总账。
        </p>
        <div className="step-lead-meta">
          <span><code>Chinchilla（D/N ≈ 20）</code>= 假定模型只训不用时的理论最省比例</span>
          <span><code>GPU Hours</code>= 并行卡数 × 日历运行小时（如 1000 卡跑 41.7 天 ≈ 1M 卡时）</span>
        </div>
      </div>

      {/* Main Lab A: Lifecycle Cost Crossover SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">成本曲线 · 方案 A（大而浅训）vs 方案 B（小而猛训）全生命周期成本交叉图</div>

        <div className="stage-grid-3">
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`多烧训练费 ΔC₀：$${extraTrainM.toFixed(1)}M`}</span>
            <div className="ctrl-pills">
              {[2, 4, 6, 10].map((v) => (
                <button key={v} type="button" className={`seg-btn ${extraTrainM === v ? 'active' : ''}`} onClick={() => setExtraTrainM(v)}>
                  {`$${v}M`}
                </button>
              ))}
            </div>
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`每百万次省 Δc：$${savePer1M}`}</span>
            <div className="ctrl-pills">
              {[20, 50, 80, 110].map((v) => (
                <button key={v} type="button" className={`seg-btn ${savePer1M === v ? 'active' : ''}`} onClick={() => setSavePer1M(v)}>
                  {`$${v}`}
                </button>
              ))}
            </div>
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`累计调用 Q：${totalCallsB}B 次`}</span>
            <input type="range" min="10" max="160" step="10" value={totalCallsB} onChange={(e) => setTotalCallsB(Number(e.target.value))} />
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 220" width="100%" role="img" aria-label="训推全生命周期成本盈亏平衡交叉图">
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const valM = maxY * frac;
              const y = sy(valM);
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={740 - padR} y2={y} stroke="rgba(255,255,255,0.06)" />
                  <text x={padL - 8} y={y + 3.5} textAnchor="end" fill="#8c8a85" fontSize="10" fontFamily="var(--mono)">
                    {`$${valM.toFixed(0)}M`}
                  </text>
                </g>
              );
            })}
            {[0, 40, 80, 120, 160].map((q) => (
              <g key={q}>
                <line x1={sx(q)} y1={padT} x2={sx(q)} y2={220 - padB} stroke="rgba(255,255,255,0.06)" />
                <text x={sx(q)} y={220 - padB + 16} textAnchor="middle" fill="#8c8a85" fontSize="10" fontFamily="var(--mono)">{`${q}B`}</text>
              </g>
            ))}
            <line x1={padL} y1={padT} x2={padL} y2={220 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={220 - padB} x2={740 - padR} y2={220 - padB} stroke="rgba(255,255,255,0.28)" />

            {/* Scheme A line */}
            <line x1={sx(0)} y1={sy(lc.baseTrainA)} x2={sx(maxQ)} y2={endAY} stroke="#d4735e" strokeWidth="2.2" />
            <text x={sx(maxQ) - 4} y={labelAY} textAnchor="end" fill="#d4735e" fontSize="10.5" fontFamily="var(--mono)">
              方案 A（训练省，每次推理贵）
            </text>

            {/* Scheme B line */}
            <line x1={sx(0)} y1={sy(lc.baseTrainA + extraTrainM)} x2={sx(maxQ)} y2={endBY} stroke="#52d1a0" strokeWidth="2.2" />
            <text x={sx(maxQ) - 4} y={labelBY} textAnchor="end" fill="#52d1a0" fontSize="10.5" fontFamily="var(--mono)">
              方案 B（小而猛训，每次推理省）
            </text>

            {/* Crossover Q* */}
            {lc.qStarB <= maxQ && (
              <g>
                <line x1={sx(qStarClamped)} y1={sy(yStar)} x2={sx(qStarClamped)} y2={220 - padB} stroke="#eab354" strokeDasharray="4 4" />
                <circle cx={sx(qStarClamped)} cy={sy(yStar)} r="5.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />
                <rect x={Math.max(padL + 6, Math.min(740 - padR - 118, sx(qStarClamped) - 56))} y={220 - padB - 24} width="112" height="19" rx="2" fill="#0b0b0c" stroke="rgba(234,179,84,0.5)" />
                <text x={Math.max(padL + 62, Math.min(740 - padR - 62, sx(qStarClamped)))} y={220 - padB - 11} textAnchor="middle" fill="#eab354" fontSize="10" fontFamily="var(--mono)">
                  {`拐点 Q*=${lc.qStarB.toFixed(1)}B`}
                </text>
              </g>
            )}

            {/* Current Q marker */}
            <line x1={sx(totalCallsB)} y1={padT} x2={sx(totalCallsB)} y2={220 - padB} stroke="rgba(242,239,233,0.35)" strokeDasharray="2 3" />
            <text x={padL + W / 2} y={213} textAnchor="middle" fill="#a19f9a" fontSize="10.5">累计推理调用次数 Q（十亿次）</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">盈亏平衡调用量 Q*</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${lc.qStarB.toFixed(1)}B 次`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`方案 A 总账（Q=${totalCallsB}B）`}</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`$${lc.totalAM.toFixed(2)}M`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`方案 B 总账（Q=${totalCallsB}B）`}</div>
            <div className="vlm-kpi-val" style={{ color: lc.bWins ? '#63d48c' : '#a19f9a' }}>{`$${lc.totalBM.toFixed(2)}M`}</div>
          </div>
        </div>
      </div>

      {/* GPU Hours <-> Calendar Days */}
      <div className="panel-box">
        <div className="mono panel-kicker">小工具 · GPU 小时（GPU Hours）与日历天数换算</div>
        <div className="stage-grid-2">
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`总算力预算：${gpuHoursM.toFixed(1)}M GPU 小时`}</span>
            <div className="ctrl-pills">
              {[0.4, 1.0, 2.0, 5.0].map((v) => (
                <button key={v} type="button" className={`seg-btn ${Math.abs(gpuHoursM - v) < 0.01 ? 'active' : ''}`} onClick={() => setGpuHoursM(v)}>
                  {`${v}M`}
                </button>
              ))}
            </div>
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`并行卡数 n_GPU：${numGpus} 张`}</span>
            <div className="ctrl-pills">
              {[256, 1000, 2000, 4000].map((v) => (
                <button key={v} type="button" className={`seg-btn ${numGpus === v ? 'active' : ''}`} onClick={() => setNumGpus(v)}>
                  {`${v}`}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#7ab3f8' }}>{`${(gpuHoursM * 1e6).toLocaleString()} 小时 ÷ ${numGpus} 张卡 = ${cal.hours.toFixed(0)} 小时 ≈ ${cal.days.toFixed(1)} 天`}</strong>
          <span style={{ color: 'var(--ink-muted)' }}>{'（按 BF16 稠密峰值比 989.4 ÷ 312.0，1 个 H100 小时 ≈ 3.17 个 A100 小时）'}</span>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：全生命周期 C_life 与回本点 Q*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="全生命周期总成本方程"
            tone="#52d1a0"
            shapeTex={String.raw`\text{一次费} + \text{长期费}`}
            tex={String.raw`C_{\mathrm{life}} = C_0 + Q \times \bar{c}`}
            summary="训练费 C_0 只付一次；上线后每次调用付单价 c̄，调用 Q 次就乘 Q，两项相加才是公司真正掏的钱！"
            liveStrip={<span className="mono">{`方案 B：$${(lc.baseTrainA + extraTrainM).toFixed(1)}M + ${totalCallsB}B × ($${lc.costB1M}/M) = $${lc.totalBM.toFixed(2)}M`}</span>}
          >
            <FormulaDetailFold title="每个符号含义（固定成本 vs 可变成本）" tag="符号含义" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>C₀（一次性训练费）</div>类似开店装修费：只花一次，上线后不会随调用次数再涨。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Q × c̄（累计推理费）</div>调用量 <code>Q</code> 乘单次成本 <code>c̄</code>：只要产品够火，这一项很快就会远远甩开训练费！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="对比两套方案总账" to="什么时候小模型多花的训练费能回本？">
            令方案 A 和方案 B 总成本相等，就能解出盈亏平衡调用量 Q*。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="盈亏平衡调用量 Q*"
            tone="#eab354"
            shapeTex={String.raw`Q > Q_* \Rightarrow \text{小模型更省}`}
            tex={String.raw`Q_* = \frac{\Delta C_0}{\Delta c}`}
            summary="分子 ΔC_0 是小模型训练时多烧的那笔钱，分母 Δc 是每次推理省下的钱；一除就是“得被调用多少次才能把多烧的训练费赚回来”！"
            liveStrip={<span className="mono">{`$${extraTrainM.toFixed(1)}M ÷ ($${savePer1M}/1M) = ${lc.qStarB.toFixed(1)}B 次调用`}</span>}
          >
            <FormulaDetailFold title="每个符号和 ÷ 含义" tag="符号含义" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>ΔC_0（多花的一次性训练费）</div>比如小模型为了追平大模型能力多喂了几十万亿 Token。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Δc（单次调用省下的推理费）</div>小模型每次少搬很多权重，日积月累单价更低。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Part 1 Finale Ledger */}
      <MathDeepDive
        defaultOpen
        badge="第一幕收官总账"
        title="五类 AI 负载全景对照表（文本 / Agent / 多模态 / 训练 / RL）"
      >
        <div className="attn-matrix-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>负载类型</th>
                <th>执行形态</th>
                <th>核心瓶颈</th>
                <th>状态生命周期</th>
                <th>关键指标</th>
                <th>典型数字</th>
              </tr>
            </thead>
            <tbody>
              {WORKLOAD_SUMMARY_TABLE.map((row) => (
                <tr key={row.kind}>
                  <td><strong>{row.kind}</strong></td>
                  <td>{row.pattern}</td>
                  <td>{row.bottleneck}</td>
                  <td>{row.stateLife}</td>
                  <td className="mono" style={{ color: '#4fd1c5' }}>{row.keyMetric}</td>
                  <td className="mono">{row.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="panel-desc-sm" style={{ marginBottom: 12 }}>
          恭喜！到这里你已经走完<strong>第一幕（第 1～3 章 · 模型与负载）</strong>，手里握着一套完整的需求算账透视眼。下一幕我们钻进<strong>芯片硬件与集群</strong>，看看工程师怎么从物理层扛住这些恐怖的搬运与算力需求！
        </p>
        <button type="button" className="ctrl-btn primary" onClick={() => onJumpChapter?.('ch4')}>
          进入第二幕：第 4 章 · 加速器架构 <ArrowRight size={14} />
        </button>
      </MathDeepDive>
    </div>
  );
}
