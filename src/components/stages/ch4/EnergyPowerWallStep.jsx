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

const STEP_SHORT_META = {
  fma16: { title: '乘加 FMA', sub: '算术核心内' },
  near_sram: { title: '近端 SRAM', sub: '贴核 · 百 KB' },
  l2_sram: { title: 'L2 Cache', sub: '片上 · 数十 MB' },
  hbm2: { title: '片外 HBM2', sub: '封装内堆栈' },
  lpddr: { title: '板载 LPDDR', sub: '主板走线' },
};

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

  let domLabel = `权重搬运主导 (${energy.pctWeight.toFixed(0)}%)`;
  let domColor = '#d4735e';
  if (energy.jKv >= energy.jWeight && energy.jKv >= energy.jCompute) {
    domLabel = `KV 搬运主导 (${energy.pctKv.toFixed(0)}%)`;
    domColor = '#7ab3f8';
  } else if (energy.jCompute >= energy.jWeight) {
    domLabel = `矩阵计算主导 (${energy.pctCompute.toFixed(0)}%)`;
    domColor = '#63d48c';
  }

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={1} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#d4735e' }}>
        <div className="step-lead-meta">
          <span><code>HBM</code>= High Bandwidth Memory（高带宽显存）</span>
          <span><code>SRAM</code>= Static RAM（片上静态高速缓存）</span>
          <span><code>FMA</code>= Fused Multiply-Add（融合乘加，1 条指令做 2 FLOPs）</span>
          <span><code>TDP</code>= Thermal Design Power（热设计功耗散热上限，W = J/s）</span>
          <span><code>DVFS</code>= Dynamic Voltage &amp; Frequency Scaling（动态调压调频）</span>
        </div>
      </div>

      {/* Lab A: 7nm Energy Ruler + Qwen3-8B Joule Ledger */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理标尺 · 7nm 能耗对照（搬 1 个 BF16 数字 vs 做 1 次乘加）</div>
        {(() => {
          const hbmItem = ENERGY_LADDER_7NM.find((i) => i.id === 'hbm2');
          const lpddrItem = ENERGY_LADDER_7NM.find((i) => i.id === 'lpddr');
          const stepHeights = [50, 56, 64, 72, 82];
          const baselineY = 114;
          const cardW = 120;
          const gap = 24;
          const startX = 22;
          return (
            <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
              <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="7nm 芯片物理距离与搬运能耗阶梯图">
                <defs>
                  <marker id="ch4-energy-arrow-hbm" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0,1 L7,4 L0,7 z" fill="#d4735e" />
                  </marker>
                  <marker id="ch4-energy-arrow-lpddr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0,1 L7,4 L0,7 z" fill="#eab354" />
                  </marker>
                </defs>

                <rect x="0" y="0" width="740" height="132" fill="#0f0f11" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

                {/* Curved arc: FMA -> HBM2 */}
                {hbmItem && (
                  <g>
                    <path
                      d="M 82 60 Q 293 6 504 38"
                      fill="none"
                      stroke="#d4735e"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                      markerEnd="url(#ch4-energy-arrow-hbm)"
                    />
                    <rect x="200" y="6" width="186" height="18" rx="9" fill="#0f0f11" stroke="#d4735e" strokeWidth="1" />
                    <text x="293" y="18" textAnchor="middle" fill="#d4735e" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
                      {`到 HBM2：${hbmItem.ratio.toFixed(1)}× 乘加能耗`}
                    </text>
                  </g>
                )}

                {/* Curved arc: HBM2 -> LPDDR */}
                {lpddrItem && (
                  <g>
                    <path
                      d="M 526 38 Q 592 8 656 28"
                      fill="none"
                      stroke="#eab354"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      markerEnd="url(#ch4-energy-arrow-lpddr)"
                    />
                    <rect x="540" y="6" width="104" height="18" rx="9" fill="#0f0f11" stroke="#eab354" strokeWidth="1" />
                    <text x="592" y="18" textAnchor="middle" fill="#eab354" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
                      {`主板 ${lpddrItem.ratio.toFixed(0)}×`}
                    </text>
                  </g>
                )}

                {/* 5 ascending physical-distance steps from real ENERGY_LADDER_7NM */}
                {ENERGY_LADDER_7NM.map((item, idx) => {
                  const x = startX + idx * (cardW + gap);
                  const h = stepHeights[idx] || 60;
                  const yTop = baselineY - h;
                  const cx = x + cardW / 2;
                  const meta = STEP_SHORT_META[item.id] || { title: item.label, sub: item.place };
                  const pjStr = item.pjPerBf16.toFixed(item.pjPerBf16 >= 100 ? 0 : item.pjPerBf16 >= 10 ? 1 : 2);
                  const ratioStr = item.ratio.toFixed(item.ratio >= 100 ? 0 : item.ratio >= 10 ? 1 : 2);
                  return (
                    <g key={item.id}>
                      <rect x={x} y={yTop} width={cardW} height={h} fill="#18181d" stroke={item.color} strokeWidth="1.2" opacity="0.96" />
                      <rect x={x} y={yTop} width={cardW} height="3" fill={item.color} />
                      <text x={cx} y={yTop + 17} textAnchor="middle" fill={item.color} fontSize="10.2" fontWeight="600">
                        {meta.title}
                      </text>
                      <text x={cx} y={yTop + 31} textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="var(--mono)">
                        {`${pjStr} pJ · ${ratioStr}×`}
                      </text>
                      <text x={cx} y={yTop + 44} textAnchor="middle" fill="#a19f9a" fontSize="8.5">
                        {meta.sub}
                      </text>
                      {idx < ENERGY_LADDER_7NM.length - 1 && (
                        <text x={x + cardW + gap / 2} y={baselineY - 22} textAnchor="middle" fill="#6c6a66" fontSize="11">
                          →
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Distance progression axis */}
                <line x1="22" y1="115" x2="718" y2="115" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                <text x="24" y="126" fill="#a19f9a" fontSize="8.5">物理离核越近（μm · 电容极小）</text>
                <text x="716" y="126" textAnchor="end" fill="#a19f9a" fontSize="8.5">物理离核越远（mm → cm · 搬运电容剧增）</text>
              </svg>
            </div>
          );
        })()}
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
        <div className="vlm-slider-row">
          <span className="mono">{`并发批大小 B：${batch} 个请求（翻转点 B_E* = ${energy.bFlipCeil}）`}</span>
          <input type="range" min="1" max="128" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
        </div>
        <div className="sub-toolbar" style={{ marginTop: 10, marginBottom: 4 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>单请求上下文预设：</span>
          {[
            { k: 2, label: '2K 短对话' },
            { k: 8, label: '8K 基准' },
            { k: 16, label: '16K 长文' },
            { k: 32, label: '32K 超长' },
          ].map((opt) => (
            <button
              key={opt.k}
              type="button"
              className={`seg-btn ${kvLenK === opt.k ? 'active' : ''}`}
              onClick={() => setKvLenK(opt.k)}
            >
              {opt.label}
            </button>
          ))}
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
            <div className="vlm-kpi-val" style={{ color: domColor }}>
              {domLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: TDP Power Wall & RTX 4090 vs 5090 Paradox */}
      <div className="panel-box">
        <div className="mono panel-kicker">功耗约束 · 功耗墙（TDP 预算迫使降频）与“高功耗卡更省电”悖论</div>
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
        <div className="explain-grid">
          <div className="explain-card tone-q">
            <h4 className="explain-card-title">用白话看懂：为什么搬运比计算费电 42 倍？</h4>
            <div className="explain-card-body">
              <p>
                芯片里的算术逻辑（<strong>CMOS</strong> = Complementary Metal-Oxide-Semiconductor，互补金属氧化物半导体）开关一次电容极小，做 1 次 16-bit 乘加只耗 <strong>1.5 pJ</strong>（1 pJ = 10⁻¹² 焦耳）。
              </p>
              <p>
                但把 1 个 BF16 数字（2 字节）从封装外侧的 <strong>HBM2</strong> 堆栈拉过长导线搬到计算核心，要给整条大导线充放电，耗掉 <strong>63.52 pJ</strong>——等于白白浪费 42 次算术的电量。
              </p>
            </div>
          </div>
          <div className="explain-card tone-kv">
            <h4 className="explain-card-title">关键对照：3 张实测电费账单</h4>
            <div className="data-table-wrap" style={{ marginTop: 4 }}>
              <table className="data-table is-compact">
                <thead>
                  <tr>
                    <th>对象 / 操作</th>
                    <th>功率或单价</th>
                    <th>时间 / 倍率</th>
                    <th>结论</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>片上近端 SRAM</td>
                    <td className="mono">2.50 pJ/BF16</td>
                    <td className="mono">1.67× 乘加</td>
                    <td>分块复用的终极目标</td>
                  </tr>
                  <tr>
                    <td>片外 HBM2 读</td>
                    <td className="mono">63.52 pJ/BF16</td>
                    <td className="mono">42.3× 乘加</td>
                    <td>单用户 Decode 占 90% 电</td>
                  </tr>
                  <tr>
                    <td>RTX 4090 vs 5090</td>
                    <td className="mono">450 W vs 575 W</td>
                    <td className="mono">16.22 vs 9.12 ms</td>
                    <td>5090 单步反而省电 28.2%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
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
            <FormulaDetailFold title="逐个符号与 ÷ / × / ⌈·⌉ 含义" tag="符号 + 运算" tone="#d4735e">
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">V_W</span>
                    <span className="formula-sym-text"><strong>固定权重总字节数</strong>：Qwen3-8B BF16 约 15.137 GB。无论本批服务 1 个还是 64 个用户，权重只需从 HBM 读 1 遍。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">e_HBM</span>
                    <span className="formula-sym-text"><strong>每字节搬运能耗</strong>：7nm HBM2 实测 <code>31.76 pJ/B</code>；乘 <code>V_W</code> 得到固定搬运电费 <code>0.481 J</code>。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">e_FLOP × F_tok</span>
                    <span className="formula-sym-text"><strong>单 Token 计算电费</strong>：<code>0.75 pJ/FLOP × 19.97 GFLOPs ≈ 0.015 J/tok</code>，每多 1 个并发用户就多付 1 份。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">分子 ÷ 分母, ⌈·⌉</span>
                    <span className="formula-sym-text"><strong>求临界请求数</strong>：看固定电费相当于几个 Token 的计算电费；<code>⌈32.1⌉ = 33</code> 向上取整是因为用户数必须是整数。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="算完单次任务的焦耳账"
            to="放大到整张卡每秒的瓦特（W）功耗墙"
          >
            焦耳/秒就是瓦特。芯片散热上限 TDP 是死线，HBM 显存先吃走一部分功率后，剩下的才能分给算力核心。
          </FormulaBridge>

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
            <FormulaDetailFold title="每个符号含义与为何开三次方根？" tag="符号 + 物理直觉" tone="#eab354">
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">P_TDP − R·e</span>
                    <span className="formula-sym-text"><strong>先扣显存过路费</strong>：总散热上限 <code>700 W</code> 减去 HBM 满载 <code>3,350 GB/s × 31.76 pJ/B = 106.4 W</code>，剩 <code>593.6 W</code> 给算力核。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">÷ Π_peak</span>
                    <span className="formula-sym-text"><strong>分摊到每次计算</strong>：除以 H100 峰值 <code>989.4 TFLOP/s</code> 得单次预算 <code>b = 0.60 pJ/FLOP</code>（低于物理开销 0.75）。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">(b/e)^(1/3)</span>
                    <span className="formula-sym-text"><strong>DVFS 降频红利</strong>：CMOS 动态功耗 <code>P ∝ C·V²·f</code>；定压降频（<code>P ∝ f</code>）得砍到 <code>80.0%</code>，同步降压（<code>V ∝ f</code>）变 <code>P ∝ f³</code>，开三次方根只需降到 <code>92.8%</code>！</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="看清瞬时功率（W）"
            to="换算完成一次工作的真实电量（J）"
          >
            瓦特只是水龙头流速，真正决定电费账单的是水龙头开了多久。
          </FormulaBridge>

          <FormulaStepCard
            step={3}
            total={3}
            title="每步推理真实耗电（功率 × 时间）"
            tone="#52d1a0"
            shapeTex={String.raw`E = \text{焦耳 (J)}`}
            tex={String.raw`\begin{aligned}
E_{\mathrm{step}} &= \bar{P} \times T_{\mathrm{step}}
\end{aligned}`}
            summary="虽然 RTX 5090 功率是 4090 的 1.28 倍，但它用 1.78 倍带宽把干活时间压到了 56%，一乘起来单步耗电反而少了 28.2%。"
            liveStrip={
              <span className="mono">
                {`4090: 450×0.01622 = ${e4090.toFixed(2)} J vs 5090: 575×0.00912 = ${e5090.toFixed(2)} J（省 ${savePct.toFixed(1)}%）`}
              </span>
            }
          >
            <FormulaDetailFold
              title="每个符号含义与“高功耗卡反而更省电”手算核对"
              tag="符号 + 反直觉"
              tone="#52d1a0"
              defaultOpen={false}
            >
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>P̄（平均功率 W）</div>
                  单位 <code>W = J/s</code>，可以理解成水龙头的瞬时流速：每秒钟往外流走多少焦耳电量。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>T_step（单步耗时 s）</div>
                  水龙头开了多久。功率再高，只要能靠更高带宽把干活时间压短更多，总电量反而更少。
                </div>
              </div>
              <p>
                <strong>RTX 4090 vs 5090 手算核对：</strong>4090 <code>450 W × 0.01622 s = {e4090.toFixed(2)} J</code>；5090 <code>575 W × 0.00912 s = {e5090.toFixed(2)} J</code>——高了 125 W，但时间压到 56%，每生成一个字反而<strong>省电 {savePct.toFixed(1)}%</strong>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
