import { useState } from 'react';
import { calcRlRollout, calcTrainingFootprint } from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function TrainingRlStep() {
  const [paramsB, setParamsB] = useState(8.190726144);
  const [fp32Grad, setFp32Grad] = useState(true);
  const [acceptRate, setAcceptRate] = useState(0.5);

  const tr = calcTrainingFootprint({ paramsB, seqLen: 8192, fp32Grad });
  const rl = calcRlRollout({ nKeep: 128, acceptRate });
  const maxMem = Math.max(tr.staticGB, 80) * 1.1;

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          推理只做前向算答案（<code>2mkn</code>）、只存 BF16 权重（<code>2 B/参</code>）；可训练算完误差后得沿着网络<strong>反向传播</strong>两趟——算误差方向 <code>dX</code> 与算参数改动 <code>dW</code>（算力变 <strong>6ND</strong>），还得用 FP32 备齐梯度和 Adam 动量（显存变 <strong>18 B/参</strong>）。强化学习（RL）更是把慢速逐字生成和重型训练绑在同一条流水线上。
        </p>
        <div className="step-lead-meta">
          <span><code>反向传播 / 梯度</code>（Backpropagation / Gradient，从误差倒推每个参数调整方向）</span>
          <span><code>Adam m, v</code>（Adaptive Moment Estimation，一阶惯性动量与二阶自适应步长）</span>
          <span><code>GRPO 零梯度</code>（同题多条回答全对或全错时无相对优势，算完作废）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何训练比推理多出 3× 算力与 9× 显存？</strong>
          <p>推理只需把输入算一遍前向（<code>2ND</code>）且权重只读；训练则必须把前向中间激活 <code>X</code> 暂存在显存里，等算完误差后再倒推两趟矩阵乘——求输入误差 <code>dX = dY·Wᵀ</code>（<code>2ND</code>）和求参数改动 <code>dW = Xᵀ·dY</code>（<code>2ND</code>）。为防微小更新被 BF16 舍入抹零，还得额外留存 FP32 主权重、梯度与 Adam 双动量（<code>18 B/参</code>）。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>面对激活爆炸可用<strong>激活重计算</strong>（Gradient Checkpointing）：只存每层边界，反向时再重算 1 趟前向，用 <code>+33%</code> 算力（<code>6ND → 8ND</code>）换显存骤降。而在 RL（GRPO）里，最先拖垮效率的是慢速逐字 Rollout 与同分废稿——保留率掉到 50%，前置生成算力就得翻倍。</p>
        </div>
      </div>

      {/* Main Lab A: Inference vs Training Memory Breakdown */}
      <div className="panel-box">
        <div className="mono panel-kicker">结构拆解 · 全参数训练 vs 推理静态显存解剖（不含前向激活 X！）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${Math.abs(paramsB - 8.190726144) < 0.01 ? 'active' : ''}`} onClick={() => setParamsB(8.190726144)}>
            Qwen3-8B (8.19B)
          </button>
          <button type="button" className={`seg-btn ${paramsB === 3 ? 'active' : ''}`} onClick={() => setParamsB(3)}>
            3B 小模型
          </button>
          <button type="button" className={`seg-btn ${paramsB === 14 ? 'active' : ''}`} onClick={() => setParamsB(14)}>
            14B 模型
          </button>
          <button type="button" className={`seg-btn ${fp32Grad ? 'active' : ''}`} onClick={() => setFp32Grad(true)}>
            FP32 梯度（18 B/参 · 9×）
          </button>
          <button type="button" className={`seg-btn ${!fp32Grad ? 'active' : ''}`} onClick={() => setFp32Grad(false)}>
            BF16 梯度（16 B/参 · 8×）
          </button>
        </div>

        {/* 5-segment stacked training bar vs 80 GB H100 line */}
        <div className="vram-meter-wrap" style={{ marginTop: 10 }}>
          <div className="vram-meter-head">
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {`推理仅 ${tr.inferGB.toFixed(2)} GB vs 全参训练静态状态 ${tr.staticGB.toFixed(2)} GB（${tr.ratio.toFixed(0)}×！）`}
            </span>
            <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: tr.staticGB <= 80 ? '#63d48c' : '#d4735e' }}>
              {tr.staticGB <= 80 ? '✓ 单张 80GB H100 装得下静态状态' : `✗ 单张 80GB H100 塞不下（超出 ${(tr.staticGB - 80).toFixed(1)} GB！）`}
            </span>
          </div>

          <div className="vram-track" style={{ height: 28 }}>
            {tr.parts.map((p) => (
              <div
                key={p.id}
                className="vram-seg"
                style={{ width: `${((paramsB * p.bytes) / maxMem) * 100}%`, background: p.color }}
                title={`${p.label}: ${(paramsB * p.bytes).toFixed(2)} GB`}
              />
            ))}
            <div className="vram-cap-line" style={{ left: `${(80 / maxMem) * 100}%` }}>
              <span className="mono vram-cap-label">H100 80 GB</span>
            </div>
          </div>

          <div className="vram-legend mono">
            {tr.parts.map((p) => (
              <span key={p.id}><i style={{ background: p.color }} />{`${p.label} ${p.bytes}B (${(paramsB * p.bytes).toFixed(1)}G)`}</span>
            ))}
          </div>
        </div>

        {/* 3-Pass Flow Diagram with exact matrix shapes */}
        <div className="three-pass-strip">
          <div className="pass-box" style={{ borderColor: 'rgba(122,179,248,0.45)' }}>
            <span className="mono" style={{ color: '#7ab3f8', fontSize: '0.72rem' }}>第 1 趟 · 前向（2mkn）</span>
            <strong>Y = X · W</strong>
            <span className="mono" style={{ color: '#7ab3f8', fontSize: '0.72rem' }}>[m,k] × [k,n] → [m,n]</span>
            <span className="pass-sub">算完必须把输入 X 留在显存里！</span>
          </div>
          <div className="pass-box" style={{ borderColor: 'rgba(234,179,84,0.45)' }}>
            <span className="mono" style={{ color: '#eab354', fontSize: '0.72rem' }}>第 2 趟 · 反向 dX（2mkn）</span>
            <strong>dX = dY · Wᵀ</strong>
            <span className="mono" style={{ color: '#eab354', fontSize: '0.72rem' }}>[m,n] × [n,k] → [m,k]</span>
            <span className="pass-sub">把误差继续往前一层传</span>
          </div>
          <div className="pass-box" style={{ borderColor: 'rgba(212,115,94,0.45)' }}>
            <span className="mono" style={{ color: '#d4735e', fontSize: '0.72rem' }}>第 3 趟 · 反向 dW（2mkn）</span>
            <strong>dW = Xᵀ · dY</strong>
            <span className="mono" style={{ color: '#d4735e', fontSize: '0.72rem' }}>[k,m] × [m,n] → [k,n]</span>
            <span className="pass-sub">用完 X 后才能释放！</span>
          </div>
        </div>

        {/* Extra Forward Activation Memory & Checkpointing Hint Bar */}
        <div
          style={{
            marginTop: 10,
            padding: '10px 12px',
            background: '#0c0c0f',
            border: '1px dashed rgba(234,179,84,0.38)',
          }}
        >
          <div className="svg-wrap wide-scroll">
            <svg viewBox="0 0 740 54" width="100%" role="img" aria-label="前向激活内存额外估算与重算权衡示意">
              <defs>
                <pattern id="ch3-act-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(234,179,84,0.36)" strokeWidth="2.5" />
                </pattern>
              </defs>
              {/* Static 18/16 B/param block */}
              <rect x="8" y="8" width="290" height="22" fill="rgba(122,179,248,0.22)" stroke="#7ab3f8" strokeWidth="1" />
              <text x="153" y="23" textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontFamily="var(--mono)">
                {`以上静态 ${tr.bytesPerParam} B/参（${tr.staticGB.toFixed(1)} GB）`}
              </text>

              {/* Extra activation X block */}
              <rect x="302" y="8" width="214" height="22" fill="url(#ch3-act-hatch)" stroke="#eab354" strokeWidth="1" strokeDasharray="4 2" />
              <rect x="302" y="8" width="214" height="22" fill="rgba(234,179,84,0.10)" />
              <text x="409" y="23" textAnchor="middle" fill="#eab354" fontSize="9.8" fontFamily="var(--mono)">
                + 未计入：前向留存激活 X
              </text>

              {/* Arrow to checkpointing */}
              <line x1="522" y1="19" x2="544" y2="19" stroke="#63d48c" strokeWidth="1.4" />
              <polygon points="544,15.5 551,19 544,22.5" fill="#63d48c" />

              {/* Checkpointing tradeoff pill */}
              <rect x="556" y="6" width="176" height="26" fill="rgba(99,212,140,0.11)" stroke="rgba(99,212,140,0.55)" strokeWidth="1" />
              <text x="644" y="22.5" textAnchor="middle" fill="#63d48c" fontSize="9.6" fontFamily="var(--mono)">
                重算：+33% 算力换显存骤降
              </text>

              {/* Bottom note */}
              <text x="8" y="45" fill="#a19f9a" fontSize="9.4">
                激活 X 随 batch × 序列长度 × 层数线性膨胀；开启激活检查点（Gradient Checkpointing）只存层边界，反向时重算 1 趟前向（6ND → 8ND）。
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Lab B: RL / GRPO Acceptance Rate Amplifier */}
      <div className="panel-box">
        <div className="mono panel-kicker">废稿放大 · 强化学习（GRPO）保留率 a 对前置生成量的影响（目标凑够 128 条有效样本）</div>
        <div className="vlm-slider-row">
          <span className="mono">{`有效样本保留率 a = ${(acceptRate * 100).toFixed(0)}%`}</span>
          <input type="range" min="0.2" max="1" step="0.05" value={acceptRate} onChange={(e) => setAcceptRate(Number(e.target.value))} />
        </div>
        <div className="race-bars">
          <div className="race-row">
            <span className="mono race-label">需要生成总样本</span>
            <div className="race-track"><div className="race-fill" style={{ width: `${Math.min(100, (rl.nGenerate / 640) * 100)}%`, background: '#eab354' }} /></div>
            <span className="mono race-val" style={{ color: '#eab354' }}>{`${Math.round(rl.nGenerate)} 条`}</span>
          </div>
          <div className="race-row">
            <span className="mono race-label">无效/同分废稿</span>
            <div className="race-track"><div className="race-fill" style={{ width: `${Math.min(100, (rl.waste / 640) * 100)}%`, background: '#d4735e' }} /></div>
            <span className="mono race-val" style={{ color: '#d4735e' }}>{`${Math.round(rl.waste)} 条`}</span>
          </div>
        </div>
        <p className="panel-desc-sm" style={{ marginBottom: 0 }}>
          在 GRPO 中，同一道题采样 8 个回答如果<strong>全对或全错</strong>，相对优势为 0（零梯度，白算！）。
          当前保留率 <code>{(acceptRate * 100).toFixed(0)}%</code>，你必须多生成 <strong>{`${rl.amplify.toFixed(2)}×`}</strong> 的轨迹才能凑够 128 条有效样本！
        </p>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：6ND 偏差来源 · 18B/参数 · n_gen = n_keep / a"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="训练计算量粗算公式"
            tone="#d4735e"
            shapeTex={String.raw`2 + 2 + 2 = 6`}
            tex={String.raw`\begin{aligned}
F_{\mathrm{train}} &\approx 6 \times N \times D
\end{aligned}`}
            summary="其中 N 是模型参数量，D 是总训练 Token 数。前向 2ND + 反向 dX 2ND + 反向 dW 2ND = 6ND。注意 Qwen3-8B 在 8K 序列下精确值是 431.37 TFLOPs，比 6ND（402.59 T）高 7.15%——因为 6ND 漏算了注意力的二次方交互（反向还是前向的 2 倍！），同时多算了只查表不做乘法的 Embedding。"
            liveStrip={<span className="mono">{`6 × ${paramsB.toFixed(2)}B × 8,192 = ${tr.flops6ND_T.toFixed(2)} TFLOPs`}</span>}
          >
            <FormulaDetailFold title="每个符号与 6 = 2+2+2 含义" tag="符号含义" tone="#d4735e">
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>N（模型参数量）</div>例如 Qwen3-8B 约为 <code>8.19B</code> 个参数。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>D（总训练 Token 数）</div>模型一共“读过”多少个 Token（此处按单条 <code>8,192</code> Token 估算单步前反向）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>6 = 2 + 2 + 2</div>前向矩阵乘（<code>2ND</code>）+ 反向求输入梯度 <code>dX</code>（<code>2ND</code>）+ 反向求权重梯度 <code>dW</code>（<code>2ND</code>）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="搞清计算量" to="为什么 8B 也要塞爆单卡 H100？">
            把 5 份静态状态字节数相加，再乘总参数量 N。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={3}
            title="混合精度 Adam 静态显存"
            tone="#7ab3f8"
            shapeTex={String.raw`18\text{ B/参数} = 9\times`}
            tex={String.raw`\begin{aligned}
M_{\mathrm{static}} &= N \times (2 + 4 + 4 + 4 + 4)\text{ B} \\
&= 18 N
\end{aligned}`}
            summary="2（BF16 权重）+ 4（FP32 梯度，若 BF16 则为 2）+ 4（FP32 主权重）+ 4（一阶动量 m）+ 4（二阶动量 v）= 18 字节/参数！"
            liveStrip={<span className="mono">{`${paramsB.toFixed(2)}B × ${tr.bytesPerParam} B = ${tr.staticGB.toFixed(2)} GB`}</span>}
          >
            <FormulaDetailFold title="符号逐项拆解：为何必须存 FP32 主权重？" tag="数值直觉" tone="#7ab3f8">
              <ul className="formula-sym-list">
                <li><strong><code>2 + 4 + 4 + 4 + 4 = 18 B/参</code></strong>：BF16 前向权重 <code>2 B</code>、FP32 梯度 <code>4 B</code>（第 10 章改用 BF16 梯度则为 <code>2 B</code>，总计 <code>16 B/参</code>）、FP32 主权重 <code>4 B</code>、Adam 一阶动量 <code>m</code>（<code>4 B</code>）、二阶动量 <code>v</code>（<code>4 B</code>）。</li>
                <li><strong>为何不能全用 BF16？</strong>：训练每步参数更新量往往只有 <code>10<sup>-5</sup></code> 量级；若直接加到只有约 3 位有效数字的 BF16 权重上，微小更新会被四舍五入<strong>直接抹成 0（下溢）</strong>，模型就再也学不动了。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaStepCard
            step={3}
            total={3}
            title="RL 有效保留率放大公式"
            tone="#eab354"
            shapeTex={String.raw`a \in (0, 1]`}
            tex={String.raw`\begin{aligned}
n_{\mathrm{generate}} &\approx \frac{n_{\mathrm{keep}}}{a}
\end{aligned}`}
            summary="需要留下的有效样本数 ÷ 保留率 a = 前面必须先生成的期望样本数。a 从 50% 掉到 25%，前面的 Rollout 耗时直接翻倍。"
            liveStrip={<span className="mono">{`128 ÷ ${acceptRate.toFixed(2)} = ${Math.round(rl.nGenerate)} 条`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与 RL 4 阶段耗时分布" tag="符号 + 流程" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>n_keep, a</div>目标保留 <code>128</code> 条有区分度的样本；若有效率 <code>a=0.5</code>（一半题目全对或全错无梯度），就得先生成 <code>256</code> 条轨迹。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>Rollout 为何占 60%–80%？</div>因为生成阶段是串行逐字 Decode（卡带宽），随后打分、更新和权重同步反而都能并行跑。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
