import { useState } from 'react';
import {
  calcModelRouting,
  calcPrefix10Rounds,
  calcPurchaseBreakeven,
  calcThinkingCost,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function ModelRoutingPurchaseStep() {
  const [thinkTok, setThinkTok] = useState(100);
  const [retryRate, setRetryRate] = useState(0);
  const [hitPct, setHitPct] = useState(85);
  const [tasksM, setTasksM] = useState(2.41);

  const th = calcThinkingCost({ thinkTok, retryRate });
  const pf = calcPrefix10Rounds({ rounds: 10 });
  const rt = calcModelRouting({ hitPct });
  const pur = calcPurchaseBreakeven({ tasksM });

  // SVG Haiku A vs Sonnet B cost curve vs hit rate h (0 -> 100%)
  const padL = 56;
  const padR = 24;
  const padT = 32;
  const padB = 36;
  const W = 740 - padL - padR;
  const H = 200 - padT - padB;
  const sx = (h) => padL + (h / 100) * W;
  const sy = (c) => padT + H - (Math.min(0.05, c) / 0.05) * H;
  const cB0 = calcModelRouting({ hitPct: 0 }).cB;
  const cB100 = calcModelRouting({ hitPct: 100 }).cB;

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          选模型与买算力不能只盯“每百万 token 单价”：输入 10K 占了账单大头，把思考砍到 1/10 只省 <strong>28.1%</strong>（触发重试还倒亏）；贵 2 倍的 Sonnet 5 因成功率高（<code>98% vs 80%</code>），只要前缀缓存命中率过了 <strong>79.5%</strong> 就反而更便宜，月任务量冲过 <strong>241 万项</strong>再考虑买预留 4×B200。
        </p>
        <div className="step-lead-meta">
          <span><code>Prefix Cache</code>（前缀缓存：多轮复用已算过的系统提示与历史 token）</span>
          <span><code>Serverless API</code>（按实际调用量计费的托管接口）</span>
          <span><code>Effective Cost</code>（每成功交付任务均价 = 总账单 ÷ 成功数）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：为何贵 2 倍的模型反而更省钱？</strong>
          <p>单价看的是“调用一次多少钱”，业务账单看的是“<strong>办成一件事多少钱</strong>”。如果便宜模型失败率高（20%），失败那次烧掉的 token 全是沉没成本，还得重新跑一遍；更别提多轮 Agent 每次都重喂长上下文，开启前缀缓存后输入成本骤降，高成功率模型很快就反超。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>先用<strong>前缀缓存</strong>砍掉重复读长文的 80%+ 费用，再把<strong>思考长度</strong>与<strong>重试率</strong>一起放进等效成本评估；至于买预留 GPU 还是调按量 API，本质上是固定月租 vs 变动单价的盈亏平衡——当月产能利用率低于 <code>78.6%</code> 时，按量弹性反而更划算。</p>
        </div>
      </div>

      {/* Lab A: Thinking & Prefix Cache */}
      <div className="panel-box">
        <div className="mono panel-kicker">成本拆解 · 思考预算压缩（例 11-5） & 10 轮前缀缓存账本（例 11-6）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${thinkTok === 1000 && retryRate === 0 ? 'active' : ''}`} onClick={() => { setThinkTok(1000); setRetryRate(0); }}>
            思考 1,000 tok (0.032)
          </button>
          <button type="button" className={`seg-btn ${thinkTok === 100 && retryRate === 0 ? 'active' : ''}`} onClick={() => { setThinkTok(100); setRetryRate(0); }}>
            思考 100 tok (0.023, -28.1%)
          </button>
          <button type="button" className={`seg-btn ${thinkTok === 100 && retryRate === 0.3 ? 'active' : ''}`} onClick={() => { setThinkTok(100); setRetryRate(0.3); }}>
            思考 100 + 30% 重试 (倒亏!)
          </button>
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单次等效成本</div>
            <div className="vlm-kpi-val" style={{ color: th.effUsd <= 0.032 ? '#63d48c' : '#d4735e' }}>{`${th.effUsd.toFixed(4)} 美元`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对 1,000 tok 节省</div>
            <div className="vlm-kpi-val" style={{ color: th.saveVs1000Pct >= 0 ? '#52d1a0' : '#d4735e' }}>{`${th.saveVs1000Pct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">10 轮无缓存 / 有缓存</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354', fontSize: '0.9rem' }}>{`${pf.noCacheUsd.toFixed(2)} → ${pf.withCacheUsd.toFixed(4)}`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">10 轮前缀缓存净省</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${pf.savePct.toFixed(1)}%`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Model Routing SVG & Purchase Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 例 11-7 模型路由双交点（79.5% 成本 / 91.8% 期限） & 预留 vs 按量交点</div>
        <div className="vlm-slider-row">
          <span className="mono">{`Sonnet 5 前缀命中率 h = ${hitPct}% → 更省：${rt.cheaper} · 6s 按时率：${rt.onTimeBPct.toFixed(1)}% ${rt.meets90 ? '✓' : '✗'}`}</span>
          <input type="range" min="0" max="100" step="1" value={hitPct} onChange={(e) => setHitPct(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 200" width="100%" role="img" aria-label="Haiku 4.5与Sonnet 5成功任务平均成本随缓存命中率变化曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#eab354" />
              <text x={padL + 16} y="12" fill="#eab354">Haiku A (0.0161 美元)</text>
              <rect x={padL + 170} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 186} y="12" fill="#52d1a0">Sonnet B (随 h 下降)</text>
              <line x1={padL + 340} y1="9" x2={padL + 356} y2="9" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x={padL + 361} y="12" fill="#d4735e">90% 期限门槛 91.8%</text>
            </g>

            {[0, 0.01, 0.02, 0.03, 0.04, 0.05].map((v) => (
              <g key={v}>
                <line x1={padL} y1={sy(v)} x2={740 - padR} y2={sy(v)} stroke="rgba(255,255,255,0.08)" />
                <text x={padL - 8} y={sy(v) + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${v.toFixed(2)}`}</text>
              </g>
            ))}
            {[0, 25, 50, 79.5, 91.8, 100].map((hv) => (
              <text key={hv} x={sx(hv)} y={200 - padB + 14} textAnchor="middle" fill={hv === 91.8 ? '#d4735e' : hv === 79.5 ? '#eab354' : '#8c8a85'} fontSize="9" fontFamily="var(--mono)">
                {`${hv}%`}
              </text>
            ))}

            <line x1={padL} y1={sy(rt.cA)} x2={740 - padR} y2={sy(rt.cA)} stroke="#eab354" strokeWidth="2.2" />
            <line x1={sx(0)} y1={sy(cB0)} x2={sx(100)} y2={sy(cB100)} stroke="#52d1a0" strokeWidth="2.4" />
            <line x1={sx(91.8)} y1={padT} x2={sx(91.8)} y2={200 - padB} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.4" />
            <circle cx={sx(hitPct)} cy={sy(rt.cB)} r="5.5" fill="#7ab3f8" stroke="#0b0b0c" strokeWidth="1.5" />

            <text x={padL + W / 2} y={194} textAnchor="middle" fill="#a19f9a" fontSize="10">Sonnet 5 前缀缓存命中率 h (%) · 纵轴为每成功任务成本（美元）</text>
          </svg>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 12 }}>
          <span className="mono">{`月提交任务量：${tasksM.toFixed(2)}M 项（上限 3.07M · 交点 ${pur.crossTasksM.toFixed(2)}M / 利用率 ${pur.crossUtilPct.toFixed(1)}%）→ 更省：${pur.winner}`}</span>
          <input type="range" min="0.5" max="3.07" step="0.05" value={tasksM} onChange={(e) => setTasksM(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">预留 4×B200 月租</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${pur.fixedUsd.toFixed(0)} 美元`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">按量 Serverless 账单</div>
            <div className="vlm-kpi-val" style={{ color: pur.serverlessUsd > pur.fixedUsd ? '#d4735e' : '#63d48c' }}>{`${pur.serverlessUsd.toFixed(0)} 美元`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：缓存盈亏与采购交点">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="分项计费与成功成本"
            tone="#52d1a0"
            shapeTex={String.raw`h^* = 79.5\%`}
            tex={String.raw`C_B(h) = \frac{0.0088h + 0.0430(1-h)}{0.98}`}
            summary="别只比每百万 token 单价！把思考长度、缓存命中率与任务通过率全放进分子分母，贵 2 倍的模型反而先赢。"
          >
            <FormulaDetailFold title="符号逐项拆解：分子与分母分别怎么得出？" tag="计费拆账" tone="#52d1a0" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>0.0088h</code> 与 <code>0.0430(1 − h)</code></strong>：命中前缀缓存（概率 <code>h</code>）时输入按低价计费，单次约 <code>$0.0088</code>；未命中（概率 <code>1 − h</code>）需全价计算，约 <code>$0.0430</code>。<strong>相加</strong>得出单次调用期望花销。</li>
                <li><strong>分母 <code>0.98</code>（成功率）</strong>：因为每 100 次调用只有 98 次真正完成任务（对比 Haiku 只有 <code>0.80</code>），把失败调用的沉没成本均匀摊进每一次成功交付，得到真实“每成功任务成本”。</li>
                <li><strong>双门槛</strong>：成本打平需要 <code>h ≥ 79.5%</code>，但要满足 6s 按时率 ≥ 90%，缓存命中率还要进一步压到 <code>91.8%</code> 以上。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            选好模型后，接下来看月任务量能否喂饱预留 GPU 的固定月租。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="自建预留 vs 按量 API 交点"
            tone="#b497f8"
            shapeTex={String.raw`2.41\text{M 项/月}`}
            tex={String.raw`F + Nv < Nc \implies N > \frac{F}{c - v}`}
            summary="当预留新增边际成本 v=0 时，交点利用率恰好等于预留单价 ÷ 按量单价（6.79 / 8.64 = 78.6%）！"
          >
            <FormulaDetailFold title="符号逐项拆解：为何利用率比值恰好等于单价之比？" tag="采购直觉" tone="#b497f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>F + Nv &lt; Nc</code></strong>：左端是自建/预留总价（固定月租 <code>F</code> + 每单边际成本 <code>v × N</code>）；右端是全按量调用总价（单价 <code>c × N</code>）。</li>
                <li><strong>移项得 <code>N &gt; F / (c − v)</code></strong>：每单比按量便宜的差额 <code>c − v</code> 累积到足够覆盖固定月租 <code>F</code>，买预留才开始赚钱。</li>
                <li><strong>特殊情形 <code>v = 0</code></strong>：把月产能上限 <code>N_max</code> 除到左边，交点利用率 <code>N* / N_max = (F / N_max) / c</code>——正好等于“满载预留单价 ÷ 按量单价 = <code>78.6%</code>”。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
