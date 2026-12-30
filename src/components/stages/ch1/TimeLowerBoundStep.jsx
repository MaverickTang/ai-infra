import { useState } from 'react';
import { AMDAHL_PRESETS, calcAmdahl, calcTimeBounds } from '../../../data/ch1Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch1FormulaLadder from './Ch1FormulaLadder.jsx';

const BASE_70B = {
  params: 70e9,
  bytesPerParam: 1,
  weightReadGB: 70,
  bwGBs: 3350, // H100 3.35 TB/s
  piTflops: 989.4, // H100 BF16
};

export default function TimeLowerBoundStep() {
  const [upgrade, setUpgrade] = useState('none'); // 'none' | 'compute2x' | 'bw2x' | 'quant2x'
  const [overlap, setOverlap] = useState(true);
  const [amdahlF, setAmdahlF] = useState(AMDAHL_PRESETS[1].f);
  const [amdahlS, setAmdahlS] = useState(AMDAHL_PRESETS[1].s);

  const effective = {
    params: BASE_70B.params,
    bytesPerParam: upgrade === 'quant2x' ? 0.5 : BASE_70B.bytesPerParam,
    weightReadGB: upgrade === 'quant2x' ? 35 : BASE_70B.weightReadGB,
    bwGBs: upgrade === 'bw2x' ? BASE_70B.bwGBs * 2 : BASE_70B.bwGBs,
    piTflops: upgrade === 'compute2x' ? BASE_70B.piTflops * 2 : BASE_70B.piTflops,
  };

  const res = calcTimeBounds({ ...effective, batch: 1, overlap });
  const baseRes = calcTimeBounds({ ...BASE_70B, batch: 1, overlap });
  const speedupVsBase = baseRes.tStepMs / res.tStepMs;
  const maxBarMs = Math.max(baseRes.tMemMs, res.tMemMs, res.tCompMs, 22);
  const memPct = (res.tMemMs / maxBarMs) * 100;
  const compPct = Math.max((res.tCompMs / maxBarMs) * 100, 0.8);

  const amdahl = calcAmdahl(amdahlF, amdahlS);

  return (
    <div className="stage-stack">
      <Ch1FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          上一节算清 70B（8-bit）能卡边塞进单张 80 GB H100，可装得下不等于吐字快。这一节把「搬权重」和「做算术」拉上同一条时间轴赛跑，亲手试试砸钱升级哪一项才能真正把生成时间打下来。
        </p>
        <div className="step-lead-meta">
          <span>
            口径对照：第 3 节 <code>73.73 GB</code> 为含分组缩放与 BF16 保留层的精确账本；本节按原书心算惯例取 <code>70 GB</code> 近似（<code>70B × 1 B</code>），搬运下界 <code>20.90 ms</code>（按精确 <code>73.73 GB</code> 为 <code>22.01 ms</code>，结论一致）。
          </span>
        </div>
      </div>

      {/* Main Race Panel: 70B 8-bit @ H100 (B=1) */}
      <div className="panel-box">
        <div className="race-header">
          <div>
            <div className="mono panel-kicker">物理赛跑 · DeepSeek-70B（8-bit 近似 70 GB）@ 单张 H100 · 单用户 Decode (B=1)</div>
            <p className="panel-desc-sm">
              试试花同样的钱升级下面三项中的一项，看看哪一项能让生成速度真正翻倍？
            </p>
          </div>
          <div className="ctrl-pills">
            <button
              type="button"
              className={`seg-btn ${overlap ? 'active' : ''}`}
              onClick={() => setOverlap(true)}
            >
              完美重叠 max
            </button>
            <button
              type="button"
              className={`seg-btn ${!overlap ? 'active' : ''}`}
              onClick={() => setOverlap(false)}
            >
              完全串行 相加
            </button>
          </div>
        </div>

        {/* Upgrade buttons */}
        <div className="sub-toolbar">
          {[
            { id: 'none', label: '原始 H100（对照）' },
            { id: 'compute2x', label: '升级 A：算力 ×2' },
            { id: 'bw2x', label: '升级 B：显存带宽 ×2' },
            { id: 'quant2x', label: '升级 C：权重压成 4-bit（字节减半）' },
          ].map((u) => (
            <button
              key={u.id}
              type="button"
              className={`seg-btn ${upgrade === u.id ? 'active' : ''}`}
              onClick={() => setUpgrade(u.id)}
            >
              {u.label}
            </button>
          ))}
        </div>

        {/* Horizontal Race Bars */}
        <div className="race-bars">
          <div className="race-row">
            <span className="mono race-label">搬权重耗时 T_mem</span>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${memPct}%`, background: '#d4735e' }} />
            </div>
            <span className="mono race-val" style={{ color: '#d4735e' }}>{`${res.tMemMs.toFixed(2)} ms`}</span>
          </div>

          <div className="race-row">
            <span className="mono race-label">做算术耗时 T_comp</span>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${compPct}%`, background: '#52d1a0' }} />
            </div>
            <span className="mono race-val" style={{ color: '#52d1a0' }}>{`${res.tCompMs.toFixed(4)} ms`}</span>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单步耗时下界 T_step</div>
            <div className="vlm-kpi-val" style={{ color: '#f2efe9' }}>
              {`${res.tStepMs.toFixed(2)} ms`}
              {upgrade !== 'none' && (
                <span className="mono" style={{ fontSize: '0.72rem', color: speedupVsBase > 1.1 ? '#63d48c' : '#d4735e', marginLeft: 6 }}>
                  {speedupVsBase > 1.1 ? `快 ${speedupVsBase.toFixed(2)}×` : '几乎 0 提速！'}
                </span>
              )}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">搬运 ÷ 算术 倍数</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${res.ratio.toFixed(1)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">算力利用率 MFU（理想上限）</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${res.mfuPct.toFixed(2)}%`}</div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: upgrade === 'compute2x' ? '#d4735e' : 'var(--accent)' }}>结论：</strong>
          {upgrade === 'none' && (
            <span>{`搬 70 GB 权重耗时 ${res.tMemMs.toFixed(2)} ms，而做 140 GFLOPs 乘法只要 ${res.tCompMs.toFixed(4)} ms——相差 ${Math.round(res.ratio)} 倍，算力核心有 ${(100 - res.mfuPct).toFixed(1)}% 的时间在干等！`}</span>
          )}
          {upgrade === 'compute2x' && (
            <span>{`就算砸钱把算力翻倍，做算术也只是从 0.14 ms 缩到 0.07 ms，搬权重还是 20.90 ms，总耗时纹丝不动（加速比 ${speedupVsBase.toFixed(3)}×）。`}</span>
          )}
          {upgrade === 'bw2x' && (
            <span>{`把传送带带宽翻倍到 6.7 TB/s，单步耗时直接腰斩到 ${res.tStepMs.toFixed(2)} ms（快 ${speedupVsBase.toFixed(2)}×），接近“10 ms 吐一词”的目标！`}</span>
          )}
          {upgrade === 'quant2x' && (
            <span>{`把权重从 8-bit 压到 4-bit，只需搬 35 GB，单步耗时同样腰斩到 ${res.tStepMs.toFixed(2)} ms（快 ${speedupVsBase.toFixed(2)}×）——这就是量化在 Decode 期这么猛的原因！`}</span>
          )}
        </div>
      </div>

      {/* Amdahl Law Mini Lab — Beginner-First Explanation */}
      <div className="panel-box">
        <div className="mono panel-kicker">补充直觉 · Amdahl 定律（为什么只优化次要环节没用？）</div>

        <div className="step-lead" style={{ '--lead-tone': '#eab354', marginBottom: 12 }}>
          <p>
            刚才给 70B Decode 砸钱把算力翻倍，单步耗时一毫秒没省——因为算术只占不到 1%，搬权重才是 99% 的大头。<strong>Amdahl 定律</strong>把总时间画成一根 100% 的木棒：<strong>灰段（碰不到的死时间）纹丝不动</strong>，<strong>蓝段（能优化的部分）按倍数 s 缩成绿段</strong>，动手优化前一眼就能量出提速天花板。
          </p>
        </div>

        <div className="sub-toolbar">
          {AMDAHL_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${Math.abs(amdahlF - p.f) < 0.001 && amdahlS === p.s ? 'active' : ''}`}
              onClick={() => {
                setAmdahlF(p.f);
                setAmdahlS(p.s);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`蓝段占比 f：${(amdahlF * 100).toFixed(1)}%`}</span>
            <input
              type="range"
              min="0.01"
              max="0.99"
              step="0.01"
              value={amdahlF}
              onChange={(e) => setAmdahlF(Number(e.target.value))}
            />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`加速倍数 s：${amdahlS}×`}</span>
            <input
              type="range"
              min="1"
              max="20"
              step="1"
              value={amdahlS}
              onChange={(e) => setAmdahlS(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="amdahl-bar-wrap">
          <div className="amdahl-label mono">{`优化前（一共 100 单位时间 = 灰段 ${((1 - amdahlF) * 100).toFixed(1)} 不动 + 蓝段 ${(amdahlF * 100).toFixed(1)} 可优化）`}</div>
          <div className="vram-track" style={{ height: 22 }}>
            <div className="vram-seg" style={{ width: `${(1 - amdahlF) * 100}%`, background: '#4a4a52' }} />
            <div className="vram-seg" style={{ width: `${amdahlF * 100}%`, background: '#7ab3f8' }} />
          </div>
          <div className="amdahl-label mono" style={{ marginTop: 8 }}>
            {`优化后（绿段 = ${(amdahlF * 100).toFixed(1)} ÷ ${amdahlS} = ${((amdahlF * 100) / amdahlS).toFixed(1)} → 新总时间 ${(((1 - amdahlF) + amdahlF / amdahlS) * 100).toFixed(1)}）`}
          </div>
          <div className="vram-track" style={{ height: 22 }}>
            <div className="vram-seg" style={{ width: `${(1 - amdahlF) * 100}%`, background: '#4a4a52' }} />
            <div className="vram-seg" style={{ width: `${(amdahlF / amdahlS) * 100}%`, background: '#63d48c' }} />
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#63d48c' }}>拿 100 份时间现场算给你看：</strong>
          <span>
            {`原来耗时 100 → 灰段 ${((1 - amdahlF) * 100).toFixed(1)} 纹丝不动，蓝段 ${(amdahlF * 100).toFixed(1)} 提速 ${amdahlS}× 后缩成 ${((amdahlF * 100) / amdahlS).toFixed(1)} → 新总时间 = ${(((1 - amdahlF) + amdahlF / amdahlS) * 100).toFixed(1)}（只省了 ${amdahl.savedPct.toFixed(1)}%），所以整体加速比 = 100 ÷ ${(((1 - amdahlF) + amdahlF / amdahlS) * 100).toFixed(1)} = `}
            <strong>{`${amdahl.speedup.toFixed(2)}×`}</strong>
            {`。就算你把蓝段加速到无穷快（缩成 0），总时间也还得花掉灰段 ${((1 - amdahlF) * 100).toFixed(1)}，天花板永远只有 `}
            <strong>{`${amdahl.maxSpeedup.toFixed(2)}×`}</strong>。
          </span>
          {(() => {
            const matched = AMDAHL_PRESETS.find((p) => Math.abs(amdahlF - p.f) < 0.001 && amdahlS === p.s);
            return matched ? (
              <div style={{ marginTop: 6, color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
                {`当前案例解读（${matched.label}）：${matched.note}`}
              </div>
            ) : null;
          })()}
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：运算量 F → 时间下界 max → Amdahl 定律"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="一次生成需要做多少次算术？"
            tone="#52d1a0"
            shapeTex={String.raw`1\text{ 乘} + 1\text{ 加} = 2\text{ FLOPs}`}
            tex={String.raw`F \approx 2 \times B \times N`}
            summary="矩阵乘法里，每个权重参数和输入做 1 次乘法 + 1 次累加（合起来算 2 次浮点运算，即系数 2）。一批里有 B 个用户各自用同一份权重算一遍，所以再乘 B。"
            liveStrip={<span className="mono">{`当前：B=1, N=70B → F = 2 × 1 × 70B = ${res.flopsG.toFixed(1)} GFLOPs`}</span>}
          >
            <FormulaDetailFold title="每个符号和 × 号代表什么？" tag="符号含义" tone="#52d1a0">
              <ul className="symbol-list">
                <li><strong>系数 <code>2</code></strong>：1 次乘法 + 1 次加法 = 2 次浮点运算（1 FLOP 算 1 次）。</li>
                <li><strong><code>B</code></strong>：这一步同时处理几个用户的 Token（每个用户都要乘一遍权重，所以用 <code>×</code>）。</li>
                <li><strong><code>N</code></strong>：模型里共有多少个权重参数（70B 就是 <code>70 × 10⁹</code> 个）。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="上一步拿到：工作量 F & 搬运量 R" to="下一步除以硬件各自的速度上限">
            知道“一共要做多少算术（F）”和“一共要搬多少字节（R）”，分别<strong>除以</strong>车间手速（Π）和传送带宽度（β），就得到了两者的最短耗时。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={3}
            title="计算与搬运谁更慢？（重叠下界）"
            tone="#eab354"
            shapeTex={String.raw`T_{\mathrm{step}} \ge \max(\cdots)`}
            tex={String.raw`\begin{aligned} T_{\mathrm{compute}} &= \frac{F}{\Pi}, \qquad T_{\mathrm{memory}} = \frac{R}{\beta} \\ T_{\mathrm{step}} &\ge \max\!\left(\frac{F}{\Pi},\;\frac{R}{\beta}\right) \end{aligned}`}
            summary="分数线就是除法“总任务 ÷ 每秒能干多少 = 最少需要几秒”。理想情况下 GPU 可以“一边搬下一块、一边算上一块”（重叠隐藏），所以总耗时不会小于较慢的那一项（max）；如果笨笨地搬完再算（串行），就是两者相加。"
            liveStrip={
              <span className="mono">
                {`T_comp = ${res.tCompMs.toFixed(4)} ms · T_mem = ${res.tMemMs.toFixed(2)} ms → ${overlap ? 'max' : 'sum'} = ${res.tStepMs.toFixed(2)} ms`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号 + MFU 与 MBU 体检指标" tag="符号 + 指标" tone="#4fd1c5">
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>F ÷ Π（计算耗时下界）</div>
                  总浮点运算次数 ÷ 显卡峰值算力（每秒万亿次运算）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>R ÷ β（访存耗时下界）</div>
                  要搬运的总字节数 ÷ 显存带宽（每秒能运多少 GB）。
                </div>
              </div>
              <p>
                <strong>MFU</strong> = <code>F ÷ (Π × T_actual)</code>（算力吃了峰值的几成）；<strong>MBU</strong> = <code>R ÷ (β × T_actual)</code>（带宽吃了峰值的几成）。Decode 期哪怕写到极致，MFU 也注定很低，真正要盯紧的是 <strong>MBU 有没有贴近 100%</strong>！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="短板决定速度" to="推广到任何系统的优化优先级">
            把“只加速小占比环节几乎没用”写成通用算式，就是 Amdahl（阿姆达尔）定律。
          </FormulaBridge>

          <FormulaStepCard
            step={3}
            total={3}
            title="Amdahl 定律（局部优化天花板）"
            tone="#7ab3f8"
            shapeTex={String.raw`0 \le f \le 1`}
            tex={String.raw`\begin{aligned}
\mathrm{Speedup} &= \frac{1}{(1 - f) + \dfrac{f}{s}} \\
&\le \frac{1}{1 - f}
\end{aligned}`}
            summary="分子 1 代表“优化前总时间”；分母两项相加就是“优化后新总时间”——(1 - f) 是优化碰不到的灰段，f ÷ s 是提速 s 倍后缩小的绿段。老时间除以新时间，就是整体变快了几倍。"
            liveStrip={
              <span className="mono">
                {`f=${(amdahlF * 100).toFixed(1)}%, s=${amdahlS}× → 1 ÷ (${(1 - amdahlF).toFixed(3)} + ${(amdahlF / amdahlS).toFixed(3)}) = ${amdahl.speedup.toFixed(2)}×`}
              </span>
            }
          >
            <FormulaDetailFold
              title="每个符号与 ÷ 含义：为什么提速天花板卡死在 1 / (1 − f)？"
              tag="符号 + 实时手算"
              tone="#7ab3f8"
              defaultOpen={false}
            >
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>f（可加速占比，蓝段）</div>
                  原总时间里真正能被这次优化改到的份额，取值 <code>0 ≤ f ≤ 1</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#a19f9a' }}>1 − f（固定死时间，灰段）</div>
                  本次优化根本碰不到的耗时。就算蓝段缩成 <code>0</code>，这部分时间照样得花掉。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#63d48c' }}>s（局部加速倍数）</div>
                  蓝段提速 <code>s</code> 倍后，耗时从 <code>f</code> 缩成 <code>f ÷ s</code>（绿段）。分母越接近 <code>1 − f</code>，整体提速越撞墙。
                </div>
              </div>
              <p>
                <strong>实时手算代入：</strong>当前 <code>f = {(amdahlF * 100).toFixed(1)}%</code>、<code>s = {amdahlS}×</code> → 灰段 <code>{(1 - amdahlF).toFixed(3)}</code> + 绿段 <code>{(amdahlF / amdahlS).toFixed(3)}</code> = 新耗时 <code>{((1 - amdahlF) + amdahlF / amdahlS).toFixed(3)}</code> → 整体提速 <strong><code>{amdahl.speedup.toFixed(2)}×</code></strong>；就算 <code>s → ∞</code>，天花板也死锁在 <strong><code>{amdahl.maxSpeedup.toFixed(2)}×</code></strong>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
