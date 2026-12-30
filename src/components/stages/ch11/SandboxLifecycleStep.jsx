import { useState } from 'react';
import {
  ENV_LOADING_MODES,
  calcPauseVsPreempt,
  calcPrewarm,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function SandboxLifecycleStep() {
  const [gapMode, setGapMode] = useState('short'); // 'short' (9s) | 'long' (7200s)
  const [leadL, setLeadL] = useState(2);
  const [hitH, setHitH] = useState(0.75);

  const pause = calcPauseVsPreempt({ gapS: gapMode === 'short' ? 9 : 7200, vmGiB: 2 });
  const pre = calcPrewarm({ P: 2, h: hitH, L: leadL, vmGiB: 2 });

  // P vs L prewarm overlap timeline SVG geometry
  const preP = 2;
  const padL = 56;
  const padR = 24;
  const plotW = 740 - padL - padR; // 660
  const tMin = -4.5;
  const tMax = 2.5; // span 7.0s
  const sx = (t) => padL + ((t - tMin) / (tMax - tMin)) * plotW;
  const tStart = -leadL;
  const tReady = preP - leadL;
  const waitDiff = Math.max(0, preP - leadL);
  const idleDiff = Math.max(0, leadL - preP);
  const isExact = leadL === preP;
  const isShort = leadL < preP;
  const caseColor = isExact ? '#63d48c' : isShort ? '#7ab3f8' : '#d4735e';
  const caseText = isExact
    ? '严丝合缝 · 0 等待 0 浪费'
    : isShort
      ? `到达后仍需干等 ${waitDiff.toFixed(1)} s`
      : `空转烧内存 ${idleDiff.toFixed(1)} s (${pre.idleMemGiBS.toFixed(2)} GiB·s)`;
  const pillW = isExact ? 168 : isShort ? 148 : 228;
  const focusMidT = isExact ? -1 : isShort ? waitDiff / 2 : -idleDiff / 2;
  const pillX = Math.max(padL, Math.min(740 - padR - pillW, sx(focusMidT) - pillW / 2));

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          沙箱瘦身靠三招：模板只读页共享能把 100 个 2 GiB 环境从 <strong>200.4 GiB</strong> 压到 <strong>13 GiB</strong>；等待太短（9 秒）暂停回收反而刚好填满切换开销（零收益），长抢占（2 小时）才大赚 <strong>799×</strong>；而预测预热必须卡在 <code>L ≤ P</code>，提前太久只会白占空闲内存。
        </p>
        <div className="step-lead-meta">
          <span><code>microVM</code>（Micro Virtual Machine，轻量微虚拟机）/ <code>COW</code>（Copy-on-Write，写时复制）</span>
          <span><code>DAX</code>（Direct Access，direct page sharing 直通共享只读镜像内存页）</span>
          <span><code>DAMON</code>（Linux 内存访问热度监控）/ <code>SpecBox</code>（预测预热沙箱机制）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>底层原理：为何 100 个沙箱只用 13 GiB 内存？</strong>
          <p>同一镜像启动的 100 个容器里，绝大多数操作系统库与 Python 依赖包都是<strong>只读且一模一样</strong>的。实测运行时仅读取镜像的 4%–13%。通过 <code>virtio-pmem DAX</code> 和写时复制（COW），宿主机物理内存只需保留 1 份模板页，各沙箱只为自己改写的那几兆字节单独申请新页。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>除了共享只读页，还可以把闲置沙箱“暂停落盘”或“预测预热”。但这俩机制都有物理门槛：暂停+恢复要花切换时间 <code>C_transition</code>，如果等模型只有 <code>9 s</code> 刚好抵消，一字节没省；而预热提前量 <code>L</code> 一旦超过启动准备时间 <code>P</code>，热好的沙箱只能空躺烧内存。</p>
        </div>
      </div>

      {/* Lab A: 100-env Loading Modes */}
      <div className="panel-box">
        <div className="mono panel-kicker">结构对照 · 例 11-2：100 个 2 GiB 沙箱模板加载内存对比（25 GbE 冷路径 0.86s / 热路径 0.17s）</div>
        <div className="ch4-bar-list">
          {ENV_LOADING_MODES.map((m) => (
            <div key={m.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: m.color }}>{m.name}</strong>
                <span className="mono ch4-bar-sub">{`${m.perEnvMiB} MiB/环境 · ${m.note}`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(m.total100GiB / 205) * 100}%`, background: m.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: m.color }}>{`${m.total100GiB.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>GiB</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          真实测量：DSec 抽查 C++/Go/Java/JS/Python 镜像（4–12 GB）运行时仅读 4%–13%；再配合 virtio-balloon + DAMON 回收冷页，累计内存面积再砍 20%！
        </div>
      </div>

      {/* Lab B: Pause vs Preemption & SpecBox Prewarm */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 暂停回收窗口对比 & SpecBox 预测预热时序（准备 P = 2 s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${gapMode === 'short' ? 'active' : ''}`} onClick={() => setGapMode('short')}>
            轮间等模型 (9 s 间隔)
          </button>
          <button type="button" className={`seg-btn ${gapMode === 'long' ? 'active' : ''}`} onClick={() => setGapMode('long')}>
            GPU 被抢占 (2 h = 7,200 s)
          </button>
        </div>
        <div className="vlm-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">保存 + 恢复总开销</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${pause.busyS} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">实际空出内存时长</div>
            <div className="vlm-kpi-val" style={{ color: pause.freeS > 0 ? '#63d48c' : '#d4735e' }}>{`${pause.freeS} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">收益 / 开销比</div>
            <div className="vlm-kpi-val" style={{ color: pause.freeRatio > 1 ? '#52d1a0' : '#d4735e' }}>{`${pause.freeRatio.toFixed(0)}×`}</div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginBottom: 8 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>预热策略预设：</span>
          {[
            { id: 'none', label: '无预热 (L=0s)', l: 0, h: 0.75 },
            { id: 'base', label: '基准 (L=2s · h=75%)', l: 2, h: 0.75 },
            { id: 'aggr', label: '激进 (L=3s · h=75%)', l: 3, h: 0.75 },
            { id: 'hi', label: '高命中 (L=2s · h=95%)', l: 2, h: 0.95 },
          ].map((p) => {
            const on = leadL === p.l && Math.abs(hitH - p.h) < 0.01;
            return (
              <button key={p.id} type="button" className={`seg-btn ${on ? 'active' : ''}`} onClick={() => { setLeadL(p.l); setHitH(p.h); }}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="svg-wrap wide-scroll" style={{ margin: '10px 0 12px' }}>
          <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="P 与 L 预测预热重叠时间条">
            <defs>
              <pattern id="ch11-idle-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="rgba(212,115,94,0.18)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#d4735e" strokeWidth="2.2" opacity="0.7" />
              </pattern>
            </defs>

            {/* Legend row */}
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="7" width="11" height="8" rx="1.5" fill="rgba(82,209,160,0.35)" stroke="#52d1a0" strokeWidth="1" />
              <text x={padL + 15} y="14" fill="#52d1a0">准备 P=2s</text>
              <rect x={padL + 92} y="7" width="11" height="8" rx="1.5" fill="rgba(122,179,248,0.32)" stroke="#7ab3f8" strokeWidth="1" />
              <text x={padL + 107} y="14" fill="#7ab3f8">干等 (P−L)</text>
              <rect x={padL + 188} y="7" width="11" height="8" rx="1.5" fill="url(#ch11-idle-hatch)" stroke="#d4735e" strokeWidth="1" />
              <text x={padL + 203} y="14" fill="#d4735e">空转 (L−P)</text>
              <text x={740 - padR} y="14" textAnchor="end" fill="#a19f9a">
                {`L=${leadL.toFixed(1)}s · P=2.0s · h=${(hitH * 100).toFixed(0)}%`}
              </text>
            </g>

            {/* Dynamic status callout pill */}
            <rect
              x={pillX}
              y="26"
              width={pillW}
              height="19"
              rx="4"
              fill={isExact ? 'rgba(99,212,140,0.14)' : isShort ? 'rgba(122,179,248,0.14)' : 'rgba(212,115,94,0.16)'}
              stroke={caseColor}
              strokeWidth="1"
            />
            <text
              x={pillX + pillW / 2}
              y="39"
              textAnchor="middle"
              fill={caseColor}
              fontSize="9.5"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              {caseText}
            </text>

            {/* Track background & left label */}
            <text x={padL - 8} y="69" textAnchor="end" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">命中路径</text>
            <rect x={padL} y="52" width={plotW} height="28" rx="3" fill="#17171a" stroke="rgba(255,255,255,0.08)" />

            {/* Case bars */}
            {isExact && (
              <g>
                <rect
                  x={sx(-preP)}
                  y="54"
                  width={sx(0) - sx(-preP)}
                  height="24"
                  rx="2.5"
                  fill="rgba(99,212,140,0.24)"
                  stroke="#63d48c"
                  strokeWidth="1.4"
                />
                <text x={sx(-preP / 2)} y="69" textAnchor="middle" fill="#63d48c" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
                  沙箱准备 2.0 s · 准点就绪
                </text>
              </g>
            )}

            {isShort && (
              <g>
                {leadL > 0 && (
                  <g>
                    <rect
                      x={sx(tStart)}
                      y="54"
                      width={sx(0) - sx(tStart)}
                      height="24"
                      rx="2"
                      fill="rgba(82,209,160,0.26)"
                      stroke="#52d1a0"
                      strokeWidth="1.2"
                    />
                    {leadL >= 1 && (
                      <text x={sx(tStart / 2)} y="69" textAnchor="middle" fill="#52d1a0" fontSize="9" fontFamily="var(--mono)">
                        {`提前 ${leadL.toFixed(1)}s`}
                      </text>
                    )}
                  </g>
                )}
                <rect
                  x={sx(0)}
                  y="54"
                  width={sx(tReady) - sx(0)}
                  height="24"
                  rx="2"
                  fill="rgba(122,179,248,0.28)"
                  stroke="#7ab3f8"
                  strokeWidth="1.3"
                />
                {waitDiff >= 1 && (
                  <text x={sx(tReady / 2)} y="69" textAnchor="middle" fill="#7ab3f8" fontSize="9" fontFamily="var(--mono)" fontWeight="600">
                    {`干等 ${waitDiff.toFixed(1)}s`}
                  </text>
                )}
              </g>
            )}

            {leadL > preP && (
              <g>
                <rect
                  x={sx(tStart)}
                  y="54"
                  width={sx(tReady) - sx(tStart)}
                  height="24"
                  rx="2"
                  fill="rgba(82,209,160,0.24)"
                  stroke="#52d1a0"
                  strokeWidth="1.2"
                />
                <text x={sx((tStart + tReady) / 2)} y="69" textAnchor="middle" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">
                  沙箱准备 P=2.0 s
                </text>
                <rect
                  x={sx(tReady)}
                  y="54"
                  width={sx(0) - sx(tReady)}
                  height="24"
                  rx="2"
                  fill="url(#ch11-idle-hatch)"
                  stroke="#d4735e"
                  strokeWidth="1.3"
                />
                {idleDiff >= 1 && (
                  <g>
                    <rect x={sx(tReady / 2) - 34} y="59" width="68" height="14" rx="2" fill="rgba(11,11,12,0.82)" />
                    <text x={sx(tReady / 2)} y="69" textAnchor="middle" fill="#d4735e" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                      {`空转 ${idleDiff.toFixed(1)}s`}
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Vertical dashed red arrival line at t = 0 */}
            <line x1={sx(0)} y1="46" x2={sx(0)} y2="96" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.6" />
            <polygon points={`${sx(0) - 4},46 ${sx(0) + 4},46 ${sx(0)},51`} fill="#d4735e" />

            {/* Axis baseline & ticks */}
            <line x1={padL} y1="88" x2={740 - padR} y2="88" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
            {[-4, -3, -2, -1, 0, 1, 2].map((t) => (
              <g key={t}>
                <line x1={sx(t)} y1="86" x2={sx(t)} y2="92" stroke={t === 0 ? '#d4735e' : 'rgba(255,255,255,0.2)'} strokeWidth="1" />
                <text
                  x={sx(t)}
                  y="104"
                  textAnchor="middle"
                  fill={t === 0 ? '#d4735e' : '#8c8a85'}
                  fontSize="9"
                  fontFamily="var(--mono)"
                  fontWeight={t === 0 ? '600' : '400'}
                >
                  {t > 0 ? `+${t}s` : `${t}s`}
                </text>
              </g>
            ))}

            {/* Bottom context note & arrival marker */}
            <text x={padL} y="122" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
              {`未命中 (${((1 - hitH) * 100).toFixed(0)}%) 仍需等满 P=2.0s → E[W]=${pre.expWaitS.toFixed(2)}s`}
            </text>
            <text x={sx(0)} y="122" textAnchor="middle" fill="#d4735e" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
              ↑ 工具调用到达 (t = 0)
            </text>
          </svg>
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">调用到达后期望等待 E[W]</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${pre.expWaitS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">过早准备白占内存</div>
            <div className="vlm-kpi-val" style={{ color: pre.idleMemGiBS > 0 ? '#d4735e' : '#63d48c' }}>
              {`${pre.idleMemGiBS.toFixed(2)} GiB·s`}
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：SpecBox 期望等待与暂停盈亏">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="预测预热的期望等待时间"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{s}`}
            tex={String.raw`\begin{aligned}
E[W] &= h\max(P-L, 0) + (1-h)P \\
&= P - h\min(P, L)
\end{aligned}`}
            summary="只要提前量 L 超过准备时间 P，min(P, L) 就锁死在 P——再提前只会多挂着空闲沙箱烧内存！"
            liveStrip={<span>{`当前 P=2, h=${hitH.toFixed(2)}, L=${leadL} → E[W]=${pre.expWaitS.toFixed(2)} s`}</span>}
          >
            <FormulaDetailFold title="符号逐项拆解：为何 L 从 2s 加到 3s 收益为 0？" tag="预热上限" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>h</code> 与 <code>1 − h</code></strong>：预测器猜对下一轮工具环境的命中概率（<code>0.75</code>）与猜错概率（<code>0.25</code>）。猜错时预热白做，必须重新等满 <code>P</code> 秒。</li>
                <li><strong><code>max(P − L, 0)</code> 与 <code>min(P, L)</code></strong>：命中时提前 <code>L</code> 秒最多抵消掉 <code>P</code> 秒准备时间；若 <code>L = 3s &gt; P = 2s</code>，多出来的 <code>1 s</code> 纯粹让热好的沙箱空躺烧内存。</li>
                <li><strong>化简直觉</strong>：<code>P − h·min(P, L)</code> 一眼看出——只有把命中率 <code>h</code> 提上去或压短 <code>P</code> 才能继续降等待。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            如果轮间状态不能落盘（如常驻后台数据库），那就不能每轮重建，只能靠“空闲够长才暂停”把成本赚回来。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="暂停释放内存的盈亏门槛"
            tone="#eab354"
            shapeTex={String.raw`\text{USD}`}
            tex={String.raw`p_M \cdot M \cdot G > C_{\mathrm{transition}}`}
            summary="空闲时长 G 越长越赚；当 G 小于保存+恢复时间（9s）时，省下的内存面积直接是 0。"
          >
            <FormulaDetailFold title="符号逐项拆解：何时值得把内存快照落盘？" tag="盈亏条件" tone="#eab354" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>p_M · M · G</code></strong>：<code>p_M</code> 是每 GiB·秒的内存租价，<code>M</code> 是释放容量（<code>2 GiB</code>），<code>G</code> 是实际空出内存的净空闲秒数。三者相乘得出“腾出内存省下的钱”。</li>
                <li><strong><code>C_transition</code></strong>：把状态保存到硬盘、需要时再恢复回来的一次性时间与 I/O 成本；只有当 <code>G</code> 远大于保存+恢复耗时（如抢占 <code>7,200 s</code>），暂停回收才大幅盈利。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
