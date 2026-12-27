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

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 为什么算力变成 3 倍（6ND）？</strong>
          推理只做前向（<code>2mkn</code>）；训练算完误差后还得倒推两趟——既要算传给上一层的 <strong>dX（2mkn）</strong>，又要算用来改参数的 <strong>dW（2mkn）</strong>。三趟相加 = <strong>6mkn</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>② 为什么显存变成 9 倍（18 B/参）？</strong>
          推理只存 BF16 权重（<code>2 B</code>）；训练怕小梯度在 BF16 下被抹零，得额外用 FP32 存<strong>梯度、主权重、一阶动量 m、二阶动量 v</strong>（共 <code>18 B/参数</code>），还不算中间激活！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ RL 为何是“混合怪兽”？</strong>
          RL（如 DeepSeek-R1）要串联 4 阶段：<strong>① Rollout 逐字生成</strong>（卡带宽，占 60%~80% 耗时）→ <strong>② 参考打分</strong>（Teacher Forcing 并行前向）→ <strong>③ 训练更新</strong> → <strong>④ 同步权重</strong>。
        </div>
      </div>

      {/* Main Lab A: Inference vs Training Memory Breakdown */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 全参数训练 vs 推理静态显存解剖（不含前向激活 X！）</div>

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

        {/* 3-Pass Flow Diagram */}
        <div className="three-pass-strip">
          <div className="pass-box" style={{ borderColor: 'rgba(122,179,248,0.45)' }}>
            <span className="mono" style={{ color: '#7ab3f8', fontSize: '0.72rem' }}>第 1 趟 · 前向（2mkn）</span>
            <strong>Y = X · W</strong>
            <span className="pass-sub">算完必须把输入 X 留在显存里！</span>
          </div>
          <div className="pass-box" style={{ borderColor: 'rgba(234,179,84,0.45)' }}>
            <span className="mono" style={{ color: '#eab354', fontSize: '0.72rem' }}>第 2 趟 · 反向 dX（2mkn）</span>
            <strong>dX = dY · Wᵀ</strong>
            <span className="pass-sub">把误差继续往前一层传</span>
          </div>
          <div className="pass-box" style={{ borderColor: 'rgba(212,115,94,0.45)' }}>
            <span className="mono" style={{ color: '#d4735e', fontSize: '0.72rem' }}>第 3 趟 · 反向 dW（2mkn）</span>
            <strong>dW = Xᵀ · dY</strong>
            <span className="pass-sub">用完 X 后才能释放！</span>
          </div>
        </div>
      </div>

      {/* Lab B: RL / GRPO Acceptance Rate Amplifier */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 强化学习（GRPO）保留率 a 的废稿放大器（目标凑够 128 条有效样本）</div>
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
            tex={String.raw`F_{\mathrm{train}} \approx 6 \times N \times D`}
            summary="前向 2ND + 反向 dX 2ND + 反向 dW 2ND = 6ND。注意 Qwen3-8B 在 8K 序列下精确值是 431.37 TFLOPs，比 6ND（402.59 T）高 7.15%——因为 6ND 漏算了注意力的二次方交互（反向还是前向的 2 倍！），同时多算了只查表不做乘法的 Embedding。"
            liveStrip={<span className="mono">{`6 × ${paramsB.toFixed(2)}B × 8,192 = ${tr.flops6ND_T.toFixed(2)} TFLOPs`}</span>}
          />
          <FormulaBridge from="搞清计算量" to="为什么 8B 也要塞爆单卡 H100？">
            把 5 份静态状态字节数相加，再乘总参数量 N。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={3}
            title="混合精度 Adam 静态显存"
            tone="#7ab3f8"
            shapeTex={String.raw`18\text{ B/参数} = 9\times`}
            tex={String.raw`M_{\mathrm{static}} = N \times (2 + 4 + 4 + 4 + 4)\text{ B} = 18 N`}
            summary="2（BF16 权重）+ 4（FP32 梯度，若 BF16 则为 2）+ 4（FP32 主权重）+ 4（一阶动量 m）+ 4（二阶动量 v）= 18 字节/参数！"
            liveStrip={<span className="mono">{`${paramsB.toFixed(2)}B × ${tr.bytesPerParam} B = ${tr.staticGB.toFixed(2)} GB`}</span>}
          >
            <FormulaDetailFold title="为什么必须存 FP32 主权重？" tag="数值直觉" tone="#7ab3f8">
              <p>
                训练时每步参数修改量往往只有 <code>10⁻⁵</code> 量级。如果直接加到只有约 3 位有效数字的 BF16 权重上，微小更新会被四舍五入<strong>直接抹成 0（下溢）</strong>，模型就学不动了！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaStepCard
            step={3}
            total={3}
            title="RL 有效保留率放大公式"
            tone="#eab354"
            shapeTex={String.raw`a \in (0, 1]`}
            tex={String.raw`n_{\mathrm{generate}} \approx \frac{n_{\mathrm{keep}}}{a}`}
            summary="需要留下的有效样本数 ÷ 保留率 a = 前面必须先生成的期望样本数。a 从 50% 掉到 25%，前面的 Rollout 耗时直接翻倍。"
            liveStrip={<span className="mono">{`128 ÷ ${acceptRate.toFixed(2)} = ${Math.round(rl.nGenerate)} 条`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
