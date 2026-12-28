import { useState } from 'react';
import {
  PLACEMENT_OPTIONS,
  calcConditionalRemain,
  calcRolloutEgress,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function PlacementAndRlSchedStep() {
  const [placeId, setPlaceId] = useState('move');
  const [rolloutN, setRolloutN] = useState(6);
  const [elapsedS, setElapsedS] = useState(10);

  const selectedPlace = PLACEMENT_OPTIONS.find((p) => p.id === placeId) || PLACEMENT_OPTIONS[0];
  const eg = calcRolloutEgress({ instances: rolloutN });
  const rem = calcConditionalRemain({ elapsedS });

  const isMove = placeId === 'move';
  const isWait = placeId === 'wait';
  const isSpread = placeId === 'spread';
  const summaryText = isMove
    ? '把 8 核小任务迁去 Node 2 腾空 Node 1，新任务整机独占 4× H100'
    : isWait
      ? '不迁移、原地干等原 8 核任务跑完，4× H100 空等 12 s'
      : '强行跨节点凑卡，异构通信拉慢执行（20 s → 32 s）';

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          把轻量化沙箱拼进多机共享集群后，三个调度陷阱立刻冒头：GPU 与 CPU 碎片错位（迁走 8 核任务整理能比干等快 <strong>8 秒</strong>）、6 个 rollout 实例并发拉权重挤爆发送端 200G 出口（<strong>3.93 s</strong>）、以及用总体均值误判长尾验证任务（已跑 10s 的任务其实还剩 <strong>90.0 s</strong>）。
        </p>
        <div className="step-lead-meta">
          <span>术语速记：<code>SMT</code>（同步多线程/超线程）让两个线程共享同一物理核；<code>SCHED_IDLE</code> 是 Linux 最低优先级调度类，但挡不住同核兄弟线程争抢；<code>core scheduling</code> 禁止高低优任务同住一个物理核；<code>DistRS</code> 是按条件分布估计剩余时间的 RL 调度器。</span>
        </div>
      </div>

      {/* Lab A: Placement & SMT */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 例 11-3 碎片整理三方案对比 & SMT 同核干扰隔离</div>
        <div className="sub-toolbar">
          {PLACEMENT_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-btn ${placeId === p.id ? 'active' : ''}`}
              onClick={() => setPlaceId(p.id)}
            >
              {`${p.name} (${p.totalS}s)`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ margin: '10px 0 12px' }}>
          <svg viewBox="0 0 740 172" width="100%" role="img" aria-label="2 节点资源碎片整理拼图">
            <defs>
              <marker id="ch11-arrow-move" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,0.5 L7,4 L0,7.5 Z" fill="#63d48c" />
              </marker>
              <marker id="ch11-arrow-spread" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0.5 L7,4 L0,7.5 Z" fill="#d4735e" />
              </marker>
              <pattern id="ch11-wait-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="rgba(234,179,84,0.10)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#eab354" strokeWidth="1.8" opacity="0.45" />
              </pattern>
            </defs>

            {/* Top Header */}
            <text x="18" y="16" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              新来大任务需求：整台 Node 1（4× H100 同机高速互联）
            </text>
            <text x="722" y="16" textAnchor="end" fill={selectedPlace.color} fontSize="9.8" fontFamily="var(--mono)" fontWeight="600">
              {`当前方案：${selectedPlace.waitS}s + ${selectedPlace.runS}s = ${selectedPlace.totalS}s${isMove ? ' ✓' : ''}`}
            </text>

            {/* Node 1 Card */}
            <rect
              x="18"
              y="26"
              width="310"
              height="104"
              rx="5"
              fill="#141417"
              stroke={isMove ? '#63d48c' : isWait ? '#eab354' : '#d4735e'}
              strokeWidth="1.3"
            />
            <text x="30" y="43" fill="#f2efe9" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">Node 1</text>
            <text x="78" y="43" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">4× H100 · 原有 8 CPU 小任务碎片</text>

            {/* Node 1: 4x H100 GPU slots */}
            {[0, 1, 2, 3].map((idx) => {
              const gx = 30 + idx * 73;
              const gpuFill = isMove ? 'rgba(99,212,140,0.22)' : isWait ? 'url(#ch11-wait-hatch)' : 'rgba(212,115,94,0.20)';
              const gpuStroke = isMove ? '#63d48c' : isWait ? '#eab354' : '#d4735e';
              const gpuSub = isMove ? '独占运行' : isWait ? '空等 12s' : '被拆散';
              return (
                <g key={idx}>
                  <rect x={gx} y="54" width="67" height="30" rx="3" fill={gpuFill} stroke={gpuStroke} strokeWidth="1.1" />
                  <text x={gx + 33.5} y="67" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                    {`H100 #${idx + 1}`}
                  </text>
                  <text x={gx + 33.5} y="78" textAnchor="middle" fill={gpuStroke} fontSize="8" fontFamily="var(--mono)">
                    {gpuSub}
                  </text>
                </g>
              );
            })}

            {/* Node 1: CPU row (8-core fragment) */}
            <rect
              x="30"
              y="92"
              width="136"
              height="28"
              rx="3"
              fill={isMove ? 'rgba(99,212,140,0.06)' : isWait ? 'rgba(234,179,84,0.24)' : 'rgba(212,115,94,0.16)'}
              stroke={isMove ? '#63d48c' : isWait ? '#eab354' : '#d4735e'}
              strokeDasharray={isMove ? '4 3' : undefined}
              strokeWidth="1.1"
            />
            <text
              x="98"
              y="109"
              textAnchor="middle"
              fill={isMove ? '#63d48c' : isWait ? '#eab354' : '#d4735e'}
              fontSize="8.6"
              fontFamily="var(--mono)"
            >
              {isMove ? '8 CPU 原位已腾空' : isWait ? '8 CPU 小任务 (阻塞)' : '8 CPU 小任务 (未迁)'}
            </text>
            <rect
              x="172"
              y="92"
              width="144"
              height="28"
              rx="3"
              fill="#17171a"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            <text x="244" y="109" textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">
              {isMove ? '整机已就绪 · 20s' : isWait ? '整机被卡住 12s' : '剩余资源无法独占'}
            </text>

            {/* Bridge between Node 1 & Node 2 (x: 328..412, center 370) */}
            {isMove && (
              <g>
                <path
                  d="M328,106 C350,106 346,106 409,106"
                  fill="none"
                  stroke="#63d48c"
                  strokeWidth="2"
                  markerEnd="url(#ch11-arrow-move)"
                />
                <rect x="334" y="76" width="72" height="20" rx="3" fill="rgba(99,212,140,0.16)" stroke="#63d48c" strokeWidth="1" />
                <text x="370" y="89" textAnchor="middle" fill="#63d48c" fontSize="8.6" fontFamily="var(--mono)" fontWeight="600">
                  迁 8 核 · 4s
                </text>
              </g>
            )}
            {isWait && (
              <g>
                <line x1="338" y1="106" x2="402" y2="106" stroke="#6c6a66" strokeDasharray="3 4" strokeWidth="1.2" />
                <rect x="342" y="76" width="56" height="20" rx="3" fill="#17171a" stroke="#6c6a66" strokeWidth="1" />
                <text x="370" y="89" textAnchor="middle" fill="#8c8a85" fontSize="8.6" fontFamily="var(--mono)">
                  不迁移
                </text>
              </g>
            )}
            {isSpread && (
              <g>
                <path
                  d="M331,69 L409,69"
                  fill="none"
                  stroke="#d4735e"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                  markerStart="url(#ch11-arrow-spread)"
                  markerEnd="url(#ch11-arrow-spread)"
                />
                <rect x="336" y="78" width="68" height="20" rx="3" fill="rgba(212,115,94,0.16)" stroke="#d4735e" strokeWidth="1" />
                <text x="370" y="91" textAnchor="middle" fill="#d4735e" fontSize="8.6" fontFamily="var(--mono)" fontWeight="600">
                  跨机慢 ×1.6
                </text>
              </g>
            )}

            {/* Node 2 Card */}
            <rect
              x="412"
              y="26"
              width="310"
              height="104"
              rx="5"
              fill="#141417"
              stroke={isMove ? '#52d1a0' : isSpread ? '#d4735e' : 'rgba(255,255,255,0.16)'}
              strokeWidth="1.2"
            />
            <text x="424" y="43" fill="#f2efe9" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">Node 2</text>
            <text x="472" y="43" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">1× A100 · 32 CPU 富余</text>

            {/* Node 2: GPU row */}
            <rect
              x="424"
              y="54"
              width="92"
              height="30"
              rx="3"
              fill={isSpread ? 'rgba(212,115,94,0.22)' : '#17171a'}
              stroke={isSpread ? '#d4735e' : 'rgba(255,255,255,0.16)'}
              strokeWidth="1.1"
            />
            <text x="470" y="67" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">A100 #1</text>
            <text x="470" y="78" textAnchor="middle" fill={isSpread ? '#d4735e' : '#8c8a85'} fontSize="8" fontFamily="var(--mono)">
              {isSpread ? '跨机混跑' : '空闲辅卡'}
            </text>
            <rect
              x="522"
              y="54"
              width="188"
              height="30"
              rx="3"
              fill="rgba(255,255,255,0.02)"
              stroke="rgba(255,255,255,0.1)"
              strokeDasharray="3 3"
            />
            <text x="616" y="72" textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">
              {isSpread ? '异构 + 网络拖慢至 32s' : '算力档位低于 H100'}
            </text>

            {/* Node 2: 32 CPU (4 x 8-core blocks) */}
            {[0, 1, 2, 3].map((idx) => {
              const cx = 424 + idx * 73;
              const occupied = isMove && idx === 0;
              return (
                <g key={idx}>
                  <rect
                    x={cx}
                    y="92"
                    width="67"
                    height="28"
                    rx="3"
                    fill={occupied ? 'rgba(82,209,160,0.24)' : '#17171a'}
                    stroke={occupied ? '#52d1a0' : 'rgba(255,255,255,0.1)'}
                    strokeWidth="1.1"
                  />
                  <text
                    x={cx + 33.5}
                    y="109"
                    textAnchor="middle"
                    fill={occupied ? '#52d1a0' : '#8c8a85'}
                    fontSize="8.4"
                    fontFamily="var(--mono)"
                    fontWeight={occupied ? '600' : '400'}
                  >
                    {occupied ? '迁入 8核' : '8核 空余'}
                  </text>
                </g>
              );
            })}

            {/* Bottom Summary Strip */}
            <rect
              x="18"
              y="139"
              width="704"
              height="24"
              rx="4"
              fill={isMove ? 'rgba(99,212,140,0.10)' : isWait ? 'rgba(234,179,84,0.10)' : 'rgba(212,115,94,0.12)'}
              stroke={selectedPlace.color}
              strokeWidth="1"
            />
            <text x="30" y="154" fill="#f2efe9" fontSize="9.2" fontFamily="var(--mono)">
              {summaryText}
            </text>
            <text x="710" y="154" textAnchor="end" fill={selectedPlace.color} fontSize="9.4" fontFamily="var(--mono)" fontWeight="600">
              {`总耗时 ${selectedPlace.waitS}s+${selectedPlace.runS}s = ${selectedPlace.totalS}s${isMove ? ' ✓' : ''}`}
            </text>
          </svg>
        </div>

        <div className="ch4-bar-list">
          {PLACEMENT_OPTIONS.map((p) => {
            const isSelected = p.id === placeId;
            return (
              <div
                key={p.id}
                className="ch4-bar-row"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => setPlaceId(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPlaceId(p.id);
                  }
                }}
                style={{
                  cursor: 'pointer',
                  borderColor: isSelected ? p.color : undefined,
                  boxShadow: isSelected ? `inset 3px 0 0 ${p.color}` : undefined,
                  background: isSelected ? 'rgba(255,255,255,0.035)' : undefined,
                }}
              >
                <div className="ch4-bar-meta">
                  <strong style={{ color: p.color }}>{`${isSelected ? '▸ ' : ''}${p.name}`}</strong>
                  <span className="mono ch4-bar-sub">{`等待 ${p.waitS}s + 执行 ${p.runS}s · ${p.note}`}</span>
                </div>
                <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(p.totalS / 35) * 100}%`, background: p.color }} /></div>
                <div className="ch4-bar-val mono"><span style={{ color: p.color }}>{`${p.totalS}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
              </div>
            );
          })}
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          混合调度实测：仅开 SCHED_IDLE 时 BE 任务抢占 SMT 兄弟线程，LS 任务仍慢 +45%；开启 Linux core scheduling 后降为 +17%。且 V4.1 把 agent 循环移到不可抢占的 CPU 节点，彻底免除命令日志重放！
        </div>
      </div>

      {/* Lab B: Ex 11-4 Rollout Egress & DistRS Conditional Remaining Time */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 例 11-4 共享出口权重分发（16.38 GB/份） & DistRS 条件剩余时间</div>
        <div className="vlm-slider-row">
          <span className="mono">{`同时分发临时 rollout 实例数：${rolloutN} 个（总流量 ${eg.totalGB.toFixed(1)} GB · 瓶颈：${eg.bottleneck}）`}</span>
          <input type="range" min="1" max="12" step="1" value={rolloutN} onChange={(e) => setRolloutN(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单实例 50G 下界</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${eg.singleS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">200G 共享出口下界</div>
            <div className="vlm-kpi-val" style={{ color: eg.sharedS > eg.singleS ? '#d4735e' : '#52d1a0' }}>{`${eg.sharedS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">全部就绪下界 T_all</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${eg.totalS.toFixed(2)} s`}</div>
          </div>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`验证任务已执行时间 e = ${elapsedS} s（9 条 1s + 1 条 100s 长尾）`}</span>
          <input type="range" min="0" max="50" step="1" value={elapsedS} onChange={(e) => setElapsedS(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">错误估算（均值 − e）</div>
            <div className="vlm-kpi-val" style={{ color: '#8c8a85' }}>{`${rem.naiveRemain.toFixed(1)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">DistRS 条件剩余 E[S−e|S&gt;e]</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${rem.trueRemain.toFixed(1)} s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：共享出口下界与条件剩余时间">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="权重广播下界"
            tone="#eab354"
            shapeTex={String.raw`3.93\text{ s @ 6 实例}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{all}} &\ge \max\left(\frac{W}{B_{\mathrm{rx}}},\ \frac{nW}{B_{\mathrm{tx}}}\right)
\end{aligned}`}
            summary="实例少时卡在接收端 50G 网卡（2.62s）；n 超过 4 时发送端 200G 总出口立刻成为瓶颈，线性拉长等待。"
          >
            <FormulaDetailFold title="拐点 n = 4 是怎么算出来的？" tag="瓶颈切换" tone="#eab354" defaultOpen={false}>
              <p>令两项相等：<code>W / B_rx = nW / B_tx</code>，约去权重大小 <code>W</code> 得 <code>n = B_tx / B_rx = 200 / 50 = 4</code>。超过 4 个实例同时拉权重，瓶颈就从每台接收卡转移到唯一发送出口。</p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            实例起来之后还要等整批验证结束——下一条公式说明为啥不能拿总体平均数预估长尾。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="条件剩余时间期望"
            tone="#d4735e"
            shapeTex={String.raw`90.0\text{ s @ e=10}`}
            tex={String.raw`E[S - e \mid S > e]`}
            summary="一旦活过 1 秒，9 条短任务全排除掉了——幸存下来的 100% 是那条 100 秒怪兽任务！"
          >
            <FormulaDetailFold title="Naive 均值估算为什么会错得离谱？" tag="条件概率" tone="#d4735e" defaultOpen={false}>
              <p>普通均值 <code>10.9 s</code> 混进了 90% 的 1 秒短任务；而竖线 <code>| S &gt; e</code> 代表“已经确认它跑了 <code>e=10 s</code> 还没结束”，此时短任务已全部出局，剩余分布只剩下 <code>100 − 10 = 90.0 s</code>。</p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
