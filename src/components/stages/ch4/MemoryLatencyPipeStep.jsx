import { useState } from 'react';
import {
  CROSS_SM_SYNC_LADDER,
  calcLittleLaw,
  calcMultiSlotPipeline,
} from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

export default function MemoryLatencyPipeStep() {
  const [inFlight, setInFlight] = useState(4096);
  const [numSlots, setNumSlots] = useState(2);
  const [tCompute, setTCompute] = useState(128);

  const l4090 = calcLittleLaw({ peakBwGBs: 1008, latencyNs: 500, txBytes: 128, inFlight });
  const l5090 = calcLittleLaw({ peakBwGBs: 1792, latencyNs: 500, txBytes: 128, inFlight });
  const gainVs4090 = ((l5090.achievedBwGBs / l4090.achievedBwGBs) - 1) * 100;

  const pipe = calcMultiSlotPipeline({ numSlots, tXfer: 64, tLat: 128, tCompute, numBlocks: 4 });
  const maxTick = Math.max(1280, pipe.totalTicks);
  const slotColors = ['#7ab3f8', '#52d1a0', '#b497f8', '#eab354'];

  const padL = 78;
  const plotW = 636;
  const tx = (tick) => padL + (tick / maxTick) * plotW;

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={4} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#7ab3f8' }}>
        <div className="step-lead-meta">
          <span><code>Little 定律</code>= 管道在途字节数 = 带宽 × 往返延迟</span>
          <span><code>DMA / TMA</code>= Direct Memory Access / Tensor Memory Accelerator（不占算力核的异步搬运引擎）</span>
          <span><code>TMEM</code>= Tensor Memory（Blackwell 新增 256 KiB 片上累加器空间）</span>
          <span><code>GDDR7 / DRAM</code>= 消费级显存 / 动态随机存取主存</span>
          <span><code>GPC / DSMEM</code>= 图形处理簇 / 分布式共享内存</span>
        </div>
      </div>

      {/* Lab A: Little's Law RTX 4090 vs 5090 */}
      <div className="panel-box">
        <div className="mono panel-kicker">带宽填充 · Little 定律：带宽涨了 77.8%，在途请求 N_o 不够就吃不满！</div>

        <div className="ch4-stacked-wrap" style={{ marginBottom: 14 }}>
          <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', marginBottom: 5 }}>
            顺带看一眼 128×128×64 片上工作集（总 96 KiB）：
          </div>
          <div className="ch4-stacked-bar">
            <div style={{ width: '16.65%', background: '#7ab3f8' }} />
            <div style={{ width: '16.65%', background: '#52d1a0' }} />
            <div style={{ width: '66.7%', background: '#d4735e' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#7ab3f8' }}>■ 输入 A_tile 16 KiB (16.7%)</span>
            <span style={{ color: '#52d1a0' }}>■ 权重 B_tile 16 KiB (16.7%)</span>
            <span style={{ color: '#d4735e' }}>■ FP32 累加器 64 KiB (66.7%)</span>
          </div>
        </div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${inFlight === 2048 ? 'active' : ''}`} onClick={() => setInFlight(2048)}>
            并发不足 (2,048)
          </button>
          <button type="button" className={`seg-btn ${inFlight === 4096 ? 'active' : ''}`} onClick={() => setInFlight(4096)}>
            未调优旧核 (4,096)
          </button>
          <button type="button" className={`seg-btn ${inFlight === 7000 ? 'active' : ''}`} onClick={() => setInFlight(7000)}>
            吃满 5090 (7,000)
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`全卡同时在途读请求 N_o：${inFlight.toLocaleString()} 个（单事务 128 B · 延迟 500 ns）`}</span>
          <input type="range" min="1000" max="9000" step="128" value={inFlight} onChange={(e) => setInFlight(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 12 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#7ab3f8' }}>RTX 4090 (峰值 1,008 GB/s)</strong>
              <span className="mono ch4-bar-sub">{`跑满需 N_o ≥ ${l4090.requiredNo.toLocaleString()} (${l4090.requiredKB.toFixed(1)} KB)`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(l4090.achievedBwGBs / 1792) * 100}%`, background: '#7ab3f8' }} />
            </div>
            <div className="ch4-bar-val mono">
              <span>{`${l4090.achievedBwGBs.toFixed(1)} GB/s`}</span>
              <span style={{ color: l4090.latencyBound ? '#eab354' : '#63d48c' }}>{`${l4090.utilPct.toFixed(0)}%`}</span>
            </div>
          </div>

          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>RTX 5090 (峰值 1,792 GB/s)</strong>
              <span className="mono ch4-bar-sub">{`跑满需 N_o ≥ ${l5090.requiredNo.toLocaleString()} (${l5090.requiredKB.toFixed(1)} KB)`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(l5090.achievedBwGBs / 1792) * 100}%`, background: '#52d1a0' }} />
            </div>
            <div className="ch4-bar-val mono">
              <span>{`${l5090.achievedBwGBs.toFixed(1)} GB/s`}</span>
              <span style={{ color: l5090.latencyBound ? '#d4735e' : '#63d48c' }}>{`${l5090.utilPct.toFixed(0)}%`}</span>
            </div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: gainVs4090 < 20 ? '#d4735e' : '#63d48c' }}>
            {`当前 5090 相对 4090 实测提速：+${gainVs4090.toFixed(1)}%`}
          </strong>
          <span>
            {l5090.latencyBound
              ? `（硬件理论高出 +77.8%，但因为 N_o = ${inFlight.toLocaleString()} < 7,000，卡在延迟受限区，白白闲置了 ${(1792 - l5090.achievedBwGBs).toFixed(0)} GB/s 带宽！）`
              : '（在途请求已足够撑满物理管道，成功吃满 1,792 GB/s GDDR7 带宽！）'}
          </span>
        </div>
      </div>

      {/* Transition to Lab B */}
      <div className="panel-box">
        <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          从「宏观并发填满管道」推进到「单 SM 片上槽位排班」：就算总在途量够了，如果共享内存里只有 2 个槽位，数据还在飞、旧槽还没腾出来，计算核照样得停机等气泡。
        </p>
        <div className="mono panel-kicker">隐藏延迟 · 多槽异步预取甘特图（4 个数据块 · 发射 64 + 飞行 128 = 延迟 192 ticks）</div>

        <div className="sub-toolbar">
          {[1, 2, 3, 4].map((s) => (
            <button key={s} type="button" className={`seg-btn ${numSlots === s ? 'active' : ''}`} onClick={() => setNumSlots(s)}>
              {`${s} 个槽位${s === 2 ? ' (双缓冲)' : s === 3 ? ' (三缓冲)' : ''}`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${tCompute === 128 ? 'active' : ''}`} onClick={() => setTCompute(128)}>
            计算 t_c = 128
          </button>
          <button type="button" className={`seg-btn ${tCompute === 64 ? 'active' : ''}`} onClick={() => setTCompute(64)}>
            算力翻倍 t_c = 64
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 166" width="100%" role="img" aria-label="多槽异步搬移与计算重叠甘特图">
            {[0, 320, 640, 960, 1280].filter((t) => t <= maxTick).map((tick) => (
              <g key={tick}>
                <line x1={tx(tick)} y1="18" x2={tx(tick)} y2="128" stroke="rgba(255,255,255,0.06)" />
                <text x={tx(tick)} y="146" textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{tick}</text>
              </g>
            ))}

            <text x="68" y="42" textAnchor="end" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">DMA 发射</text>
            <text x="68" y="76" textAnchor="end" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">数据在途</text>
            <text x="68" y="110" textAnchor="end" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">矩阵计算</text>

            {pipe.blocks.map((b) => {
              const col = slotColors[b.slotIdx % slotColors.length];
              return (
                <g key={b.blockIdx}>
                  {/* Issue bar */}
                  <rect x={tx(b.issueStart)} y="26" width={Math.max(4, tx(b.issueEnd) - tx(b.issueStart))} height="24" fill={`${col}44`} stroke={col} strokeWidth="1" />
                  <text x={(tx(b.issueStart) + tx(b.issueEnd)) / 2} y="42" textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="var(--mono)">{`B${b.blockIdx}`}</text>

                  {/* In-flight bar */}
                  <rect x={tx(b.issueStart)} y="60" width={Math.max(4, tx(b.arriveAt) - tx(b.issueStart))} height="24" fill={`${col}1c`} stroke={col} strokeWidth="1" strokeDasharray="3 2" />
                  <text x={(tx(b.issueStart) + tx(b.arriveAt)) / 2} y="76" textAnchor="middle" fill={col} fontSize="8.5" fontFamily="var(--mono)">{`S${b.slotIdx}`}</text>

                  {/* Bubble before compute if any */}
                  {b.bubbleTicks > 0 && (
                    <rect
                      x={tx(b.compStart - b.bubbleTicks)}
                      y="94"
                      width={Math.max(4, tx(b.compStart) - tx(b.compStart - b.bubbleTicks))}
                      height="24"
                      fill="rgba(212,115,94,0.34)"
                      stroke="#d4735e"
                      strokeWidth="1"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Compute bar */}
                  <rect x={tx(b.compStart)} y="94" width={Math.max(4, tx(b.compEnd) - tx(b.compStart))} height="24" fill={`${col}88`} stroke={col} strokeWidth="1.2" />
                  <text x={(tx(b.compStart) + tx(b.compEnd)) / 2} y="110" textAnchor="middle" fill="#0b0b0c" fontSize="9" fontWeight="700" fontFamily="var(--mono)">{`B${b.blockIdx}`}</text>
                </g>
              );
            })}

            <text x={padL + plotW / 2} y="161" textAnchor="middle" fill="#8c8a85" fontSize="10">时钟周期（ticks）· 红色虚线框 = 计算核停机干等数据的气泡</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">4 块总耗时</div>
            <div className="vlm-kpi-val" style={{ color: pipe.totalBubbleTicks === 0 ? '#63d48c' : '#eab354' }}>
              {`${pipe.totalTicks} ticks`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">中途气泡停机</div>
            <div className="vlm-kpi-val" style={{ color: pipe.totalBubbleTicks === 0 ? '#63d48c' : '#d4735e' }}>
              {`${pipe.totalBubbleTicks} ticks`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">理论零气泡最少槽位</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${pipe.minSlots} 槽`}</div>
          </div>
        </div>
      </div>

      {/* Transition to Lab C */}
      <div className="panel-box">
        <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          走出单个 SM：当所有 188 个 SM 需要对齐进度时，跨芯片信号必须走物理连线，还会遇到测速时 L2 缓存骗人的常见陷阱。
        </p>
        <div className="mono panel-kicker">实测阶梯 · 跨 SM 同步延迟对照（RTX PRO 6000，188 个 SM）</div>
        <div className="ch4-bar-list">
          {CROSS_SM_SYNC_LADDER.map((row) => (
            <div key={row.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: row.color }}>{row.label}</strong>
                <span className="mono ch4-bar-sub">{row.scope}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${Math.max(4, (row.ns / 1004) * 100)}%`, background: row.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span>{`${row.ns} ns`}</span>
                <span style={{ color: row.color }}>{row.ns >= 663 ? '硬地板' : ''}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#eab354' }}>测速避坑 · L2 缓存假象（Address Reuse）：</strong>
          <span>
            现代 GPU 的 L2 Cache 高达 96 MB。如果循环测一个 32 MiB 权重层却一直复用同一块指针，Nsight Compute 会抓到 DRAM 真正读取只有 <strong>256 字节</strong>（全命中 L2 了！）。测真实带宽必须<strong>轮换大于 L2 的权重缓冲池</strong>。
          </span>
        </div>
        <div className="explain-grid">
          <div className="explain-card tone-kv">
            <h4 className="explain-card-title">用白话看懂：公路很宽为啥车流还是稀？</h4>
            <div className="explain-card-body">
              <p>
                显存延迟 <strong>500 ns</strong> 好比一条固定 500 米长的跨江大桥，带宽 <strong>1,792 GB/s</strong> 好比桥面宽度。如果你一次只派 <strong>4,096</strong> 辆小货车（每辆 128 B）上桥，桥面只占了 59%，算力核心自然跑不出标称 1.78× 的加速。
              </p>
              <p>
                片上槽位同理：在途包裹还没落地、旧箱子还没倒空，算力核只能停机发呆（红色气泡）。
              </p>
            </div>
          </div>
          <div className="explain-card tone-ok">
            <h4 className="explain-card-title">4 块数据多槽异步流水对照表</h4>
            <div className="data-table-wrap" style={{ marginTop: 4 }}>
              <table className="data-table is-compact">
                <thead>
                  <tr>
                    <th>配置</th>
                    <th>总耗时</th>
                    <th>气泡停机</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1 槽（t_c=128）</td>
                    <td className="mono">1,280 ticks</td>
                    <td className="mono" style={{ color: '#d4735e' }}>576 ticks</td>
                    <td>完全串行等数据</td>
                  </tr>
                  <tr>
                    <td>2 槽双缓冲</td>
                    <td className="mono">768 ticks</td>
                    <td className="mono" style={{ color: '#eab354' }}>64 ticks</td>
                    <td>槽位周转仍卡半拍</td>
                  </tr>
                  <tr>
                    <td>3 槽三缓冲</td>
                    <td className="mono" style={{ color: '#63d48c' }}>704 ticks</td>
                    <td className="mono" style={{ color: '#63d48c' }}>0 ticks</td>
                    <td>刚好实现零气泡</td>
                  </tr>
                  <tr>
                    <td>算力翻倍 t_c=64</td>
                    <td className="mono">4 槽才零气泡</td>
                    <td className="mono">0 ticks</td>
                    <td>核越快越需要更多槽</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Little 定律在途数 N_o 与最小槽位数 N_slots"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="内存系统的 Little 定律"
            tone="#7ab3f8"
            shapeTex={String.raw`N_o = \text{在途事务数}`}
            tex={String.raw`\begin{aligned}
R_{\mathrm{eff}} &\le \min\!\left(R_{\mathrm{peak}},\; \frac{N_o \times s}{L}\right) \\
N_o &\ge \left\lceil \frac{R_{\mathrm{target}} \times L}{s} \right\rceil
\end{aligned}`}
            summary="在延迟 L 这段时间窗口内，全卡最多只能收割 N_o 个包裹（每个 s 字节）。物理带宽再宽，如果并发请求不够，实际吞吐就会被右边的分式死死按住。"
            liveStrip={
              <span className="mono">
                {`当前 N_o=${inFlight}：窗口吞吐 ${l5090.windowBwGBs.toFixed(1)} GB/s（5090 峰值 1,792 GB/s 需 ≥7,000）`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号与 ÷ / × 含义" tag="符号 + 运算" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">R_peak × L</span>
                    <span className="formula-sym-text"><strong>管道物理容量</strong>：5090 峰值 <code>1,792 GB/s × 500 ns = 896 KB</code>——这是桥面上必须时刻飞着的字节总量。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">÷ s, ⌈·⌉</span>
                    <span className="formula-sym-text"><strong>换算事务数</strong>：每次显存缓存行事务 <code>s = 128 B</code> → <code>896,000 ÷ 128 = 7,000</code> 个同时在途请求。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">min(·)</span>
                    <span className="formula-sym-text"><strong>实际吞吐上限</strong>：在途请求只有 4,096 时，<code>4,096 × 128 B ÷ 500 ns = 1,048.6 GB/s</code>，比 4090 仅高约 4%！</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="看清显存接口的飞行延迟"
            to="换算片上共享内存要开几个异步缓冲槽"
          >
            一个槽位从发起预取到计算单元彻底算完释放，要被占用 (t_latency + t_c) 个周期；算力越快，需要的缓冲槽就越多。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="零气泡异步缓冲最小槽位数"
            tone="#52d1a0"
            shapeTex={String.raw`N_{\mathrm{slots}} = \text{槽数}`}
            tex={String.raw`\begin{aligned}
N_{\mathrm{slots}} &\ge \left\lceil \frac{t_{\mathrm{latency}} + t_c}{\max(t_{\mathrm{issue}}, t_c)} \right\rceil
\end{aligned}`}
            summary="分子是单个槽位的完整占用周期（飞行延迟 192 + 计算时间 t_c），分母是稳态下新块发射/消化的节拍。算出来 2.5 必须向上取整成 3 槽——所以 2 槽双缓冲才会冒出 64-tick 红气泡；如果计算核翻倍到 t_c=64，立刻就要升到 4 槽！"
            liveStrip={
              <span className="mono">
                {`当前：⌈(192 + ${tCompute}) ÷ max(64, ${tCompute})⌉ = ${pipe.minSlots} 槽`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号含义与为何算力翻倍反要更多槽？" tag="符号 + 反直觉" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">t_lat + t_c</span>
                    <span className="formula-sym-text"><strong>分子：单槽被锁死时长</strong>。一个槽位从发出 DMA（0）到到达（192）再到计算核读完释放（192 + t_c），全程不能被复用。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">max(t_issue, t_c)</span>
                    <span className="formula-sym-text"><strong>分母：稳态消化节拍</strong>。取发射间隔 <code>64</code> 与计算耗时 <code>t_c</code> 的较大值。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">算力翻倍例子</span>
                    <span className="formula-sym-text"><code>t_c=128</code> 时 <code>⌈(192+128)/128⌉ = 3</code> 槽；<code>t_c</code> 砍半到 <code>64</code> 后 <code>⌈(192+64)/64⌉ = 4</code> 槽，因为核吐太快而飞行时间仍是 192。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
