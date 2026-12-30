import { useState } from 'react';
import { OVERLAP_SCENARIOS } from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function OverlapOrderingStep() {
  const [scId, setScId] = useState('hier');
  const [relaxed, setRelaxed] = useState(true);

  const sc = OVERLAP_SCENARIOS.find((s) => s.id === scId) || OVERLAP_SCENARIOS[1];
  const syncEnd = Math.max(sc.tComp, sc.tReady + sc.tComm);
  const totalMs = syncEnd + sc.tOpt;
  const exposedMs = Math.max(0, sc.tReady + sc.tComm - sc.tComp);
  const maxX = 28;
  const padL = 74;
  const plotW = 640;
  const tx = (ms) => padL + (ms / maxX) * plotW;

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          好网络不仅要快，还要能<strong>把通信藏进反向计算背后</strong>：只要分桶提前在 <code>17 ms</code> 发射且 <code>1.3 ms</code> 内跑完，总步长纹丝不动 <strong>22.0 ms</strong>；同时只对真正有依赖的“数据 A → 标志 B”做 Release-Acquire 保序，放开无关的预取块 C 避免全局锁阻塞。
        </p>
        <div className="step-lead-meta">
          <span><code>Overlap</code>（通信计算重叠）/ <code>Release-Acquire</code>（精确依赖保序原语，替代全局 Fence）</span>
          <span>口径说明：本节压力测试取每主机 <code>A = 16</code> 进程（两两建链状态随 <code>A²</code> 剧增），故 RoCE 仅 <strong>23 节点</strong>就爆 256 KiB SRAM（UB 撑到 <strong>2,428 节点</strong>）。</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>底层原理：为何“早发一点点”就能把通信时间归零？</strong>
          <p>反向传播从输出层往输入层逐层算出梯度，最先算好的那批梯度没必要等整张网全算完才传。按层分桶（Bucket）提前在 <code>17 ms</code> 发射梯度同步，只要在反向收尾前（<code>20 ms</code>）传完，通信耗时就会被计算<strong>100% 藏在背后</strong>。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>破局机制与工程代价</strong>
          <p>内存一致性上，强全局栅栏（Fence）会把毫无关系的预取块 C 也拦下来干等；改用 <strong>Release-Acquire</strong> 只锁住真正有先后因果的“数据 A → 标志 B”，释放独立流水并发。硬件代价则是网卡片上状态不能随节点数平方爆炸，否则缓存溢出退化回慢速主存。</p>
        </div>
      </div>

      {/* Lab A: 6-Scenario Compute-Comm Overlap Timeline */}
      <div className="panel-box">
        <div className="mono panel-kicker">时序重叠 · 反向计算 (20 ms) + 梯度 AllReduce 重叠 6 工况时间线</div>
        <div className="sub-toolbar">
          {OVERLAP_SCENARIOS.map((s) => (
            <button key={s.id} type="button" className={`seg-btn ${scId === s.id ? 'active' : ''}`} onClick={() => setScId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="计算与梯度通信重叠时间线">
            {[0, 5, 10, 15, 20, 25].map((t) => (
              <g key={t}>
                <line x1={tx(t)} y1="14" x2={tx(t)} y2="96" stroke="rgba(255,255,255,0.06)" />
                <text x={tx(t)} y="114" textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${t}ms`}</text>
              </g>
            ))}

            <text x="66" y="40" textAnchor="end" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">计算轨</text>
            <text x="66" y="76" textAnchor="end" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">通信轨</text>

            {/* Compute 0 -> 20 */}
            <rect x={tx(0)} y="24" width={tx(sc.tComp) - tx(0)} height="24" fill="rgba(122,179,248,0.42)" stroke="#7ab3f8" strokeWidth="1.2" />
            <text x={(tx(0) + tx(sc.tComp)) / 2} y="40" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">前向 + 反向 (20 ms)</text>

            {/* Optimizer */}
            <rect x={tx(syncEnd)} y="24" width={tx(totalMs) - tx(syncEnd)} height="24" fill="rgba(99,212,140,0.45)" stroke="#63d48c" strokeWidth="1.2" />
            <text x={(tx(syncEnd) + tx(totalMs)) / 2} y="40" textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">Opt</text>

            {/* Comm */}
            {sc.tComm > 0 && (
              <rect
                x={tx(sc.tReady)}
                y="60"
                width={Math.max(4, tx(sc.tReady + sc.tComm) - tx(sc.tReady))}
                height="24"
                fill={exposedMs > 0 ? 'rgba(212,115,94,0.45)' : 'rgba(82,209,160,0.45)'}
                stroke={exposedMs > 0 ? '#d4735e' : '#52d1a0'}
                strokeWidth="1.2"
              />
            )}
            {sc.tComm > 0 && (
              <text x={tx(sc.tReady) + 4} y="96" fill={exposedMs > 0 ? '#d4735e' : '#52d1a0'} fontSize="9" fontFamily="var(--mono)">
                {`${sc.tReady} → ${(sc.tReady + sc.tComm).toFixed(1)} ms`}
              </text>
            )}
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单步总耗时 T_step</div>
            <div className="vlm-kpi-val" style={{ color: exposedMs > 0 ? '#d4735e' : '#63d48c' }}>{`${totalMs.toFixed(1)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">暴露未隐藏的通信尾巴</div>
            <div className="vlm-kpi-val" style={{ color: exposedMs > 0 ? '#d4735e' : '#63d48c' }}>{`${exposedMs.toFixed(1)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">工况结论</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.82rem', color: sc.color }}>{sc.note}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Ordering Relaxation & NIC SRAM Overflow */}
      <div className="panel-box">
        <div className="mono panel-kicker">保序与状态 · 交接顺序放宽（A→B 独立于 C） & 网卡 256 KiB SRAM 溢出节点数</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!relaxed ? 'active' : ''}`} onClick={() => setRelaxed(false)}>
            强顺序绑死 (全局 Fence)
          </button>
          <button type="button" className={`seg-btn ${relaxed ? 'active' : ''}`} onClick={() => setRelaxed(true)}>
            精确依赖解耦 (Release-Acquire)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 148"
            width="100%"
            role="img"
            aria-label="A 到 B 依赖与独立预取块 C 的保序时序对比图"
          >
            <defs>
              <marker id="ch7-ord-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#7ab3f8" />
              </marker>
              <marker id="ch7-ord-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#52d1a0" />
              </marker>
              <marker id="ch7-ord-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4735e" />
              </marker>
            </defs>

            {/* Swimlane backgrounds */}
            <rect x="150" y="22" width="568" height="36" rx="5" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />
            <rect x="150" y="78" width="568" height="36" rx="5" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />

            {/* Lane labels */}
            <text x="140" y="38" textAnchor="end" fill="#f2efe9" fontSize="10.2" fontWeight="600" fontFamily="var(--mono)">主通道</text>
            <text x="140" y="51" textAnchor="end" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">(数据 A → 标志 B)</text>
            <text x="140" y="94" textAnchor="end" fill="#f2efe9" fontSize="10.2" fontWeight="600" fontFamily="var(--mono)">独立预取通道</text>
            <text x="140" y="107" textAnchor="end" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">(无关块 C)</text>

            {/* Block A (same in both modes) */}
            <rect x="162" y="27" width="106" height="26" rx="4" fill="rgba(122,179,248,0.34)" stroke="#7ab3f8" strokeWidth="1.3" />
            <text x="215" y="43.5" textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontWeight="600" fontFamily="var(--mono)">写数据 A</text>

            {/* Dependency A -> B */}
            <line x1="268" y1="40" x2="288" y2="40" stroke="#7ab3f8" strokeWidth="1.5" markerEnd="url(#ch7-ord-blue)" />

            {/* Block B */}
            <rect
              x="290"
              y="27"
              width="148"
              height="26"
              rx="4"
              fill={relaxed ? 'rgba(180,151,248,0.30)' : 'rgba(234,179,84,0.28)'}
              stroke={relaxed ? '#b497f8' : '#eab354'}
              strokeWidth="1.3"
            />
            <text x="364" y="43.5" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">标志 B（含确认往返）</text>

            {!relaxed ? (
              <g>
                {/* Global Fence barrier */}
                <line x1="278" y1="14" x2="278" y2="122" stroke="#d4735e" strokeWidth="2.4" strokeDasharray="4 2" />
                <rect x="216" y="4" width="124" height="16" rx="4" fill="rgba(212,115,94,0.22)" stroke="#d4735e" strokeWidth="1" />
                <text x="278" y="15" textAnchor="middle" fill="#f09b78" fontSize="8.8" fontWeight="600" fontFamily="var(--mono)">Global Fence 阻塞墙</text>

                {/* Wait release guide from end of B to start of C */}
                <line x1="438" y1="53" x2="438" y2="83" stroke="#eab354" strokeWidth="1.3" strokeDasharray="3 3" />

                {/* Idle wasted wait zone */}
                <rect x="282" y="83" width="152" height="26" rx="4" fill="rgba(212,115,94,0.10)" stroke="rgba(212,115,94,0.45)" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="290" y1="96" x2="426" y2="96" stroke="#d4735e" strokeWidth="1.3" strokeDasharray="4 3" markerStart="url(#ch7-ord-red)" markerEnd="url(#ch7-ord-red)" />
                <text x="358" y="127" textAnchor="middle" fill="#f09b78" fontSize="9" fontFamily="var(--mono)">浪费确认往返 · 最长拖慢 102 μs</text>

                {/* Delayed Block C */}
                <rect x="440" y="83" width="144" height="26" rx="4" fill="rgba(212,115,94,0.34)" stroke="#d4735e" strokeWidth="1.3" />
                <text x="512" y="99.5" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">预取块 C（被迫延后）</text>

                {/* Total span marker */}
                <line x1="584" y1="18" x2="584" y2="118" stroke="rgba(212,115,94,0.45)" strokeWidth="1" strokeDasharray="3 3" />
                <text x="650" y="99.5" textAnchor="middle" fill="#d4735e" fontSize="9.2" fontFamily="var(--mono)">无关 C 被连坐阻塞</text>
              </g>
            ) : (
              <g>
                {/* Narrow Release-Acquire constraint strictly between A and B */}
                <line x1="278" y1="20" x2="278" y2="62" stroke="#b497f8" strokeWidth="1.6" strokeDasharray="3 2" />
                <rect x="234" y="4" width="88" height="16" rx="4" fill="rgba(180,151,248,0.18)" stroke="#b497f8" strokeWidth="1" />
                <text x="278" y="15" textAnchor="middle" fill="#d7c7fc" fontSize="8.5" fontWeight="600" fontFamily="var(--mono)">仅约束 A→B</text>

                {/* Free launch arrow from A directly to C */}
                <path d="M 268 48 C 276 70, 278 96, 288 96" fill="none" stroke="#52d1a0" strokeWidth="1.6" strokeDasharray="3 2" markerEnd="url(#ch7-ord-green)" />

                {/* Concurrent Block C */}
                <rect x="290" y="83" width="148" height="26" rx="4" fill="rgba(82,209,160,0.34)" stroke="#52d1a0" strokeWidth="1.4" />
                <text x="364" y="99.5" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontWeight="600" fontFamily="var(--mono)">预取块 C（并发发射）</text>

                {/* Saved tail ghost outline */}
                <rect x="444" y="83" width="140" height="26" rx="4" fill="rgba(82,209,160,0.06)" stroke="rgba(82,209,160,0.45)" strokeWidth="1" strokeDasharray="4 3" />
                <text x="514" y="99.5" textAnchor="middle" fill="#63d48c" fontSize="9.2" fontFamily="var(--mono)">省下 B 的等待往返</text>

                <text x="650" y="99.5" textAnchor="middle" fill="#63d48c" fontSize="9.2" fontFamily="var(--mono)">零多余等待</text>
                <text x="364" y="127" textAnchor="middle" fill="#52d1a0" fontSize="9" fontFamily="var(--mono)">与 B 并行重叠 · 零多余等待</text>
              </g>
            )}

            {/* Time axis */}
            <line x1="150" y1="134" x2="706" y2="134" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <text x="714" y="137" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">t</text>
            <text x="150" y="145" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">示意时序（同比例因果对比）</text>
          </svg>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
          {relaxed
            ? '只约束 A→B 可见性；独立的预取块 C 走另一条通道紧跟 A 立即发出，不再干等 B 的确认往返！'
            : '全局栅栏把无关的 C 也锁在 B 后面，平白多等确认往返及前序阻塞（最长拖慢 102 μs）！'}
        </p>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">RoCE 两两 QP 爆缓存节点数</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>仅 23 个节点 (+1 μs)</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">UB Jetty 爆缓存节点数</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>2,428 个节点 (105×!)</div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步公式"
        title="展开逐步数学式解析：重叠单步耗时 T_step"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="反向计算与通信重叠公式"
            tone="#52d1a0"
            shapeTex={String.raw`\text{藏住就不花时间}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{step}} &= \max(20,\; t_{\mathrm{ready}} + T_n) + 2
\end{aligned}`}
            summary="只要 t_ready + T_n ≤ 20 ms，通信就被计算 100% 掩盖；一旦慢卡迟到或网络拥塞让它冲破 20 ms，多出来的每一毫秒都直接砸在总步长上。"
            liveStrip={<span className="mono">{`当前：max(20, ${sc.tReady} + ${sc.tComm}) + 2 = ${totalMs.toFixed(1)} ms`}</span>}
          >
            <FormulaDetailFold title="逐符号拆解：max 怎么衡量“通信藏没藏住”？" tag="重叠判据" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>20 ms（前向 + 反向计算轨）</div>
                  模型必须算完所有层才能更新权重，这是计算轨的硬底线。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>t_ready + T_n（通信轨完成时刻）</div>
                  <code>t_ready</code> 是第一桶梯度算好并提前发出的时刻（分桶越早越好），<code>T_n</code> 是网络归约耗时；两者相加即通信轨落地的时刻。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>max(·) 与 + 2（优化器步）</div>
                  优化器必须等<strong>计算和通信两条轨都完工</strong>才能启动（所以取 <code>max</code>），自身固定花 <code>2 ms</code>。
                </div>
              </div>
              <p>
                <strong>当前工况代入（{sc.name}）：</strong>
                通信落地 = <code>{sc.tReady} + {sc.tComm} = {(sc.tReady + sc.tComm).toFixed(1)} ms</code>；
                对比计算轨 <code>20.0 ms</code>，暴露尾巴 = <strong>{exposedMs.toFixed(1)} ms</strong>；总步长 = <code>{syncEnd.toFixed(1)} + 2 = {totalMs.toFixed(1)} ms</code>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
