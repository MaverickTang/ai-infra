import { useState } from 'react';
import {
  ENERGY_LADDER_7NM,
  RTX_POWER_COMPARE,
  TDP_PRESETS,
  calcEnergyBreakdown,
  calcEnergyPerStep,
  calcTdpBudget,
} from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

export default function EnergyPowerWallStep() {
  const [batch, setBatch] = useState(1);
  const [kvLenK, setKvLenK] = useState(8);
  const [tdpId, setTdpId] = useState('h100');

  const energy = calcEnergyBreakdown({ batch, kvLenK });
  const preset = TDP_PRESETS.find((p) => p.id === tdpId) || TDP_PRESETS[0];
  const tdp = calcTdpBudget(preset);

  const e4090 = calcEnergyPerStep(RTX_POWER_COMPARE[0]);
  const e5090 = calcEnergyPerStep(RTX_POWER_COMPARE[1]);
  const savePct = ((e4090 - e5090) / e4090) * 100;

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={1} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 为什么芯片第一课先算“焦耳”？</strong>
          前 3 章证明了搬数据比做算术慢。从电学物理看更夸张：芯片里搬运 1 字节要给长导线充放电，<strong>耗的电比算 1 次乘加贵几十上百倍</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 知道能耗账本有什么用？</strong>
          它直接解释两件事：为什么芯片必须把小缓存（SRAM）贴在炉灶边、以及为什么 H100 的 <strong>700W 散热上限</strong>不让算力和带宽同时跑满。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>③ 它怎么决定真实设计？</strong>
          单用户 Decode 时 <strong>90% 的电都烧在搬权重</strong>上；只有把批大小拉到 <code>B ≥ 33</code>，计算耗电才会反超权重搬运！
        </div>
      </div>

      {/* Lab A: 7nm Energy Ruler + Qwen3-8B Joule Ledger */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 7nm 能耗标尺（搬 1 个 BF16 数字 vs 做 1 次乘加）</div>
        <div className="ch4-bar-list">
          {ENERGY_LADDER_7NM.map((item) => {
            const logWidth = Math.max(8, (Math.log10(item.ratio + 0.5) / Math.log10(214)) * 100);
            return (
              <div key={item.id} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: item.color }}>{item.label}</strong>
                  <span className="mono ch4-bar-sub">{item.place}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${logWidth}%`, background: item.color }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span>{`${item.pjPerBf16.toFixed(item.pjPerBf16 >= 100 ? 0 : 2)} pJ`}</span>
                  <span style={{ color: item.color }}>{`${item.ratio.toFixed(item.ratio >= 10 ? 1 : 2)}×`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mono panel-kicker" style={{ marginTop: 18 }}>
          Qwen3-8B BF16 单步 Decode 能耗拆账（权重 15.137 GB · 8K KV 1.208 GB · 19.97 GFLOPs/token）
        </div>
        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`并发批大小 B：${batch} 个请求（翻转点 B_E* = ${energy.bFlipCeil}）`}</span>
            <input type="range" min="1" max="128" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`单请求上下文长度：${kvLenK}K tokens`}</span>
            <input type="range" min="2" max="32" step="2" value={kvLenK} onChange={(e) => setKvLenK(Number(e.target.value))} />
          </div>
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 12 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${energy.pctWeight}%`, background: '#d4735e' }} title="权重搬运" />
            <div style={{ width: `${energy.pctKv}%`, background: '#7ab3f8' }} title="KV 搬运" />
            <div style={{ width: `${energy.pctCompute}%`, background: '#63d48c' }} title="乘加计算" />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#d4735e' }}>{`■ 权重搬运 ${energy.jWeight.toFixed(3)} J (${energy.pctWeight.toFixed(1)}%)`}</span>
            <span style={{ color: '#7ab3f8' }}>{`■ KV 搬运 ${energy.jKv.toFixed(3)} J (${energy.pctKv.toFixed(1)}%)`}</span>
            <span style={{ color: '#63d48c' }}>{`■ 矩阵计算 ${energy.jCompute.toFixed(3)} J (${energy.pctCompute.toFixed(1)}%)`}</span>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">本步总能耗 E_step</div>
            <div className="vlm-kpi-val">{`${energy.jTotal.toFixed(3)} J`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">摊到每 Token 能耗</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${(energy.jPerTok * 1000).toFixed(1)} mJ`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前能耗主矛盾</div>
            <div className="vlm-kpi-val" style={{ color: batch >= energy.bFlipCeil ? '#63d48c' : '#d4735e' }}>
              {batch >= energy.bFlipCeil ? '计算 ≥ 权重搬运' : '权重搬运主导'}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: TDP Power Wall & RTX 4090 vs 5090 Paradox */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 功耗墙（TDP 预算迫使降频）与“高功耗卡更省电”悖论</div>
        <div className="sub-toolbar">
          {TDP_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${tdpId === p.id ? 'active' : ''}`}
              onClick={() => setTdpId(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`总功耗墙 TDP`}</div>
            <div className="vlm-kpi-val">{`${preset.tdpW} W`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">显存满载先扣电</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${tdp.hbmPowerW.toFixed(1)} W`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">留给计算的单次预算</div>
            <div className="vlm-kpi-val" style={{ color: tdp.throttled ? '#eab354' : '#63d48c' }}>
              {`${tdp.budgetPjPerFlop.toFixed(2)} pJ/FLOP`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">DVFS 降频维持频率</div>
            <div className="vlm-kpi-val" style={{ color: tdp.throttled ? '#eab354' : '#63d48c' }}>
              {tdp.throttled ? `${tdp.dvfsCubePct.toFixed(1)}%（定压仅 ${tdp.dvfsLinearPct.toFixed(1)}%）` : '100% 无需降频'}
            </div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 12 }}>
          <strong style={{ color: '#52d1a0' }}>反直觉破局（RTX 4090 vs RTX 5090 每 Token 电费）：</strong>
          <span>
            5090 满载 <strong>575 W</strong> 比 4090（<strong>450 W</strong>）高出 27.8%，听着更费电？
            但电能是<strong>功率 × 时间</strong>：4090 跑一步 Qwen3-8B Decode 要 <code>16.22 ms</code> → 烧 <strong>{`${e4090.toFixed(2)} J`}</strong>；
            5090 靠 1.78× 带宽只要 <code>9.12 ms</code> → 只烧 <strong>{`${e5090.toFixed(2)} J`}</strong>，每生成 1 个字反而<strong>省电 {`${savePct.toFixed(1)}%`}</strong>！
          </span>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：能耗翻转 B_E*、H100 功耗预算与焦耳积分"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="计算能耗反超权重搬运的临界批大小"
            tone="#d4735e"
            shapeTex={String.raw`B_E^* = \text{无量纲请求数}`}
            tex={String.raw`\begin{aligned}
E_{\mathrm{move}}(W) &= V_W \times e_{\mathrm{HBM}} \\
B_E^* &= \left\lceil \frac{E_{\mathrm{move}}(W)}{e_{\mathrm{FLOP}} \times F_{\mathrm{tok}}} \right\rceil
\end{aligned}`}
            summary="不管一次算 1 个用户还是 64 个用户，固定权重只要搬 1 遍（分子不变）；但每个用户都要做自己的算术（分母按 B 累加）。两者相除再向上取整，就知道拼到多少个用户时计算电费才会追上搬运电费。"
            liveStrip={
              <span className="mono">
                {`默认：0.481 J ÷ 0.015 J = ${energy.bFlip.toFixed(1)} → B_E* = ${energy.bFlipCeil}（当前 B=${batch}）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐个符号与 ÷ / × / ⌈·⌉ 含义" tag="符号含义" tone="#d4735e" defaultOpen>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>V_W × e_HBM</div>搬运权重字节数 × 每字节能耗（31.76 pJ/B），<code>×</code> 算出搬一遍权重总共烧多少焦耳（0.481 J）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#63d48c' }}>e_FLOP × F_tok</div>每 FLOP 能耗（0.75 pJ）× 单 Token 运算量（19.97 GFLOPs）= 0.015 J/token。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>分子 ÷ 分母</div>看权重搬运这笔固定电费，相当于多少个 Token 的计算电费。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>⌈·⌉ 向上取整</div>请求数只能是整数；32.1 个还不算反超，必须到第 33 个请求。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            fromLabel="算完单次任务的焦耳账"
            toLabel="放大到整张卡每秒的瓦特（W）功耗墙"
            reason="焦耳/秒就是瓦特。芯片散热上限 TDP 是死线，HBM 显存先吃走一部分功率后，剩下的才能分给算力核心。"
            tone="#eab354"
          />

          <FormulaStepCard
            step={2}
            total={3}
            title="H100 功耗预算与 DVFS 降频比例"
            tone="#eab354"
            shapeTex={String.raw`1\text{ W} = 1\text{ J/s}`}
            tex={String.raw`\begin{aligned}
b &= \frac{P_{\mathrm{TDP}} - R_{\mathrm{HBM}} \times e_{\mathrm{HBM}}}{\Pi_{\mathrm{peak}}} \\
f / f_0 &\approx \left(\frac{b}{e_{\mathrm{FLOP}}}\right)^{1/3}
\end{aligned}`}
            summary="总功率减掉显存满载功率，除以峰值算力得到“每做 1 次浮点运算最多只许烧多少皮焦”。如果预算 b 小于物理耗电 e_FLOP，芯片就被迫降频；好在动态功耗随频率近似三次方变化，降一点频就能省下大片电。"
            liveStrip={
              <span className="mono">
                {`${preset.name}：(${preset.tdpW} − ${tdp.hbmPowerW.toFixed(1)}) W ÷ ${preset.peakTflops} T = ${tdp.budgetPjPerFlop.toFixed(2)} pJ/FLOP`}
              </span>
            }
          >
            <FormulaDetailFold title="为什么是三次方根？" tag="物理直觉" tone="#eab354">
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                CMOS 芯片动态功耗公式是 <code>P ∝ C · V² · f</code>。如果只降频率 <code>f</code> 不降电压（定压），功耗线性下降，H100 预算 <code>0.60/0.75 = 80.0%</code> 就要砍掉 20% 频率；而 DVFS 动态调频同时微降电压（粗略认为 <code>V ∝ f</code>），于是 <code>P ∝ f³</code>，开三次方根只需降到 <code>92.8%</code> 频率！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            fromLabel="看清瞬时功率（W）"
            toLabel="换算完成一次工作的真实电量（J）"
            reason="瓦特只是水龙头流速，真正决定电费账单的是水龙头开了多久。"
            tone="#52d1a0"
          />

          <FormulaStepCard
            step={3}
            total={3}
            title="每步推理真实耗电（功率 × 时间）"
            tone="#52d1a0"
            shapeTex={String.raw`E = \text{焦耳 (J)}`}
            tex={String.raw`E_{\mathrm{step}} = \bar{P} \times T_{\mathrm{step}}`}
            summary="虽然 RTX 5090 功率是 4090 的 1.28 倍，但它用 1.78 倍带宽把干活时间压到了 56%，一乘起来单步耗电反而少了 28.2%。"
            liveStrip={
              <span className="mono">
                {`4090: 450×0.01622 = ${e4090.toFixed(2)} J vs 5090: 575×0.00912 = ${e5090.toFixed(2)} J（省 ${savePct.toFixed(1)}%）`}
              </span>
            }
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
