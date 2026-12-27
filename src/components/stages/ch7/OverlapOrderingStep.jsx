import { useState } from 'react';
import { OVERLAP_SCENARIOS } from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaStepCard } from '../../FormulaFlow.jsx';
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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① 好网络怎么把通信变成“0 毫秒”？</strong>
          反向算到最后 3 ms（<code>t_ready = 17 ms</code>）就提前把梯度扔进网络！只要通信 <code>1.3 ms</code> 在 20 ms 前跑完，端到端耗时<strong>纹丝不动 22.0 ms</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 别用一把全局锁绑死无关传输！</strong>
          只有“数据 A → 标志 B”需要 Release-Acquire 保序；跟它毫无关系的预取块 C 走独立通道紧跟 A 发，<strong>省下等待往返与阻塞的时间</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 网卡 256 KiB 缓存几台机器就爆？</strong>
          本机 16 进程时，传统 RoCE 两两状态 <code>8,224×N</code>，<strong>只连 23 个节点就爆 SRAM</strong>（每包多 +1,000 ns）；华为 UB 共享状态可撑到 <strong>2,428 个节点（105×）</strong>！
        </div>
      </div>

      {/* Lab A: 6-Scenario Compute-Comm Overlap Timeline */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 反向计算 (20 ms) + 梯度 AllReduce 重叠 6 工况时间线</div>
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
        <div className="mono panel-kicker">实验 B · 交接顺序放宽（A→B 独立于 C） & 网卡 256 KiB SRAM 溢出节点数</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!relaxed ? 'active' : ''}`} onClick={() => setRelaxed(false)}>
            强顺序绑死 (全局 Fence)
          </button>
          <button type="button" className={`seg-btn ${relaxed ? 'active' : ''}`} onClick={() => setRelaxed(true)}>
            精确依赖解耦 (Release-Acquire)
          </button>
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
            tex={String.raw`T_{\mathrm{step}} = \max(20,\; t_{\mathrm{ready}} + T_n) + 2`}
            summary="只要 t_ready + T_n ≤ 20 ms，通信就被计算 100% 掩盖；一旦慢卡迟到或网络拥塞让它冲破 20 ms，多出来的每一毫秒都直接砸在总步长上。"
            liveStrip={<span className="mono">{`当前：max(20, ${sc.tReady} + ${sc.tComm}) + 2 = ${totalMs.toFixed(1)} ms`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
