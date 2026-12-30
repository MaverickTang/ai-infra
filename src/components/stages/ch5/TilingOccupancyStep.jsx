import { useState } from 'react';
import {
  calcGemmTiling,
  calcSmOccupancy,
  calcTileTradeoff,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function TilingOccupancyStep() {
  const [threadsPerBlock, setThreadsPerBlock] = useState(256);
  const [regsPerThread, setRegsPerThread] = useState(128);
  const [smemKiB, setSmemKiB] = useState(97);
  const [loadsPerWarp, setLoadsPerWarp] = useState(4);

  const [tileSize, setTileSize] = useState(64);
  const [bwRatio, setBwRatio] = useState(0.7);

  const occ = calcSmOccupancy({ threadsPerBlock, regsPerThread, smemKiB, loadsPerWarp });
  const t32 = calcGemmTiling({ tileM: 32, tileN: 32 });
  const t64 = calcGemmTiling({ tileM: 64, tileN: 64 });
  const t128 = calcGemmTiling({ tileM: 128, tileN: 128 });
  const curTile = tileSize === 32 ? t32 : tileSize === 128 ? t128 : t64;
  const trade = calcTileTradeoff(bwRatio);

  const quotaBars = [
    { key: 'blk', label: '块槽位 (上限 32)', val: occ.byBlocks, color: '#7ab3f8' },
    { key: 'thr', label: '线程槽位 (上限 2048)', val: occ.byThreads, color: '#b497f8' },
    { key: 'reg', label: '寄存器 (上限 65,536)', val: occ.byRegs, color: '#d4735e' },
    { key: 'smem', label: '共享内存 (上限 228 KB)', val: occ.bySmem, color: '#eab354' },
  ];

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          HBM 又慢又费电，必须把大矩阵切成小块塞进片上 SMEM 反复复用；但切太大单个 SM 只能塞 1 块，切太小又会暴涨重读流量。判准不是硬凑 100% <strong>占用率（Occupancy）</strong>，而是看在途字节是否喂饱 <strong>Little 定律</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>SM</code>（Streaming Multiprocessor，流多处理器）/ <code>Warp</code>（32 线程锁步调度组）</span>
          <span><code>SMEM</code>（Shared Memory，片上共享内存）/ <code>Occupancy</code>（驻留占用率）</span>
          <span><code>Grid → Block → Warp → Thread</code> = 软件分级派发映射到硬件 SM 与寄存器</span>
        </div>
      </div>

      {/* Lab A: H100 SM 4D Quota + Little's Law */}
      <div className="panel-box">
        <div className="mono panel-kicker">资源木桶 · H100 单 SM 四维资源木桶 & Little 定律覆盖检验</div>

        <div className="sub-toolbar" style={{ marginBottom: 10 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>典型 SM 配置：</span>
          {[
            { id: 'base', label: 'H100 基准 (256线程/128寄存器/96K)', t: 256, r: 128, s: 96 },
            { id: 'hiocc', label: '高并发小块 (256/64/48K)', t: 256, r: 64, s: 48 },
            { id: 'heavy', label: '重寄存器 (512/128/128K)', t: 512, r: 128, s: 128 },
          ].map((p) => {
            const on = threadsPerBlock === p.t && regsPerThread === p.r && smemKiB === p.s;
            return (
              <button
                key={p.id}
                type="button"
                className={`seg-btn ${on ? 'active' : ''}`}
                onClick={() => { setThreadsPerBlock(p.t); setRegsPerThread(p.r); setSmemKiB(p.s); }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`每 Warp 挂起宽加载：${loadsPerWarp} 条 (512 B/条)`}</span>
          <input type="range" min="1" max="6" step="1" value={loadsPerWarp} onChange={(e) => setLoadsPerWarp(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 12 }}>
          {quotaBars.map((q) => {
            const isMin = q.val === occ.bSm;
            return (
              <div key={q.key} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: isMin ? q.color : 'var(--ink-muted)' }}>
                    {`${q.label}${isMin ? ' ← 木桶短板' : ''}`}
                  </strong>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${Math.min(100, (q.val / 16) * 100)}%`, background: isMin ? q.color : 'rgba(255,255,255,0.2)' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: isMin ? q.color : 'var(--ink-subtle)' }}>{`${q.val} 块`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="GPU 软件任务分级与硬件执行单元实时映射图">
            <defs>
              <marker id="ch5-occ-arr-down" viewBox="0 0 8 8" refX="4" refY="7" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M1 1 L4 7 L7 1" fill="none" stroke="#8c8a85" strokeWidth="1.2" />
              </marker>
              <marker id="ch5-occ-arr-right" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M1 1 L7 4 L1 7" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
              </marker>
            </defs>

            <text x="52" y="13" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">软件分级派发 → 硬件资源映射</text>
            <text x="728" y="13" textAnchor="end" fill="#eab354" fontSize="9" fontFamily="var(--mono)">
              {`当前短板：${occ.limiters.join(' / ')}`}
            </text>

            <text x="16" y="45" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">软件</text>
            <text x="16" y="104" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">硬件</text>

            {/* Software row */}
            <rect x="52" y="22" width="122" height="38" rx="6" fill="rgba(122,179,248,0.10)" stroke="#7ab3f8" strokeWidth="1.2" />
            <text x="113" y="38" textAnchor="middle" fill="#7ab3f8" fontSize="11" fontWeight="700" fontFamily="var(--mono)">Grid</text>
            <text x="113" y="52" textAnchor="middle" fill="#a19f9a" fontSize="8.8">整次 Kernel</text>

            <line x1="174" y1="41" x2="196" y2="41" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect x="198" y="22" width="194" height="38" rx="6" fill="rgba(180,151,248,0.10)" stroke="#b497f8" strokeWidth="1.2" />
            <text x="295" y="38" textAnchor="middle" fill="#b497f8" fontSize="11" fontWeight="700" fontFamily="var(--mono)">Block</text>
            <text x="295" y="52" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
              {`${threadsPerBlock} 线程 · ${threadsPerBlock / 32} Warps`}
            </text>

            <line x1="392" y1="41" x2="414" y2="41" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect x="416" y="22" width="146" height="38" rx="6" fill="rgba(82,209,160,0.10)" stroke="#52d1a0" strokeWidth="1.2" />
            <text x="489" y="38" textAnchor="middle" fill="#52d1a0" fontSize="11" fontWeight="700" fontFamily="var(--mono)">Warp (32)</text>
            <text x="489" y="52" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
              {`SM 活跃 ${occ.activeWarps} / ${occ.maxWarps}`}
            </text>

            <line x1="562" y1="41" x2="584" y2="41" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect x="586" y="22" width="142" height="38" rx="6" fill="rgba(212,115,94,0.10)" stroke="#d4735e" strokeWidth="1.2" />
            <text x="657" y="38" textAnchor="middle" fill="#d4735e" fontSize="11" fontWeight="700" fontFamily="var(--mono)">Thread</text>
            <text x="657" y="52" textAnchor="middle" fill="#a19f9a" fontSize="8.8">单个执行线程</text>

            {/* Vertical mapping arrows */}
            <line x1="113" y1="60" x2="113" y2="79" stroke="rgba(140,138,133,0.6)" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#ch5-occ-arr-down)" />
            <line x1="295" y1="60" x2="295" y2="79" stroke="rgba(140,138,133,0.6)" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#ch5-occ-arr-down)" />
            <line x1="489" y1="60" x2="489" y2="79" stroke="rgba(140,138,133,0.6)" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#ch5-occ-arr-down)" />
            <line x1="657" y1="60" x2="657" y2="79" stroke="rgba(140,138,133,0.6)" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#ch5-occ-arr-down)" />

            {/* Hardware row */}
            <rect x="52" y="81" width="122" height="42" rx="6" fill="rgba(122,179,248,0.06)" stroke="rgba(122,179,248,0.55)" strokeWidth="1.2" />
            <text x="113" y="98" textAnchor="middle" fill="#f2efe9" fontSize="10.5" fontWeight="700" fontFamily="var(--mono)">GPU</text>
            <text x="113" y="113" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">H100 · 132 SM</text>

            <line x1="174" y1="102" x2="196" y2="102" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect
              x="198"
              y="81"
              width="194"
              height="42"
              rx="6"
              fill={occ.limiters.includes('线程槽') || occ.limiters.includes('块槽') ? 'rgba(180,151,248,0.14)' : 'rgba(255,255,255,0.03)'}
              stroke={occ.limiters.includes('线程槽') || occ.limiters.includes('块槽') ? '#b497f8' : '#eab354'}
              strokeWidth={occ.limiters.includes('线程槽') || occ.limiters.includes('块槽') ? 1.8 : 1.2}
            />
            <text x="295" y="97" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
              {`SM（驻留 ${occ.bSm} 块 · ${occ.occPct.toFixed(0)}%）`}
            </text>
            <rect x="214" y="106" width="162" height="6" rx="3" fill="rgba(255,255,255,0.08)" />
            <rect x="214" y="106" width={Math.max(4, Math.min(162, (occ.occPct / 100) * 162))} height="6" rx="3" fill="#eab354" />

            <line x1="392" y1="102" x2="414" y2="102" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect
              x="416"
              y="81"
              width="146"
              height="42"
              rx="6"
              fill={occ.limiters.includes('共享内存') ? 'rgba(234,179,84,0.14)' : 'rgba(255,255,255,0.03)'}
              stroke={occ.limiters.includes('共享内存') ? '#eab354' : 'rgba(234,179,84,0.5)'}
              strokeWidth={occ.limiters.includes('共享内存') ? 1.8 : 1.2}
            />
            <text x="489" y="97" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
              {`SMEM (${smemKiB} KiB)`}
            </text>
            <rect x="430" y="106" width="118" height="6" rx="3" fill="rgba(255,255,255,0.08)" />
            <rect x="430" y="106" width={Math.max(4, Math.min(118, ((occ.bSm * smemKiB) / 228) * 118))} height="6" rx="3" fill="#eab354" />

            <line x1="562" y1="102" x2="584" y2="102" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" markerEnd="url(#ch5-occ-arr-right)" />

            <rect
              x="586"
              y="81"
              width="142"
              height="42"
              rx="6"
              fill={occ.limiters.includes('寄存器') ? 'rgba(212,115,94,0.16)' : 'rgba(255,255,255,0.03)'}
              stroke={occ.limiters.includes('寄存器') ? '#d4735e' : 'rgba(212,115,94,0.5)'}
              strokeWidth={occ.limiters.includes('寄存器') ? 1.8 : 1.2}
            />
            <text x="657" y="97" textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontWeight="700" fontFamily="var(--mono)">
              {`寄存器 (${regsPerThread}/线程)`}
            </text>
            <rect x="600" y="106" width="114" height="6" rx="3" fill="rgba(255,255,255,0.08)" />
            <rect x="600" y="106" width={Math.max(4, Math.min(114, ((occ.bSm * threadsPerBlock * regsPerThread) / 65536) * 114))} height="6" rx="3" fill="#d4735e" />
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单 SM 驻留块数 / 占用率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${occ.bSm} 块 · ${occ.occPct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Little 定律最低需求</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${(occ.bNeedBytes / 1000).toFixed(1)} KB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前在途字节能力</div>
            <div className="vlm-kpi-val" style={{ color: occ.coverage >= 1 ? '#63d48c' : '#d4735e' }}>
              {`${(occ.bHaveBytes / 1024).toFixed(0)} KiB (${occ.coverage.toFixed(2)}×)`}
            </div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          {occ.coverage >= 1
            ? `结论：就算占用率只有 ${occ.occPct.toFixed(0)}%，只要每个 Warp 挂起 ${loadsPerWarp} 条 128-bit 宽加载，在途字节仍高达需求的 ${occ.coverage.toFixed(2)} 倍——HBM 延迟被完全盖住！`
            : `警告：在途字节只有需求的 ${occ.coverage.toFixed(2)} 倍（< 1），显存管道没喂饱，请增加每 Warp 预取加载数或减小单块资源占用！`}
        </p>
      </div>

      {/* Lab B: GEMM 32^2 vs 64^2 vs 128^2 */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · GEMM 分块博弈（M=1024, K=4096, N=12288, k=32 · 理论下界 128 MiB）</div>

        <div className="sub-toolbar">
          {[32, 64, 128].map((sz) => (
            <button key={sz} type="button" className={`seg-btn ${tileSize === sz ? 'active' : ''}`} onClick={() => setTileSize(sz)}>
              {`分块 ${sz}×${sz}`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          {(() => {
            const tileH = tileSize === 32 ? 10 : tileSize === 64 ? 19 : 31;
            const tileW = tileSize === 32 ? 14 : tileSize === 64 ? 26 : 44;
            const gridDiv = tileSize === 32 ? 8 : tileSize === 64 ? 4 : 2;
            const stripY = 18;
            const stripX = 46;
            const cTileW = tileW * (156 / 160);
            const cStripX = stripX * (156 / 160);
            return (
              <svg viewBox="0 0 740 156" width="100%" role="img" aria-label="GEMM 分块复用示意图">
                {/* Matrix A */}
                <text x="82" y="27" textAnchor="middle" fill="#7ab3f8" fontSize="10" fontWeight="700" fontFamily="var(--mono)">A (8 MiB)</text>
                <rect x="24" y="36" width="116" height="76" rx="4" fill="rgba(122,179,248,0.06)" stroke="rgba(122,179,248,0.45)" strokeWidth="1.2" />
                {Array.from({ length: gridDiv - 1 }, (_, i) => {
                  const gy = 36 + ((i + 1) / gridDiv) * 76;
                  return <line key={i} x1="24" y1={gy} x2="140" y2={gy} stroke="rgba(122,179,248,0.14)" strokeWidth="0.8" />;
                })}
                <rect x="24" y={36 + stripY} width="116" height={tileH} fill="rgba(122,179,248,0.32)" stroke="#7ab3f8" strokeWidth="1.6" />
                <text x="82" y="130" textAnchor="middle" fill="#7ab3f8" fontSize="10" fontWeight="700" fontFamily="var(--mono)">{`A 重读 ${curTile.aReads}×`}</text>
                <text x="82" y="145" textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">{`N/n = ${curTile.aReads} 列块各读`}</text>

                <text x="158" y="80" textAnchor="middle" fill="#a19f9a" fontSize="16" fontFamily="var(--mono)">×</text>

                {/* Matrix W */}
                <text x="256" y="27" textAnchor="middle" fill="#eab354" fontSize="10" fontWeight="700" fontFamily="var(--mono)">W (96 MiB)</text>
                <rect x="176" y="36" width="160" height="76" rx="4" fill="rgba(234,179,84,0.06)" stroke="rgba(234,179,84,0.45)" strokeWidth="1.2" />
                {Array.from({ length: gridDiv - 1 }, (_, i) => {
                  const gx = 176 + ((i + 1) / gridDiv) * 160;
                  return <line key={i} x1={gx} y1="36" x2={gx} y2="112" stroke="rgba(234,179,84,0.14)" strokeWidth="0.8" />;
                })}
                <rect x={176 + stripX} y="36" width={tileW} height="76" fill="rgba(234,179,84,0.28)" stroke="#eab354" strokeWidth="1.6" />
                <text x="256" y="130" textAnchor="middle" fill="#eab354" fontSize="10" fontWeight="700" fontFamily="var(--mono)">{`W 重读 ${curTile.wReads}×`}</text>
                <text x="256" y="145" textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">{`M/m = ${curTile.wReads} 行块各读`}</text>

                <text x="355" y="80" textAnchor="middle" fill="#a19f9a" fontSize="16" fontFamily="var(--mono)">=</text>

                {/* Matrix C */}
                <text x="452" y="27" textAnchor="middle" fill="#52d1a0" fontSize="10" fontWeight="700" fontFamily="var(--mono)">{`C 输出块 ${tileSize}×${tileSize}`}</text>
                <rect x="374" y="36" width="156" height="76" rx="4" fill="rgba(82,209,160,0.05)" stroke="rgba(82,209,160,0.45)" strokeWidth="1.2" />
                {Array.from({ length: gridDiv - 1 }, (_, i) => {
                  const gy = 36 + ((i + 1) / gridDiv) * 76;
                  const gx = 374 + ((i + 1) / gridDiv) * 156;
                  return (
                    <g key={i}>
                      <line x1="374" y1={gy} x2="530" y2={gy} stroke="rgba(82,209,160,0.12)" strokeWidth="0.8" />
                      <line x1={gx} y1="36" x2={gx} y2="112" stroke="rgba(82,209,160,0.12)" strokeWidth="0.8" />
                    </g>
                  );
                })}
                <rect x={374 + cStripX} y={36 + stripY} width={cTileW} height={tileH} rx="2" fill="rgba(82,209,160,0.48)" stroke="#52d1a0" strokeWidth="1.8" />
                <text x="452" y="130" textAnchor="middle" fill="#52d1a0" fontSize="10" fontWeight="700" fontFamily="var(--mono)">{`单块 ${curTile.sKiB} KiB`}</text>
                <text x="452" y="145" textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">输出 C 仅写回 1× (24 MiB)</text>

                {/* Live telemetry card */}
                <rect x="548" y="20" width="178" height="120" rx="8" fill="rgba(255,255,255,0.03)" stroke="rgba(82,209,160,0.45)" strokeWidth="1.2" />
                <text x="562" y="39" fill="#52d1a0" fontSize="10.5" fontWeight="700" fontFamily="var(--mono)">{`当前 ${curTile.tileM}×${curTile.tileN} 账本`}</text>
                <text x="562" y="59" fill="#a19f9a" fontSize="9.2">A 重读次数</text>
                <text x="712" y="59" textAnchor="end" fill="#7ab3f8" fontSize="9.8" fontWeight="700" fontFamily="var(--mono)">{`${curTile.aReads}×`}</text>
                <text x="562" y="76" fill="#a19f9a" fontSize="9.2">W 重读次数</text>
                <text x="712" y="76" textAnchor="end" fill="#eab354" fontSize="9.8" fontWeight="700" fontFamily="var(--mono)">{`${curTile.wReads}×`}</text>
                <text x="562" y="93" fill="#a19f9a" fontSize="9.2">单块局部存储</text>
                <text x="712" y="93" textAnchor="end" fill="#f2efe9" fontSize="9.8" fontWeight="700" fontFamily="var(--mono)">{`${curTile.sKiB} KiB`}</text>
                <text x="562" y="110" fill="#a19f9a" fontSize="9.2">单 SM 驻留块</text>
                <text x="712" y="110" textAnchor="end" fill="#b497f8" fontSize="9.8" fontWeight="700" fontFamily="var(--mono)">{`${curTile.blocksPerSm} 块`}</text>
                <line x1="562" y1="118" x2="712" y2="118" stroke="rgba(255,255,255,0.1)" />
                <text x="637" y="133" textAnchor="middle" fill="#52d1a0" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
                  {`总流量 ${curTile.vMiB.toLocaleString()} MiB`}
                </text>
              </svg>
            );
          })()}
        </div>

        <div className="ch4-bar-list">
          {[t32, t64, t128].map((t) => {
            const active = t.tileM === tileSize;
            return (
              <div key={t.tileM} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: active ? '#52d1a0' : 'var(--ink-muted)' }}>
                    {`${t.tileM}×${t.tileN}（单块 ${t.sKiB} KiB · 驻留 ${t.blocksPerSm} 块）`}
                  </strong>
                  <span className="mono ch4-bar-sub">{`A 重读 ${t.aReads}× · W 重读 ${t.wReads}× · I=${t.arithIntensity.toFixed(1)} FLOP/B`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(t.vMiB / 6168) * 100}%`, background: active ? '#52d1a0' : 'rgba(122,179,248,0.45)' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: active ? '#52d1a0' : 'var(--ink-subtle)' }}>{`${t.vMiB.toLocaleString()} MiB`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`假设 128² 实测带宽是 64² 的：${(bwRatio * 100).toFixed(0)}%（盈亏门槛 50.4%）`}</span>
          <input type="range" min="0.3" max="1.0" step="0.02" value={bwRatio} onChange={(e) => setBwRatio(Number(e.target.value))} />
        </div>
        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: trade.win128 ? '#63d48c' : '#d4735e' }}>
            {`耗时比 T_128 / T_64 = ${trade.timeRatio.toFixed(2)}×`}
          </strong>
          <span>
            {trade.win128
              ? `（< 1，128² 胜出！虽然单 SM 只驻留 1 块，但流量砍半带来的收益压过了带宽折损。）`
              : `（> 1，64² 反赢！128² 并发掉太狠、带宽跌破 50.4% 门槛，省下的流量不够填坑。）`}
          </span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：占用率覆盖与 GEMM 分块流量 V(m,n)"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="Little 定律检验单 SM 在途字节覆盖"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{覆盖率} \ge 1`}
            tex={String.raw`\begin{aligned}
B_{\mathrm{have}} &= W_{\mathrm{active}} \times N_{\mathrm{load}} \times 512\text{ B} \\
&\ge R_{\mathrm{SM}} \times L
\end{aligned}`}
            summary="别光盯着 Occupancy 百分比。只要驻留的 Warp 数乘上每 Warp 并发挂起的宽加载字节数，大于单 SM 带宽份额乘以延迟（15.2 KB），显存管道就已经吃饱了！"
            liveStrip={<span className="mono">{`当前：${occ.activeWarps}×${loadsPerWarp}×512 = ${occ.bHaveBytes.toLocaleString()} B vs 需求 15,227 B（${occ.coverage.toFixed(2)}×）`}</span>}
          >
            <FormulaDetailFold title="每个符号含义（为什么 1 条加载是 512 B？）" tag="符号含义" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>W_active × N_load</div>单个 SM 活跃的 Warp（32 线程组）数量 × 每个 Warp 同时未返回的预取指令条数。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>512 B / 条</div>每个线程发 1 条 <code>128-bit (16 B)</code> 宽加载，32 个线程一齐发正好 <code>32 × 16 = 512 B</code>。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="确认单个 SM 不会被延迟饿死"
            to="核算分块尺寸 (m, n) 对 HBM 总流量的影响"
          >
            输出矩阵切得越碎，相邻块重复读取 A 和 W 的次数就成倍增加。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="GEMM 分块 HBM 实际总流量"
            tone="#52d1a0"
            shapeTex={String.raw`V(m,n) = \text{MiB}`}
            tex={String.raw`\begin{aligned}
V(m,n) &= \frac{N}{n}(2MK) + \frac{M}{m}(2KN) \\
&\quad + 2MN
\end{aligned}`}
            summary="整张 A（8 MiB）被同一行的 N/n 个列块各读一遍；整张 W（96 MiB）被同一列的 M/m 个行块各读一遍；输出 C（24 MiB）只写回一次。"
            liveStrip={<span className="mono">{`当前 ${curTile.tileM}×${curTile.tileN}：${curTile.aReads}×8 + ${curTile.wReads}×96 + 24 = ${curTile.vMiB.toLocaleString()} MiB`}</span>}
          >
            <FormulaDetailFold title="为什么单块局部存储是 2mk + 2kn + 4mn？" tag="符号含义" tone="#52d1a0">
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                BF16 的输入 A（<code>m×k</code>）和权重 W（<code>k×n</code>）每个元素占 <code>2 B</code>；FP32 的输出累加器（<code>m×n</code>）占 <code>4 B</code>。所以 <code>128×128</code> 光累加器就占了 <code>64 / 80 KiB</code>！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
