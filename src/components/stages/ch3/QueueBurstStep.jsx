import { useState } from 'react';
import { calcFluidQueue } from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function QueueBurstStep() {
  const [skewPct, setSkewPct] = useState(90); // 50 = uniform 50:50, 90 = book 9:1 -> 1:9
  const res = calcFluidQueue({ skewPct });

  // SVG bar chart geometry (viewBox 0 0 740 218)
  const padL = 62;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const plotW = 740 - padL - padR;
  const plotH = 218 - padT - padB;
  const yMax = 8500;
  const sy = (val) => padT + plotH - (Math.min(val, yMax) / yMax) * plotH;
  const barH = (val) => Math.max(0, (Math.min(val, yMax) / yMax) * plotH);

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={1} />

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 为什么要加“时间轴”？</strong>
          前两章算的是静止拍照片。可线上用户不会整齐排队——同样每秒平均 4 个请求，<strong>扎堆涌进来</strong>和<strong>均匀进来</strong>，体验能差出天壤之别！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 怎么科学衡量快不快？</strong>
          盯三个数：<strong>TTFT</strong>（多久蹦第 1 个字，含排队！）、<strong>TPOT</strong>（之后每字隔多久）、以及最关键的 <strong>p95</strong>（最倒霉那 5% 人的等待，避免平均值骗人）。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 为什么平均够用仍堵车？</strong>
          因为<strong>闲时的空闲算力存不进银行！</strong>第 1 分钟富余的算力直接蒸发，第 2 分钟洪峰超线时只能排起长队。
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

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 218" width="100%" role="img" aria-label="两分钟到达速率与硬件处理能力对比柱状图">
            {[0, 2000, 4000, 6000, 8000].map((tick) => (
              <g key={tick}>
                <line x1={padL} y1={sy(tick)} x2={740 - padR} y2={sy(tick)} stroke="rgba(255,255,255,0.06)" />
                <text x={padL - 8} y={sy(tick) + 4} textAnchor="end" fill="#8c8a85" fontSize="10" fontFamily="var(--mono)">
                  {tick}
                </text>
              </g>
            ))}

            {/* Minute 1 Bar */}
            <rect x={padL + 90} y={sy(res.aMin1)} width={136} height={barH(res.aMin1)} fill="rgba(122,179,248,0.34)" stroke="#7ab3f8" strokeWidth="1.4" />
            <text x={padL + 158} y={sy(res.aMin1) - 7} textAnchor="middle" fill="#7ab3f8" fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {`${res.aMin1.toFixed(0)} step/s`}
            </text>
            <text x={padL + 158} y={218 - 20} textAnchor="middle" fill="#a19f9a" fontSize="11">第 1 分钟（0–60 s）</text>
            <text x={padL + 158} y={218 - 6} textAnchor="middle" fill="#6c6a66" fontSize="9.8">{`长输入 ${skewPct}% · 算力富余`}</text>

            {/* Minute 2 Bar */}
            <rect
              x={padL + 360}
              y={sy(res.aMin2)}
              width={136}
              height={barH(res.aMin2)}
              fill={res.overloaded ? 'rgba(212,115,94,0.38)' : 'rgba(82,209,160,0.3)'}
              stroke={res.overloaded ? '#d4735e' : '#52d1a0'}
              strokeWidth="1.4"
            />
            <text x={padL + 428} y={sy(res.aMin2) - 7} textAnchor="middle" fill={res.overloaded ? '#d4735e' : '#52d1a0'} fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {`${res.aMin2.toFixed(0)} step/s`}
            </text>
            <text x={padL + 428} y={218 - 20} textAnchor="middle" fill="#a19f9a" fontSize="11">第 2 分钟（60–120 s）</text>
            <text x={padL + 428} y={218 - 6} textAnchor="middle" fill={res.overloaded ? '#d4735e' : '#52d1a0'} fontSize="9.8">
              {res.overloaded ? `长输出 ${skewPct}% · 爆线积压！` : `长输出 ${skewPct}% · 顺利消化`}
            </text>

            {/* Capacity line μ */}
            <line x1={padL} y1={sy(res.mu)} x2={740 - padR} y2={sy(res.mu)} stroke="#eab354" strokeWidth="1.8" strokeDasharray="6 4" />
            <rect x={740 - padR - 178} y={sy(res.mu) - 23} width="174" height="19" rx="2" fill="#0b0b0c" stroke="rgba(234,179,84,0.5)" />
            <text x={740 - padR - 91} y={sy(res.mu) - 10} textAnchor="middle" fill="#eab354" fontSize="10" fontFamily="var(--mono)">
              {`硬件上限 μ = 5,591 step/s`}
            </text>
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
          <strong style={{ color: res.overloaded ? '#d4735e' : '#63d48c' }}>真实引擎回放更残酷（vLLM 0.17.0, 24 GiB KV 池）：</strong>
          <span>
            流体模型还只是理想下界！真跑在显卡上时，均匀混合会触发 <strong>62 次抢占（Preemption）</strong>（把正在生成的请求临时踢出显存重算 Prefill）；
            9:1→1:9 洪峰下等待队列飙到 <strong>286 个请求</strong>，<strong>TTFT p95 高达 258.9 秒</strong>（超过 4 分钟才看到第 1 个字）！
          </span>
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
            tex={String.raw`Q_{k+1} = \max\!\bigl(0,\; Q_k + A_k - \mu_k \times \Delta t\bigr)`}
            summary="就像水池蓄水：下一刻剩多少活（Q_{k+1}），等于上一刻剩下的（Q_k）加上新来的（A_k），再减去这段时间干完的（μ_k × Δt）。如果干得比来的快，水池见底归零，多余算力也存不下来——所以外面包一层 max(0, ·)。"
            liveStrip={
              <span className="mono">
                {`第 2 分钟：max(0, 0 + ${res.aMin2.toFixed(1)}×60 − 5,591.33×60) = ${Math.round(res.backlog120).toLocaleString()} 步`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号和 + / − / max 含义" tag="符号含义" tone="#7ab3f8" defaultOpen>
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
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
