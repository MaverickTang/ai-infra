import { useState } from 'react';
import { JEV_BENCHMARK, calcAgentPath, calcSuccessCost } from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function AgentWorkloadStep() {
  const [tA, setTA] = useState(6);
  const [tB, setTB] = useState(10);
  const [kvGiB, setKvGiB] = useState(1);

  const [priceScale, setPriceScale] = useState(0.1);
  const [tokenScale, setTokenScale] = useState(20);
  const [pOld, setPOld] = useState(0.5);
  const [pNew, setPNew] = useState(0.8);

  const path = calcAgentPath({ tInf1: 2, tA, tB, tInf2: 3, kvGiB });
  const sc = calcSuccessCost({ priceScale, tokenScale, pOld, pNew });
  const maxT = Math.max(path.tSerial, 1);

  // SVG Area Gantt geometry (viewBox 0 0 740 198)
  const gx0 = 96;
  const gxEnd = 616;
  const gw = gxEnd - gx0; // 520
  const tx = (t) => gx0 + (t / maxT) * gw;
  const barH = 12 + kvGiB * 5.2; // 1 GiB -> 17.2px, 8 GiB -> 53.6px
  const baseS = 84;
  const baseP = 162;
  const yS = baseS - barH;
  const yP = baseP - barH;
  const savedArea = path.areaSerial - path.areaParallel;
  const xInf1End = tx(2);
  const xAEnd = tx(2 + tA);
  const xBEnd = tx(2 + tA + tB);
  const xSFull = tx(path.tSerial);
  const xWaitPEnd = tx(2 + path.waitParallel);
  const xPFull = tx(path.tParallel);
  const savedBoxW = Math.max(0, xSFull - xPFull);

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#4fd1c5' }}>
        <p>
          进入多轮 Agent 场景后，成本不再只看 GPU 算了几毫秒：前缀缓存一字不改才能复用，工具等待那 10 秒 KV 仍霸着显存收“占坑费”，而且单价越便宜人们越爱放开长思考与重试——真正要盯的是<strong>每个成功任务的真实成本 <code>c ÷ p</code></strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>GiB·s（显存面积）</code>= 占用显存 × 占用秒数</span>
          <span><code>Jevons 悖论（杰文斯悖论）</code>= 东西变便宜后用得更猛，总花销不降反升</span>
        </div>
      </div>

      {/* Lab A: Serial vs Parallel Critical Path Gantt */}
      <div className="panel-box">
        <div className="mono panel-kicker">关键路径 · Agent 调用两个工具：串行 vs 并行 & 占坑面积</div>
        <div className="stage-grid-3">
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`工具 A 耗时：${tA} s`}</span>
            <div className="ctrl-pills">
              {[2, 6, 10, 15].map((v) => (
                <button key={v} type="button" className={`seg-btn ${tA === v ? 'active' : ''}`} onClick={() => setTA(v)}>
                  {`${v}s`}
                </button>
              ))}
            </div>
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`工具 B 耗时：${tB} s`}</span>
            <input type="range" min="1" max="15" step="1" value={tB} onChange={(e) => setTB(Number(e.target.value))} />
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`会话 KV：${kvGiB} GiB`}</span>
            <div className="ctrl-pills">
              {[1, 2, 4, 8].map((v) => (
                <button key={v} type="button" className={`seg-btn ${kvGiB === v ? 'active' : ''}`} onClick={() => setKvGiB(v)}>
                  {`${v}G`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 198" width="100%" role="img" aria-label="串行与并行 Agent 工具调用的 KV 显存面积甘特图">
            <defs>
              <pattern id="ch3-ag-saved" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(99,212,140,0.34)" strokeWidth="2" />
              </pattern>
            </defs>

            {/* Left Y-axis KV height ruler */}
            <text x="12" y="16" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">{`纵轴高度 = KV 占用（1..8 GiB，当前 ${kvGiB} GiB）`}</text>
            <text x="626" y="16" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">等待面积 = GiB×s</text>

            {/* Serial swimlane */}
            <line x1={gx0} y1={baseS} x2={gxEnd} y2={baseS} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <line x1={gx0} y1={baseS - 54} x2={gxEnd} y2={baseS - 54} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1={gx0} y1={baseS - 33} x2={gxEnd} y2={baseS - 33} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
            <text x="88" y={baseS - 50} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">8G</text>
            <text x="88" y={baseS - 29} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">4G</text>
            <text x="88" y={baseS} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">0</text>
            <text x="12" y={baseS - barH / 2 + 2} fill="#f2efe9" fontSize="10" fontWeight="600">串行</text>
            <text x="12" y={baseS - barH / 2 + 14} fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">{`${path.tSerial} s`}</text>

            {/* Serial blocks */}
            <rect x={gx0} y={yS} width={Math.max(2, xInf1End - gx0)} height={barH} fill="rgba(122,179,248,0.42)" stroke="#7ab3f8" strokeWidth="1" />
            <rect x={xInf1End} y={yS} width={Math.max(2, xAEnd - xInf1End)} height={barH} fill="rgba(234,179,84,0.48)" stroke="#eab354" strokeWidth="1.2" />
            <rect x={xAEnd} y={yS} width={Math.max(2, xBEnd - xAEnd)} height={barH} fill="rgba(212,115,94,0.52)" stroke="#d4735e" strokeWidth="1.2" />
            <rect x={xBEnd} y={yS} width={Math.max(2, xSFull - xBEnd)} height={barH} fill="rgba(82,209,160,0.42)" stroke="#52d1a0" strokeWidth="1" />

            {xInf1End - gx0 >= 24 && (
              <text x={(gx0 + xInf1End) / 2} y={yS + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">推1</text>
            )}
            {xAEnd - xInf1End >= 34 && (
              <text x={(xInf1End + xAEnd) / 2} y={yS + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">{`A:${tA}s`}</text>
            )}
            {xBEnd - xAEnd >= 34 && (
              <text x={(xAEnd + xBEnd) / 2} y={yS + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">{`B:${tB}s`}</text>
            )}
            {xSFull - xBEnd >= 24 && (
              <text x={(xBEnd + xSFull) / 2} y={yS + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">推2</text>
            )}

            {/* Serial readout */}
            <text x="626" y={baseS - 18} fill="#d4735e" fontSize="10.2" fontFamily="var(--mono)" fontWeight="700">{`${path.areaSerial} GiB·s`}</text>
            <text x="626" y={baseS - 4} fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">{`等 ${path.waitSerial}s × ${kvGiB}G`}</text>

            {/* Parallel swimlane */}
            <line x1={gx0} y1={baseP} x2={gxEnd} y2={baseP} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <line x1={gx0} y1={baseP - 54} x2={gxEnd} y2={baseP - 54} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1={gx0} y1={baseP - 33} x2={gxEnd} y2={baseP - 33} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
            <text x="88" y={baseP - 50} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">8G</text>
            <text x="88" y={baseP - 29} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">4G</text>
            <text x="88" y={baseP} textAnchor="end" fill="#6c6a66" fontSize="8.2" fontFamily="var(--mono)">0</text>
            <text x="12" y={baseP - barH / 2 + 2} fill="#f2efe9" fontSize="10" fontWeight="600">并行</text>
            <text x="12" y={baseP - barH / 2 + 14} fill="#63d48c" fontSize="8.8" fontFamily="var(--mono)">{`${path.tParallel} s`}</text>

            {/* Parallel blocks */}
            <rect x={gx0} y={yP} width={Math.max(2, xInf1End - gx0)} height={barH} fill="rgba(122,179,248,0.42)" stroke="#7ab3f8" strokeWidth="1" />
            <rect x={xInf1End} y={yP} width={Math.max(2, xWaitPEnd - xInf1End)} height={barH} fill="rgba(79,209,197,0.46)" stroke="#4fd1c5" strokeWidth="1.2" />
            <rect x={xWaitPEnd} y={yP} width={Math.max(2, xPFull - xWaitPEnd)} height={barH} fill="rgba(82,209,160,0.42)" stroke="#52d1a0" strokeWidth="1" />

            {xInf1End - gx0 >= 24 && (
              <text x={(gx0 + xInf1End) / 2} y={yP + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">推1</text>
            )}
            {xWaitPEnd - xInf1End >= 64 && (
              <text x={(xInf1End + xWaitPEnd) / 2} y={yP + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="9.1" fontFamily="var(--mono)" fontWeight="600">
                {`max(${tA},${tB})=${path.waitParallel}s`}
              </text>
            )}
            {xWaitPEnd - xInf1End < 64 && xWaitPEnd - xInf1End >= 28 && (
              <text x={(xInf1End + xWaitPEnd) / 2} y={yP + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                {`${path.waitParallel}s`}
              </text>
            )}
            {xPFull - xWaitPEnd >= 24 && (
              <text x={(xWaitPEnd + xPFull) / 2} y={yP + barH / 2 + 3.2} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">推2</text>
            )}

            {/* Saved wait area dashed box */}
            {savedBoxW > 2 && (
              <g>
                <rect
                  x={xPFull}
                  y={yP}
                  width={savedBoxW}
                  height={barH}
                  fill="url(#ch3-ag-saved)"
                  stroke="#63d48c"
                  strokeWidth="1.3"
                  strokeDasharray="5 3"
                />
                {savedBoxW >= 82 ? (
                  <text x={xPFull + savedBoxW / 2} y={yP + barH / 2 + 3.2} textAnchor="middle" fill="#63d48c" fontSize="9.0" fontFamily="var(--mono)" fontWeight="600">
                    {`省 ${savedArea} GiB·s`}
                  </text>
                ) : (
                  <text x={xPFull + savedBoxW / 2} y={yP - 5} textAnchor="middle" fill="#63d48c" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                    {`省 ${savedArea} GiB·s`}
                  </text>
                )}
              </g>
            )}

            {/* Parallel readout */}
            <text x="626" y={baseP - 18} fill="#63d48c" fontSize="10.2" fontFamily="var(--mono)" fontWeight="700">{`${path.areaParallel} GiB·s`}</text>
            <text x="626" y={baseP - 4} fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">{`等 ${path.waitParallel}s × ${kvGiB}G`}</text>

            {/* Time Axis */}
            <line x1={gx0} y1={174} x2={gxEnd} y2={174} stroke="rgba(255,255,255,0.16)" />
            <text x={gx0} y={189} textAnchor="middle" fill="#a19f9a" fontSize="9.2" fontFamily="var(--mono)">0 s</text>
            <line x1={xPFull} y1={171} x2={xPFull} y2={177} stroke="#63d48c" />
            <text
              x={xPFull}
              y={189}
              textAnchor={xSFull - xPFull < 58 ? 'end' : 'middle'}
              fill="#63d48c"
              fontSize="9.0"
              fontFamily="var(--mono)"
            >
              {`并行 ${path.tParallel}s`}
            </text>
            <line x1={xSFull} y1={171} x2={xSFull} y2={177} stroke="#d4735e" />
            <text x={xSFull} y={189} textAnchor="middle" fill="#d4735e" fontSize="9.0" fontFamily="var(--mono)">
              {`串行 ${path.tSerial}s`}
            </text>
          </svg>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#63d48c' }}>收益：</strong>
          <span>
            只要工具 A 和 B 互不依赖、一次同时发起，关键路径立省 <strong>{`${path.savedSec} 秒`}</strong>，工具等待期间的 KV 显存占坑面积直接省下 <strong>{`${path.savedAreaPct.toFixed(1)}%`}</strong>！
          </span>
        </div>
      </div>

      {/* Lab B: Jevons Paradox + Jev No-Decode Miracle */}
      <div className="stage-grid-2">
        <div className="panel-box">
          <div className="mono panel-kicker">成本悖论 · Jevons 悖论（单价跌了却用得更猛）：跌 10 倍反而贵 25%？</div>
          <div className="vlm-slider-row">
            <span className="mono">{`单价倍率：${priceScale}×`}</span>
            <input type="range" min="0.1" max="1" step="0.1" value={priceScale} onChange={(e) => setPriceScale(Number(e.target.value))} />
          </div>
          <div className="sub-toolbar" style={{ marginTop: 8, marginBottom: 4 }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>膨胀：</span>
            {[1, 5, 20, 40].map((v) => (
              <button key={v} type="button" className={`seg-btn ${tokenScale === v ? 'active' : ''}`} onClick={() => setTokenScale(v)}>
                {`${v}×`}
              </button>
            ))}
          </div>
          <div className="sub-toolbar" style={{ marginTop: 4, marginBottom: 4 }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>{`成功率 ${Math.round(pOld * 100)}%→`}</span>
            {[0.6, 0.8, 0.9, 1.0].map((v) => (
              <button key={v} type="button" className={`seg-btn ${Math.abs(pNew - v) < 0.01 ? 'active' : ''}`} onClick={() => setPNew(v)}>
                {`${Math.round(v * 100)}%`}
              </button>
            ))}
          </div>
          <div className="lens-explain" style={{ marginTop: 10 }}>
            <strong style={{ color: sc.cheaper ? '#63d48c' : '#d4735e' }}>
              {`单次成本 ${sc.attemptCostRatio.toFixed(2)}× ÷ 成功率提升 ${sc.successRatio.toFixed(2)}× = ${sc.effectiveCostRatio.toFixed(2)}×`}
            </strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
              {sc.cheaper ? '✓ 划算！成功率涨得比花钱快。' : `✗ 反而贵了 ${((sc.effectiveCostRatio - 1) * 100).toFixed(0)}%！单价便宜被长思考/重试吃光了。`}
            </div>
          </div>
        </div>

        <div className="panel-box">
          <div className="mono panel-kicker">原书案例 · Jev「不解码」合规审查为什么快 75 倍？</div>
          <div className="race-bars" style={{ marginTop: 8 }}>
            <div className="race-row" style={{ gridTemplateColumns: '94px minmax(0,1fr) 74px' }}>
              <span className="mono race-label">普通自回归</span>
              <div className="race-track"><div className="race-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
              <span className="mono race-val" style={{ color: '#d4735e' }}>{`${JEV_BENCHMARK.llmSec.toFixed(2)} s`}</span>
            </div>
            <div className="race-row" style={{ gridTemplateColumns: '94px minmax(0,1fr) 74px' }}>
              <span className="mono race-label">Jev 只 Prefill</span>
              <div className="race-track"><div className="race-fill" style={{ width: '2%', background: '#63d48c' }} /></div>
              <span className="mono race-val" style={{ color: '#63d48c' }}>{`${(JEV_BENCHMARK.jevSec * 1000).toFixed(0)} ms`}</span>
            </div>
          </div>
          <p className="panel-desc-sm" style={{ marginTop: 8 }}>
            把评审题改成固定选项，让模型<strong>只跑 1 次并行 Prefill、0 次串行 Decode</strong>，直接读末尾概率！
            耗时砍 <strong>{`${Math.round(JEV_BENCHMARK.speedup)}×`}</strong>，单价从 <code>$0.01388</code> 降到 <code>$0.000081</code>（便宜 <strong>{`${Math.round(JEV_BENCHMARK.costCut)}×`}</strong>）。
          </p>
          <div className="lens-explain">
            <strong style={{ color: '#eab354' }}>级联临界升级率 e*：</strong>
            <span>{`只要有超过 ${JEV_BENCHMARK.eStarPct.toFixed(2)}%（不到千分之六）的请求升级给贵大模型兜底，兜底费就会超过 Jev 本身！`}</span>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：占坑面积 A_M · 成功成本 c/p · 级联临界 e*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="显存状态空间—时间积分（占坑面积）"
            tone="#4fd1c5"
            shapeTex={String.raw`\text{GiB} \times \text{s}`}
            tex={String.raw`\begin{aligned}
A_M &= M_0 \times \tau \\
\bar{M} &= \lambda \times M_0 \times \tau
\end{aligned}`}
            summary="容量乘上霸占时长就是真实烧掉的资源面积；稳态平均显存等于到达率 λ × 单条容量 × 驻留秒数（Little 定律）。"
            liveStrip={<span className="mono">{`并行工具：${kvGiB} GiB × ${path.waitParallel} s = ${path.areaParallel} GiB·s`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与串并行面积对比" tag="符号 + 算例" tone="#4fd1c5" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>M₀, τ（单条容量与驻留时长）</div>比如会话 KV 占 <code>1 GiB</code>、等两个工具串行共 <code>16 s</code> 就是 <code>16 GiB·s</code>；并行等待缩到 <code>10 s</code> 立省 <code>37.5%</code>。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>λ（每秒新来多少请求）</div>乘上单条面积 <code>M₀ × τ</code> 就是系统稳态下长期被占死的平均显存。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="单次尝试成本 c" to="要交付 1 个真正成功的结果">
            如果成功率只有 50%（p=0.5），平均得试 1÷0.5 = 2 次才能成 1 次！
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={3}
            title="每个成功任务的期望成本"
            tone="#eab354"
            shapeTex={String.raw`\frac{p_2}{p_1} > \frac{c_2}{c_1} \text{ 才划算}`}
            tex={String.raw`C_{\mathrm{success}} = \frac{c}{p}`}
            summary="分子 c 必须把输入、隐藏思考、输出和重试工具费全算进去；除以成功率 p 才是真正的业务单价。"
            liveStrip={<span className="mono">{`当前倍率：${sc.attemptCostRatio.toFixed(2)} ÷ ${sc.successRatio.toFixed(2)} = ${sc.effectiveCostRatio.toFixed(2)}×`}</span>}
          >
            <FormulaDetailFold title="每个符号和 ÷ 含义" tag="符号含义" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>c（单次尝试全成本）</div>包含隐藏 Thinking Token、多次工具调用和失败重试。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>p（单次成功率）</div>比如 <code>p=0.5</code>，除以 <code>0.5</code> 等于乘 <code>2</code>——平均付两次钱才成一单！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaStepCard
            step={3}
            total={3}
            title="便宜模型 + 贵模型兜底的临界升级率 e*"
            tone="#d4735e"
            shapeTex={String.raw`e \cdot c_{\mathrm{LLM}} = c_{\mathrm{dec}}`}
            tex={String.raw`\begin{aligned}
e_* &= \frac{c_{\mathrm{dec}}}{c_{\mathrm{LLM}}}
\end{aligned}`}
            summary="用便宜方案单价除以贵方案单价：升级比例一旦跨过 e*，大头账单就全变成贵模型的兜底费了。"
            liveStrip={<span className="mono">{`Jev: 0.000081 ÷ 0.013880 = 0.58%`}</span>}
          >
            <FormulaDetailFold title="为什么不到 1% 的升级就会反客为主？" tag="反直觉追问" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>c_dec（便宜方案单价）</div>Jev 只跑 1 次 Prefill，每单仅 <code>$0.000081</code>。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>c_LLM（贵方案单价）</div>普通自回归大模型每单 <code>$0.01388</code>（贵了 <code>171×</code>）；哪怕只有 <code>0.58%</code> 的请求升级兜底，兜底费就已经追平 Jev 本身！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
