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

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={2} />

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#4fd1c5' }}>① 前缀缓存：只追加不改写</strong>
          多轮对话里，只要前面一字不改，系统就能直接复用历史 KV 缓存（只算新词 <code>P_i</code>）。但哪怕你偷偷改了第 501 个字，它后面的缓存就<strong>全部作废重算</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 工具等待 = 显存“占坑费”</strong>
          Agent 停下来等网页/数据库返回的那 10 秒，GPU 没干活，但它的 KV 缓存往往赖在显存里不能扔——资源消耗不仅看大小，还要看<strong>大小 × 时间（GiB·s）</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 别只看“单 Token 便宜”</strong>
          笨模型错 5 次才成 1 次，或者长思考把 Token 消耗放大 20 倍——真正的账要按<strong>“每个成功任务花了多少钱” C_success = c ÷ p</strong> 来算！
        </div>
      </div>

      {/* Lab A: Serial vs Parallel Critical Path Gantt */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · Agent 调用两个工具：串行 vs 并行关键路径 & 占坑面积</div>
        <div className="stage-grid-3">
          <div className="vlm-slider-row">
            <span className="mono">{`工具 A 耗时：${tA} s`}</span>
            <input type="range" min="1" max="15" step="1" value={tA} onChange={(e) => setTA(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`工具 B 耗时：${tB} s`}</span>
            <input type="range" min="1" max="15" step="1" value={tB} onChange={(e) => setTB(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`会话 KV：${kvGiB} GiB`}</span>
            <input type="range" min="1" max="8" step="1" value={kvGiB} onChange={(e) => setKvGiB(Number(e.target.value))} />
          </div>
        </div>

        <div className="gantt-wrap">
          <div className="gantt-row">
            <span className="mono gantt-lbl">{`串行 ${path.tSerial}s`}</span>
            <div className="gantt-track">
              <div className="gantt-seg" style={{ width: `${(2 / maxT) * 100}%`, background: '#7ab3f8' }} title="推理1: 2s">推1</div>
              <div className="gantt-seg" style={{ width: `${(tA / maxT) * 100}%`, background: '#eab354' }} title={`工具A: ${tA}s`}>{`A:${tA}s`}</div>
              <div className="gantt-seg" style={{ width: `${(tB / maxT) * 100}%`, background: '#d4735e' }} title={`工具B: ${tB}s`}>{`B:${tB}s`}</div>
              <div className="gantt-seg" style={{ width: `${(3 / maxT) * 100}%`, background: '#52d1a0' }} title="推理2: 3s">推2</div>
            </div>
            <span className="mono gantt-val" style={{ color: '#d4735e' }}>{`${path.areaSerial} GiB·s`}</span>
          </div>

          <div className="gantt-row">
            <span className="mono gantt-lbl">{`并行 ${path.tParallel}s`}</span>
            <div className="gantt-track">
              <div className="gantt-seg" style={{ width: `${(2 / maxT) * 100}%`, background: '#7ab3f8' }}>推1</div>
              <div className="gantt-seg" style={{ width: `${(path.waitParallel / maxT) * 100}%`, background: '#4fd1c5' }}>{`max(${tA},${tB})=${path.waitParallel}s`}</div>
              <div className="gantt-seg" style={{ width: `${(3 / maxT) * 100}%`, background: '#52d1a0' }}>推2</div>
            </div>
            <span className="mono gantt-val" style={{ color: '#63d48c' }}>{`${path.areaParallel} GiB·s`}</span>
          </div>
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
          <div className="mono panel-kicker">实验 B · 杰文斯悖论：单价跌 10 倍，任务反而贵 25%？</div>
          <div className="vlm-slider-row">
            <span className="mono">{`单价倍率：${priceScale}×`}</span>
            <input type="range" min="0.1" max="1" step="0.1" value={priceScale} onChange={(e) => setPriceScale(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row" style={{ marginTop: 6 }}>
            <span className="mono">{`Token 膨胀：${tokenScale}×`}</span>
            <input type="range" min="1" max="40" step="1" value={tokenScale} onChange={(e) => setTokenScale(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row" style={{ marginTop: 6 }}>
            <span className="mono">{`成功率：${(pOld * 100).toFixed(0)}% → ${(pNew * 100).toFixed(0)}%`}</span>
            <input type="range" min="0.5" max="1" step="0.05" value={pNew} onChange={(e) => setPNew(Number(e.target.value))} />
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
            tex={String.raw`A_M = M_0 \times \tau, \qquad \bar{M} = \lambda \times M_0 \times \tau`}
            summary="容量乘上霸占时长就是真实烧掉的资源面积；稳态平均显存等于到达率 λ × 单条容量 × 驻留秒数（Little 定律）。"
            liveStrip={<span className="mono">{`并行工具：${kvGiB} GiB × ${path.waitParallel} s = ${path.areaParallel} GiB·s`}</span>}
          />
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
            <FormulaDetailFold title="每个符号和 ÷ 含义" tag="符号含义" tone="#eab354" defaultOpen>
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
            tex={String.raw`e_* = \frac{c_{\mathrm{dec}}}{c_{\mathrm{LLM}}}`}
            summary="用便宜方案单价除以贵方案单价：升级比例一旦跨过 e*，大头账单就全变成贵模型的兜底费了。"
            liveStrip={<span className="mono">{`Jev: 0.000081 ÷ 0.013880 = 0.58%`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
