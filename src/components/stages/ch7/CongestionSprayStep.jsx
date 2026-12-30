import { useState } from 'react';
import {
  calcIncastBuffers,
  calcPacketSpray,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

const ECMP_BUCKETS = [
  1, 0, 2, 1, 0, 3, 1, 0,
  1, 4, 0, 1, 2, 0, 1, 2,
  0, 1, 0, 3, 1, 1, 0, 2,
  1, 0, 2, 0, 1, 1, 0, 0,
]; // length = 32, sum = 32, max = 4

export default function CongestionSprayStep() {
  const [phaseAligned, setPhaseAligned] = useState(true);
  const [sendersN, setSendersN] = useState(64);
  const [paths, setPaths] = useState(8);

  const incast = calcIncastBuffers({ sendersN, portGBs: 50 });
  const spray = calcPacketSpray({ paths, msgMiB: 8, portGBs: 50 });

  // Lab A phase pulse + queue spike coordinates
  const pPadL = 62;
  const pPlotW = 650;
  const ptx = (ms) => pPadL + (ms / 50) * pPlotW;
  const ry = (gbs) => 94 - (gbs / 100) * 68;
  const qy = (gb) => 186 - (gb / 1.0) * 62;

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          平均利用率只有 40%，两个任务一旦撞在同一拍满速发包（相位对齐），20 ms 内就会在交换机里堆出 <strong>1.0 GB</strong> 队列打爆缓存 10 次；多机并行时 <strong>PFC 急刹车</strong>（<code>0.33 μs</code>，仅需 1 MB 缓冲）和 <strong>DCQCN 减速带</strong>（<code>20 μs</code>，硬扛要 62 MB）缺一不可，而 <strong>逐包喷洒</strong>则用来打破 ECMP 哈希碰撞（掉速至 <strong>28.3%</strong>），提速 <strong>5.8×</strong>。
        </p>
      </div>

      {/* Lab A: Phase Alignment & PFC vs DCQCN */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 周期重叠队列爆炸 & N-to-1 Incast 缓冲账本</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${phaseAligned ? 'active' : ''}`} onClick={() => setPhaseAligned(true)}>
            相位对齐 (同时发 20 ms → 爆 1.0 GB!)
          </button>
          <button type="button" className={`seg-btn ${!phaseAligned ? 'active' : ''}`} onClick={() => setPhaseAligned(false)}>
            错峰调度 (各发各的 → 0 积压)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 212"
            width="100%"
            role="img"
            aria-label="相位对齐与错峰调度的注入脉冲波形及交换机队列尖峰双联图"
          >
            {/* Shared vertical gridlines (0..50 ms) */}
            {[0, 10, 20, 30, 40, 50].map((t) => (
              <g key={t}>
                <line x1={ptx(t)} y1="22" x2={ptx(t)} y2="94" stroke="rgba(255,255,255,0.06)" />
                <line x1={ptx(t)} y1="122" x2={ptx(t)} y2="186" stroke="rgba(255,255,255,0.06)" />
                <text x={ptx(t)} y="203" textAnchor="middle" fill="#8c8a85" fontSize="9.2" fontFamily="var(--mono)">
                  {`${t} ms`}
                </text>
              </g>
            ))}

            {/* TOP TRACK: Injection rate 0 -> 100 GB/s */}
            <text x="54" y="31" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">100</text>
            <text x="54" y="62" textAnchor="end" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">50</text>
            <text x="54" y="95" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">0</text>
            <text x="12" y="54" fill="#d8d5cf" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">注入</text>
            <text x="12" y="66" fill="#8c8a85" fontSize="8.4" fontFamily="var(--mono)">GB/s</text>

            {/* Top axis frame */}
            <line x1={ptx(0)} y1="94" x2={ptx(50)} y2="94" stroke="rgba(255,255,255,0.18)" />
            <text x={ptx(0)} y="15" fill="#a19f9a" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              上轨 · 瞬时注入速率 (任务 A 50 GB/s + 任务 B 50 GB/s)
            </text>

            {/* Task A (always 0 -> 20 ms, 0 -> 50 GB/s) */}
            <rect
              x={ptx(0)}
              y={ry(50)}
              width={ptx(20) - ptx(0)}
              height={ry(0) - ry(50)}
              fill="rgba(122,179,248,0.44)"
              stroke="#7ab3f8"
              strokeWidth="1.2"
            />
            <text x={(ptx(0) + ptx(20)) / 2} y={ry(25) + 4} textAnchor="middle" fill="#f2efe9" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
              任务 A (50 GB/s)
            </text>

            {/* Task B (stacked on 0->20 if aligned, shifted to 20->40 if staggered) */}
            {phaseAligned ? (
              <g>
                <rect
                  x={ptx(0)}
                  y={ry(100)}
                  width={ptx(20) - ptx(0)}
                  height={ry(50) - ry(100)}
                  fill="rgba(180,151,248,0.46)"
                  stroke="#d4735e"
                  strokeWidth="2"
                />
                <text x={(ptx(0) + ptx(20)) / 2} y={ry(75) + 4} textAnchor="middle" fill="#ffe4dd" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
                  任务 B (叠至 100 GB/s!)
                </text>
                <text x={ptx(21.2)} y={ry(75) + 4} fill="#f09b78" fontSize="9.5" fontWeight="600" fontFamily="var(--mono)">
                  ← 超额 +50 GB/s 积压
                </text>
              </g>
            ) : (
              <g>
                <rect
                  x={ptx(20)}
                  y={ry(50)}
                  width={ptx(40) - ptx(20)}
                  height={ry(0) - ry(50)}
                  fill="rgba(180,151,248,0.44)"
                  stroke="#b497f8"
                  strokeWidth="1.2"
                />
                <text x={(ptx(20) + ptx(40)) / 2} y={ry(25) + 4} textAnchor="middle" fill="#f2efe9" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
                  任务 B (错峰 50 GB/s)
                </text>
                <text x={(ptx(20) + ptx(40)) / 2} y={ry(72)} textAnchor="middle" fill="#63d48c" fontSize="9.2" fontFamily="var(--mono)">
                  全程 ≤ 50 GB/s · 零超额
                </text>
              </g>
            )}

            {/* Egress line B = 50 GB/s */}
            <line
              x1={ptx(0)}
              y1={ry(50)}
              x2={ptx(50)}
              y2={ry(50)}
              stroke={phaseAligned ? '#eab354' : '#63d48c'}
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <text
              x={ptx(49.5)}
              y={ry(50) - 5}
              textAnchor="end"
              fill={phaseAligned ? '#eab354' : '#63d48c'}
              fontSize="9"
              fontWeight="600"
              fontFamily="var(--mono)"
            >
              出口带宽 B = 50 GB/s
            </text>

            {/* BOTTOM TRACK: Switch queue depth Q(t) 0 -> 1.0 GB */}
            <text x="54" y="128" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">1.0</text>
            <text x="54" y="159" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">0.5</text>
            <text x="54" y="188" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">0</text>
            <text x="12" y="152" fill="#d8d5cf" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">队列</text>
            <text x="12" y="164" fill="#8c8a85" fontSize="8.4" fontFamily="var(--mono)">GB</text>

            <text x={ptx(0)} y="114" fill="#a19f9a" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              下轨 · 交换机队列水位 Q(t)
            </text>
            <line x1={ptx(0)} y1="186" x2={ptx(50)} y2="186" stroke="rgba(255,255,255,0.18)" />

            {/* Switch buffer dashed line 100 MB (0.1 GB) */}
            <line
              x1={ptx(0)}
              y1={qy(0.1)}
              x2={ptx(50)}
              y2={qy(0.1)}
              stroke="rgba(212,115,94,0.85)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text x={ptx(49.5)} y={qy(0.1) - 20} textAnchor="end" fill="#d4735e" fontSize="8.6" fontFamily="var(--mono)">
              普通交换机总缓存 100 MB (0.1 GB)
            </text>
            <line
              x1={ptx(47)}
              y1={qy(0.1) - 17}
              x2={ptx(47)}
              y2={qy(0.1)}
              stroke="rgba(212,115,94,0.6)"
              strokeWidth="1"
            />

            {phaseAligned ? (
              <g>
                <polygon
                  points={`${ptx(0)},186 ${ptx(20)},${qy(1.0)} ${ptx(40)},186`}
                  fill="rgba(212,115,94,0.34)"
                  stroke="#d4735e"
                  strokeWidth="2.2"
                />
                <circle cx={ptx(20)} cy={qy(1.0)} r="4" fill="#d4735e" stroke="#171416" strokeWidth="1.2" />
                <text x={ptx(21.4)} y={qy(1.0) + 3} fill="#f09b78" fontSize="9.6" fontWeight="600" fontFamily="var(--mono)">
                  1.0 GB = 缓存 10×! · 拖慢至 40 ms
                </text>
                <text x={ptx(40)} y="176" textAnchor="middle" fill="#a19f9a" fontSize="8.2" fontFamily="var(--mono)">
                  泄洪完毕
                </text>
              </g>
            ) : (
              <g>
                <line x1={ptx(0)} y1="185" x2={ptx(50)} y2="185" stroke="#63d48c" strokeWidth="3.2" />
                <text x={ptx(20)} y="156" textAnchor="middle" fill="#63d48c" fontSize="10" fontWeight="600" fontFamily="var(--mono)">
                  零积压 · 20 ms 准时结束
                </text>
              </g>
            )}
          </svg>
        </div>

        <div className="lens-explain" style={{ marginBottom: 12 }}>
          <strong style={{ color: phaseAligned ? '#d4735e' : '#63d48c' }}>
            {phaseAligned ? '瞬时注入 100 GB/s vs 出口 50 GB/s → 积压 1.0 GB！' : '任意时刻注入 ≤ 50 GB/s → 队列常年为 0！'}
          </strong>
          <span>
            {phaseAligned ? '（平均利用率仍只有 40%，但两任务通信时间全从 20 ms 翻倍到 40 ms！）' : '（同样的总数据量、同样的平均利用率 40%，错开 20 ms 零排队。）'}
          </span>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`Incast 同时灌入发送端数 N：${sendersN} 路（每路 50 GB/s）`}</span>
          <input type="range" min="4" max="64" step="4" value={sendersN} onChange={(e) => setSendersN(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">PFC 0.33 μs 所需 Headroom</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>
              {incast.pfcHeadroomKB >= 1000 ? `${(incast.pfcHeadroomKB / 1000).toFixed(3)} MB` : `${incast.pfcHeadroomKB.toFixed(0)} KB`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">纯靠 DCQCN 20 μs 硬扛缓冲</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${incast.dcqcnAloneMB.toFixed(1)} MB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">两者所需缓冲差距</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>≈ 60.6×</div>
          </div>
        </div>
      </div>

      {/* Lab B: ECMP vs Packet Spraying */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · ECMP 哈希碰撞 (28.3%) vs 多路径逐包喷洒 (8 MiB 消息)</div>
        <div className="sub-toolbar">
          {[1, 2, 4, 8].map((p) => (
            <button key={p} type="button" className={`seg-btn ${paths === p ? 'active' : ''}`} onClick={() => setPaths(p)}>
              {`${p} 路径${p === 8 ? ' (提速 5.8×)' : ''}`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 188"
            width="100%"
            role="img"
            aria-label="ECMP 32 流哈希碰撞分布与多路径逐包喷洒对比"
          >
            {/* LEFT PANEL: ECMP 32-flow hash collision bar chart */}
            <rect x="12" y="10" width="342" height="168" rx="8" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.09)" />
            <text x="24" y="28" fill="#f2efe9" fontSize="10.2" fontWeight="600" fontFamily="var(--mono)">
              ECMP 32 流 → 32 等价链路哈希碰撞
            </text>

            {/* Y-axis ticks & grid */}
            {[0, 1, 2, 3, 4].map((v) => {
              const y = 138 - v * 22;
              return (
                <g key={v}>
                  <line
                    x1="40"
                    y1={y}
                    x2="340"
                    y2={y}
                    stroke={v === 1 ? '#52d1a0' : 'rgba(255,255,255,0.07)'}
                    strokeWidth={v === 1 ? '1.1' : '1'}
                    strokeDasharray={v === 1 ? '4 3' : undefined}
                  />
                  <text x="34" y={y + 3} textAnchor="end" fill={v === 1 ? '#52d1a0' : '#8c8a85'} fontSize="8.2" fontFamily="var(--mono)">
                    {v}
                  </text>
                </g>
              );
            })}
            <text x="340" y="28" textAnchor="end" fill="#52d1a0" fontSize="8" fontFamily="var(--mono)">--- 理想均摊 1.0</text>

            {/* 32 ECMP bucket bars */}
            {ECMP_BUCKETS.map((count, idx) => {
              const slotW = 296 / 32;
              const bx = 42 + idx * slotW;
              const bw = 6.2;
              const h = count === 0 ? 2 : count * 22;
              const by = 138 - h;
              const fill =
                count >= 4 ? '#d4735e'
                  : count === 3 ? '#eab354'
                    : count === 2 ? '#7ab3f8'
                      : count === 1 ? 'rgba(82,209,160,0.68)'
                        : 'rgba(255,255,255,0.12)';
              return (
                <g key={`ecmp-${idx}`}>
                  <rect x={bx} y={by} width={bw} height={h} rx="1" fill={fill}>
                    <title>{`链路 #${idx + 1}：落入 ${count} 条流`}</title>
                  </rect>
                  {count === 4 && (
                    <text x={bx + bw / 2} y={by - 4} textAnchor="middle" fill="#f09b78" fontSize="8.2" fontWeight="600" fontFamily="var(--mono)">
                      4 条流
                    </text>
                  )}
                </g>
              );
            })}

            <text x="183" y="160" textAnchor="middle" fill="#eab354" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              期望最拥挤 3.53 流 → 有效吞吐仅 28.3%
            </text>

            {/* RIGHT PANEL: Packet Spraying multi-path topology */}
            <rect x="386" y="10" width="342" height="168" rx="8" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.09)" />
            <text x="398" y="28" fill="#f2efe9" fontSize="10.2" fontWeight="600" fontFamily="var(--mono)">
              {`Packet Spraying · ${paths} 路逐包喷洒`}
            </text>

            {/* 8 candidate links */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const midY = 46 + i * 13.6;
              const active = i < paths;
              return (
                <g key={`spray-${i}`}>
                  <path
                    d={`M 474 94 Q 515 ${midY}, 557 ${midY} Q 599 ${midY}, 640 94`}
                    fill="none"
                    stroke={active ? '#52d1a0' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={active ? '2.2' : '1.1'}
                    strokeDasharray={active ? undefined : '3 4'}
                  />
                  {active && (
                    <rect x="546" y={midY - 4} width="22" height="8" rx="2" fill="#52d1a0" stroke="#13161b" strokeWidth="0.7" />
                  )}
                </g>
              );
            })}

            {/* Tx box */}
            <rect x="402" y="64" width="72" height="60" rx="6" fill="rgba(122,179,248,0.16)" stroke="#7ab3f8" strokeWidth="1.3" />
            <text x="438" y="90" textAnchor="middle" fill="#f2efe9" fontSize="11" fontWeight="600" fontFamily="var(--mono)">Tx</text>
            <text x="438" y="106" textAnchor="middle" fill="#7ab3f8" fontSize="9" fontFamily="var(--mono)">8 MiB</text>

            {/* Rx box */}
            <rect x="640" y="58" width="76" height="72" rx="6" fill="rgba(82,209,160,0.14)" stroke="#52d1a0" strokeWidth="1.3" />
            <text x="678" y="83" textAnchor="middle" fill="#f2efe9" fontSize="11" fontWeight="600" fontFamily="var(--mono)">Rx</text>
            <text x="678" y="99" textAnchor="middle" fill="#a19f9a" fontSize="8.2" fontFamily="var(--mono)">重排缓冲</text>
            <text x="678" y="113" textAnchor="middle" fill="#52d1a0" fontSize="9" fontWeight="600" fontFamily="var(--mono)">1.39 MB</text>

            <text x="557" y="160" textAnchor="middle" fill="#52d1a0" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
              {`当前耗时 ${spray.sprayUs.toFixed(1)} μs · 相对单路提速 ${spray.speedup.toFixed(1)}×`}
            </text>
          </svg>
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>单路径基准 (50 GB/s)</strong></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${spray.singleUs.toFixed(1)} μs`}</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>{`${paths} 路逐包喷洒`}</strong>
              <span className="mono ch4-bar-sub">8 路时仅需 1.39 MB 重排缓存</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(spray.sprayUs / spray.singleUs) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#52d1a0' }}>{`${spray.sprayUs.toFixed(1)} μs`}</span></div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#eab354' }}>ECMP 碰撞警示：</strong>
          <span>32 条流撞进 32 条等价路，最倒霉那条链路期望拥挤 <strong>3.53 条流</strong> → 全网有效吞吐暴跌到理论值的 <strong>28.3%</strong>！</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式"
        title="展开逐步数学式解析：队列积压 Q_max 与 PFC 反应极限"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="相位对齐积压峰值"
            tone="#eab354"
            shapeTex={String.raw`Q_{\max} = 1.0\text{ GB}`}
            tex={String.raw`Q_{\max} = (\lambda - B) \times \Delta t`}
            summary="两条 50 GB/s 流重叠 20 ms 时，净积压速率 λ−B = 50 GB/s，瞬间堆出 1.0 GB 队列（是普通交换机 100 MB 总缓存的 10 倍）。"
            liveStrip={
              <span className="mono">
                {phaseAligned
                  ? '相位对齐：(100 − 50) GB/s × 20 ms = 1,000 MB（打爆 100 MB 缓存 10×）'
                  : '错峰调度：任意时刻 λ ≤ 50 GB/s → Q_max = 0 MB'}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：队列就像“进水大于出水的蓄水池”" tag="积压公式" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>λ（瞬时总注入）与 B（出口速率）</div>
                  <code>λ</code> 是同一瞬间灌入同一出口的流量总和（两条 50 GB/s 撞车 = <code>100 GB/s</code>）；<code>B</code> 是出口能排走的速度（<code>50 GB/s</code>）。<code>λ − B</code> 就是每秒净积压的字节数。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>Δt（持续撞车时长）与 ×</div>
                  只要重叠持续 <code>Δt = 20 ms = 0.02 s</code>，池子里就会堆起 <code>(100 − 50) × 0.02 = 1.0 GB</code> 的未发出队列；若错峰让任一时刻 <code>λ ≤ B</code>，池子常年见底。
                </div>
              </div>
              <p>
                <strong>关键启示：</strong>监控报表里的“平均利用率 40%”掩盖了毫秒级突发撞车，排查丢包必须盯瞬时峰值 <code>λ − B</code> 而非平均值。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清队列涨得多快"
            to="算清刹车信号必须在多久内生效"
          >
            反应时间差 60 倍（0.33 vs 20 μs），直接决定需要 1 MB 还是 62 MB 缓冲。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="PFC 单跳急刹车缓冲下界"
            tone="#d4735e"
            shapeTex={String.raw`N=64 \to 1.023\text{ MB}`}
            tex={String.raw`\begin{aligned}
Q_{\mathrm{PFC}}(N) &= (N - 2) \times B \times T_{\mathrm{PFC}}
\end{aligned}`}
            summary="30 米光纤往返 300 ns + 当前在发 1500 B 帧尾 30 ns = 0.33 μs。64 路 Incast 仅需约 1 MB Headroom 就能零丢包稳住！"
            liveStrip={
              <span className="mono">
                {`当前 N=${sendersN} 路：PFC Headroom ${incast.pfcHeadroomKB >= 1000 ? `${(incast.pfcHeadroomKB / 1000).toFixed(3)} MB` : `${incast.pfcHeadroomKB.toFixed(0)} KB`} vs 纯 DCQCN ${incast.dcqcnAloneMB.toFixed(1)} MB`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 为什么写的是 (N − 2) 而不是 N？" tag="刹车距离" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>N − 2（净超额端口数）</div>
                  共 <code>N</code> 个端口同时往 1 个目标出口灌流：<code>1</code> 个端口本身就是出口（不含在注入内），另有 <code>1</code> 份速率可被出口自己实时排走，净积压路数就是 <code>N − 2</code>（如 64−2 = 62 路）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>B × T_PFC（单路在途刹车距离）</div>
                  发出 PFC 暂停帧后，<code>30 m</code> 光纤往返（<code>300 ns</code>）+ 正在发的 1500 B 帧尾（<code>30 ns</code>）= <code>0.33 μs</code> 内仍会飞来的数据。每路乘 <code>50 GB/s</code> 需 <code>16.5 KB</code>。
                </div>
              </div>
              <p>
                <strong>当前滑块代入（N = {sendersN} 路）：</strong>
                净超额注入速率 = <code>({sendersN} − 2) × 50 = {incast.netRateGBs.toLocaleString()} GB/s</code>；
                乘 <code>0.33 μs</code> = <strong>{incast.pfcHeadroomKB >= 1000 ? `${(incast.pfcHeadroomKB / 1000).toFixed(3)} MB` : `${incast.pfcHeadroomKB.toFixed(0)} KB`}</strong>（若改靠端到端 DCQCN <code>20 μs</code> 回路硬扛，则暴涨约 <strong>60.6×</strong> 到 <strong>{incast.dcqcnAloneMB.toFixed(1)} MB</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
