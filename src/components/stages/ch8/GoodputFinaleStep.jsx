import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FINALE_CONFIGS,
  GOODPUT_RATES,
  RTX_PRO_6000_EFFICIENCY,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function GoodputFinaleStep({ onJumpChapter }) {
  const [scenario, setScenario] = useState('base'); // 'base' | 'mem6' | 'out16'

  const memLimit = scenario === 'mem6' ? 6 : 12;
  const timeLimit = 7;

  // 2D Feasible Region SVG (x: 0 -> 21 GiB, y: 0 -> 17 s)
  const svgH = 248;
  const padL = 62;
  const padR = 28;
  const padT = 28;
  const padB = 50;
  const W = 740 - padL - padR;
  const H = svgH - padT - padB;
  const maxMem = 21;
  const maxTime = 17;
  const sx = (m) => padL + (m / maxMem) * W;
  const sy = (t) => padT + H - (t / maxTime) * H;
  const xTicks = [0, 3, 6, 9, 12, 15, 18, 21];
  const yTicks = [0, 4, 7, 10, 14, 17];

  const getLabelOffset = (id) => {
    if (scenario === 'out16') {
      if (id === 'B') return { dx: 0, dy: -11, anchor: 'middle' };
      if (id === 'D') return { dx: 11, dy: -10, anchor: 'start' };
      if (id === 'C') return { dx: 0, dy: -11, anchor: 'middle' };
      return { dx: -10, dy: -11, anchor: 'end' };
    }
    if (id === 'A') return { dx: -10, dy: -11, anchor: 'end' };
    if (id === 'C') return { dx: 0, dy: 18, anchor: 'middle' };
    if (id === 'B') return { dx: 0, dy: -11, anchor: 'middle' };
    return { dx: 0, dy: -11, anchor: 'middle' };
  };

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          最后用<strong>有效吞吐（Goodput）</strong>给整套优化拍板：到达率从 4 涨到 16 req/s 时，完成吞吐几乎不动（<code>2.33 → 2.38</code>），但队列超时让有效吞吐<strong>暴跌 41%</strong>（单合格能耗 +66%）；在 <strong>12 GiB × 7 s</strong> 二维可行域里，唯有 <strong>方案 D（共享前缀 + DFlash 推测）</strong>稳稳落地（<strong>9.02 GiB, 4.56 s</strong>）——不过条件一变（如内存缩水到 6 GiB 或输出缩到 16 tok），最优解也随之改写。
        </p>
        <div className="step-lead-meta">
          <span><code>Goodput</code>（有效吞吐：<strong>按时</strong>满足 TTFT / TPOT SLO 的每秒完成请求数）</span>
          <span><code>SLO</code>（Service Level Objective，服务等级延迟目标）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何“完成吞吐”不跌、业务却崩了？</strong>
          <p>过载时 GPU 确实还在满负荷吐字（完成吞吐稳在 <code>2.38 req/s</code>），但所有新请求都在队尾多排了几十秒，早已超过用户的延迟容忍上限——算出来的词全是<strong>超时废品</strong>，白烧电费（每合格请求能耗暴涨 66%）。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#63d48c' }}>破局机制与工程代价</strong>
          <p>单机推理引擎必须用<strong>准入控制 + 背压</strong>把到达率挡在安全线内，再在二维（显存 × 时限）可行域里挑组合方案：没有“永远第一”的银弹——内存紧缺时压缩 KV 优先，短输出时别折腾推测解码，长前缀高复用必开 PagedAttention 前缀共享。</p>
        </div>
      </div>

      {/* Lab A: Goodput Collapse */}
      <div className="panel-box">
        <div className="mono panel-kicker">指标纠偏 · 过载时的“完成吞吐 vs 有效吞吐 (Goodput)”剪刀差</div>
        <div className="ch4-bar-list">
          {GOODPUT_RATES.map((r) => (
            <div key={r.rate} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: r.rate === '16 req/s' ? '#d4735e' : r.rate === '4 req/s' ? '#63d48c' : '#7ab3f8' }}>{r.rate}</strong>
                <span className="mono ch4-bar-sub">{`${r.note} · ${r.energyJ.toFixed(0)} J/合格`}</span>
              </div>
              <div className="ch4-bar-track" style={{ position: 'relative' }}>
                <div style={{ width: `${(r.completed / 2.5) * 100}%`, height: '100%', background: 'rgba(255,255,255,0.16)', position: 'absolute', left: 0, top: 0 }} />
                <div style={{ width: `${(r.goodput / 2.5) * 100}%`, height: '100%', background: r.rate === '16 req/s' ? '#d4735e' : '#52d1a0', position: 'absolute', left: 0, top: 0 }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: r.rate === '16 req/s' ? '#d4735e' : '#63d48c' }}>{`${r.goodput.toFixed(2)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>{`/ ${r.completed.toFixed(2)}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: 2D Feasible Region SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">约束决选 · 16 条 8K 长请求二维可行域（阴影区 = 显存与时限同时达标）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${scenario === 'base' ? 'active' : ''}`} onClick={() => setScenario('base')}>
            基准 (12 GiB · 输出 256)
          </button>
          <button type="button" className={`seg-btn ${scenario === 'mem6' ? 'active' : ''}`} onClick={() => setScenario('mem6')}>
            内存缩水 (6 GiB · 输出 256)
          </button>
          <button type="button" className={`seg-btn ${scenario === 'out16' ? 'active' : ''}`} onClick={() => setScenario('out16')}>
            短输出 (12 GiB · 输出 16)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 248" width="100%" role="img" aria-label="四种配置相对于显存与时限上限的二维可行域图">
            {/* Faint X gridlines */}
            {xTicks.map((m) => (
              <g key={`x-${m}`}>
                {m > 0 ? (
                  <line x1={sx(m)} y1={padT} x2={sx(m)} y2={sy(0)} stroke="rgba(255,255,255,0.06)" />
                ) : null}
                <line x1={sx(m)} y1={sy(0)} x2={sx(m)} y2={sy(0) + 4} stroke="rgba(255,255,255,0.32)" />
                <text x={sx(m)} y={sy(0) + 16} textAnchor="middle" fill="#8c8a85" fontSize="9.2" fontFamily="var(--mono)">
                  {`${m}`}
                </text>
              </g>
            ))}

            {/* Faint Y gridlines */}
            {yTicks.map((t) => (
              <g key={`y-${t}`}>
                {t > 0 && t !== timeLimit ? (
                  <line x1={padL} y1={sy(t)} x2={740 - padR} y2={sy(t)} stroke="rgba(255,255,255,0.06)" />
                ) : null}
                <line x1={padL - 4} y1={sy(t)} x2={padL} y2={sy(t)} stroke={t === timeLimit ? '#d4735e' : 'rgba(255,255,255,0.32)'} />
                <text
                  x={padL - 8}
                  y={sy(t) + 3.5}
                  textAnchor="end"
                  fill={t === timeLimit ? '#d4735e' : '#8c8a85'}
                  fontSize="9.2"
                  fontFamily="var(--mono)"
                  fontWeight={t === timeLimit ? '600' : '400'}
                >
                  {`${t}`}
                </text>
              </g>
            ))}

            {/* Feasible region shaded box */}
            <rect x={padL} y={sy(timeLimit)} width={sx(memLimit) - padL} height={sy(0) - sy(timeLimit)} fill="rgba(82,209,160,0.12)" stroke="none" />
            <text x={padL + 8} y={sy(0) - 8} fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">可行域（达标）</text>

            {/* Axes */}
            <line x1={padL} y1={padT} x2={padL} y2={sy(0)} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={sy(0)} x2={740 - padR} y2={sy(0)} stroke="rgba(255,255,255,0.28)" />

            {/* Threshold lines */}
            <line x1={sx(memLimit)} y1={padT} x2={sx(memLimit)} y2={sy(0)} stroke="#eab354" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={sx(memLimit)} y={padT - 8} textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">{`显存上限 ${memLimit} GiB`}</text>
            <line x1={padL} y1={sy(timeLimit)} x2={740 - padR} y2={sy(timeLimit)} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={740 - padR - 4} y={sy(timeLimit) - 6} textAnchor="end" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">时限 7.0 s</text>

            {/* Points A/B/C/D */}
            {FINALE_CONFIGS.map((cfg) => {
              const t = scenario === 'out16' ? cfg.time16S : cfg.timeS;
              const feasible = cfg.memGiB <= memLimit && t <= timeLimit;
              const off = getLabelOffset(cfg.id);
              return (
                <g key={cfg.id}>
                  <circle cx={sx(cfg.memGiB)} cy={sy(t)} r="6.5" fill={feasible ? '#63d48c' : cfg.color} stroke="#0b0b0c" strokeWidth="1.5" />
                  <text
                    x={sx(cfg.memGiB) + off.dx}
                    y={sy(t) + off.dy}
                    textAnchor={off.anchor}
                    fill={feasible ? '#63d48c' : cfg.color}
                    fontSize="10"
                    fontFamily="var(--mono)"
                    fontWeight="600"
                  >
                    {`${cfg.id} (${cfg.memGiB}G, ${t.toFixed(2)}s)`}
                  </text>
                </g>
              );
            })}

            {/* Axis titles */}
            <text x={padL + W / 2} y={237} textAnchor="middle" fill="#a19f9a" fontSize="10">KV 及辅助缓冲区占用 (GiB)</text>
            <text
              x={18}
              y={padT + H / 2}
              textAnchor="middle"
              fill="#a19f9a"
              fontSize="10"
              transform={`rotate(-90 18 ${padT + H / 2})`}
            >
              总耗时 (s)
            </text>
          </svg>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：有效吞吐 Goodput">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="同时约束正确性与按期性的有效吞吐"
            tone="#d4735e"
            shapeTex={String.raw`\text{req/s}`}
            tex={String.raw`\begin{aligned}
R_{\mathrm{good}} &= \frac{\sum_i Q_i \cdot D_i}{T_{\mathrm{obs}}}
\end{aligned}`}
            summary="Q_i=1 表示回答正确，D_i=1 表示按时返回。只要错一个或慢半拍，该请求贡献直接归零——它消耗的 GPU 电费却仍要计入分母成本！"
            liveStrip={
              <span className="mono">
                {scenario === 'base'
                  ? '基准 12 GiB × 7s：仅方案 D 达标（9.02 GiB, 4.56 s · 0.285 GPU·s/合格）'
                  : scenario === 'mem6'
                    ? '缩水 6 GiB × 7s：D 爆显存、B 超时 → 0 个方案可行！'
                    : '短输出 12 GiB × 7s (16 tok)：B (2.45 s) 与 D (2.37 s) 均可，D 仅快 0.08 s'}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 为什么过载时“跑得越多亏得越惨”？" tag="业务终极指标" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Q_i（质量合格指示）与 D_i（时限达标指示）</div>
                  两者都是 <code>0/1</code> 开关，中间用乘法 <code>·</code> 相连（等价逻辑“与”）：只有回答<strong>既正确（Q_i=1）又没超时（D_i=1）</strong>，分子才记 <code>+1</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>Σ（求和）与 T_obs（观测窗口时长）</div>
                  把观测窗口 <code>T_obs</code> 内所有“双达标”请求数相加，除以窗口总时长，单位为 <code>req/s</code>。
                </div>
              </div>
              <p>
                <strong>实测剪刀差对照：</strong>
                <code>4 req/s → 16 req/s</code> 时，机器完成量从 <code>2.33</code> 微升到 <code>2.38 req/s</code>，但大量请求在队列里白等超时（<code>D_i = 0</code>），Goodput 反而从 <strong><code>1.02</code> 暴跌到 <code>0.60 req/s</code>（−41%）</strong>，单合格能耗从 <code>652 J</code> 飙升至 <strong><code>1,083.7 J</code>（+66%）</strong>！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 8 Dual Ledger */}
      <MathDeepDive defaultOpen badge="默认展开 · 第 8 章终极双表" title="A/B/C/D 四方案总账 & RTX PRO 6000 实测效率校准表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>方案</th>
                <th>显存 (GiB)</th>
                <th>256 tok 耗时</th>
                <th>16 tok 耗时</th>
                <th>基准结论</th>
              </tr>
            </thead>
            <tbody>
              {FINALE_CONFIGS.map((r) => (
                <tr key={r.id}>
                  <td><strong style={{ color: r.color }}>{r.name}</strong></td>
                  <td className="mono">{`${r.memGiB.toFixed(2)}`}</td>
                  <td className="mono">{`${r.timeS.toFixed(2)} s`}</td>
                  <td className="mono">{`${r.time16S.toFixed(2)} s`}</td>
                  <td style={{ color: r.ok ? '#63d48c' : '#8c8a85' }}>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>2K 批大小</th>
                <th>每轮读取</th>
                <th>1792 GB/s 下界</th>
                <th>实测耗时</th>
                <th>MBU (带宽)</th>
                <th>MFU (Prefill)</th>
              </tr>
            </thead>
            <tbody>
              {RTX_PRO_6000_EFFICIENCY.map((r) => (
                <tr key={r.batch}>
                  <td><strong>{`Batch ${r.batch}`}</strong></td>
                  <td className="mono">{r.readGB}</td>
                  <td className="mono">{r.lbMs}</td>
                  <td className="mono">{r.measMs}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{r.mbu}</td>
                  <td className="mono" style={{ color: '#7ab3f8' }}>{r.mfu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 9 章《分布式推理》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              单实例已经压到极致了！下一步把“读长文（Prefill）”和“逐字吐（Decode）”拆开到不同机器池（PD 分离），看清多级 KV 池与弹性扩缩容。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch9')}>
            <span>前往第 9 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
