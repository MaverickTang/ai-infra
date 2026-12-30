import { useState } from 'react';
import {
  REMOTE_64B_STAGES,
  REMOTE_64B_TOTALS,
  calcRemoteVsStage,
  calcTripleThroughputWall,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

const STAGE_COLORS = [
  '#b497f8', // ① 软件写 WQE
  '#e08e5a', // ② 敲门铃 Doorbell (PCIe)
  '#d4735e', // ③ 网卡 DMA 读描述符 (PCIe)
  '#7ab3f8', // ④ 协议+光纤+交换机
  '#c95c48', // ⑤ 远端 DMA 读 HBM (PCIe)
  '#eab354', // ⑥ 返回写本地 HBM (PCIe)
  '#f09b78', // ⑦ 写 CQE 并轮询 (PCIe)
];

const STAGE_SHORT_TEXT = ['①', '②', '③', '④', '⑤', '⑥', '⑦'];
const STAGE_LEGEND = [
  { label: '① 软件写 WQE', color: '#b497f8', x: 18, y: 194 },
  { label: '② 敲门铃 Doorbell (PCIe)', color: '#e08e5a', x: 146, y: 194 },
  { label: '③ 网卡 DMA 读描述符 (PCIe)', color: '#d4735e', x: 344, y: 194 },
  { label: '④ 协议+光纤+交换机', color: '#7ab3f8', x: 558, y: 194 },
  { label: '⑤ 远端 DMA 读 HBM (PCIe)', color: '#c95c48', x: 18, y: 214 },
  { label: '⑥ 返回写本地 HBM (PCIe)', color: '#eab354', x: 244, y: 214 },
  { label: '⑦ 写 CQE 并轮询 (PCIe)', color: '#f09b78', x: 468, y: 214 },
];

export default function RemoteReadWallStep() {
  const [reuseCount, setReuseCount] = useState(5);
  const [sparseMode, setSparseMode] = useState(true);
  const [msgBytes, setMsgBytes] = useState(256);
  const [proto, setProto] = useState('roce'); // 'roce' | 'ub'

  const rs = calcRemoteVsStage({ reuseCount, sparseRatio: sparseMode ? 0.1 : 1.0 });
  const deltaNs = proto === 'roce' ? 18.6 : 6.2;
  const wall = calcTripleThroughputWall({ msgBytes, slots: 391, rttUs: 2.0, bwGBs: 50, deltaNs });

  const maxNs = REMOTE_64B_TOTALS.roce; // 2222
  const plotX = 148;
  const plotW = 524;
  const sx = (ns) => plotX + (ns / maxNs) * plotW;

  const barRows = [
    { id: 'roce', label: 'PCIe RoCE', total: REMOTE_64B_TOTALS.roce, color: '#d4735e', key: 'roce', y: 46 },
    { id: 'ubAsync', label: 'UB Async', total: REMOTE_64B_TOTALS.ubAsync, color: '#eab354', key: 'ubAsync', y: 84 },
    { id: 'ubLoad', label: 'UB Load', total: REMOTE_64B_TOTALS.ubLoad, color: '#63d48c', key: 'ubLoad', y: 122 },
  ].map((row) => {
    let cursor = 0;
    const segs = REMOTE_64B_STAGES.map((st, idx) => {
      const val = st[row.key];
      const x = sx(cursor);
      cursor += val;
      const w = (val / maxNs) * plotW;
      const isDarkText = idx === 3 || idx === 5 || idx === 6;
      return {
        idx,
        stage: st.stage,
        val,
        x,
        w,
        color: STAGE_COLORS[idx],
        textColor: isDarkText ? '#111318' : '#f7f5f0',
      };
    });
    return { ...row, segs };
  });

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          读 64 B 远端数据竟花掉 <strong>2,222 ns</strong>，真凶不是光纤太慢，而是外设 RoCE 网卡为了搬这 64 字节来回<strong>横穿 5 次 PCIe（1,650 ns = 74.3%）</strong>；华为 UB Load 直接压到 <strong>419 ns</strong>。而且就算给足 <code>391</code> 个在途槽位，只要单包发射间隔 <code>δ = 18.6 ns</code> 卡死，256 B 小消息仍会被 <strong>发射率墙 m/δ</strong> 封顶在 <strong>13.76 GB/s</strong>（稀疏 10% 复用时，远端读划算阈值还会从 <code>r ≥ 2</code> 跳到 <code>r ≥ 11</code>）。
        </p>
        <div className="step-lead-meta">
          <span>
            生活类比一次读懂硬件词：<strong>WQE</strong>（Work Queue Element，工作队列项 = 写好地址的“取件工单”）· <strong>Doorbell</strong>（门铃 = 喊快递员来收单）· <strong>DMA</strong>（Direct Memory Access，直接内存访问 = 快递员自己进仓库取货不惊动经理 CPU）· <strong>CQE</strong>（Completion Queue Element，完成队列项 = 盖章的“签收单”）· <strong>Tag</strong>（Non-Posted Read Tag，在途读标签 = 最多同时发出的取件号码牌）。
          </span>
        </div>
      </div>

      {/* Lab A: 64B Remote Read 7-stage breakdown + Reuse Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 64 B 远程读取 7 阶段纳秒拆解（RoCE vs UB Async vs UB Load）</div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg
            viewBox="0 0 740 226"
            width="100%"
            role="img"
            aria-label="64 B 远程读取 7 阶段纳秒堆叠水平条对比"
          >
            {/* Gridlines & X-axis ticks */}
            {[0, 500, 1000, 1500, 2000, 2222].map((tick) => {
              const x = sx(tick);
              const anchor = tick === 2222 ? 'start' : 'middle';
              const txOffset = tick === 2222 ? -2 : 0;
              return (
                <g key={tick}>
                  <line
                    x1={x}
                    y1="40"
                    x2={x}
                    y2="156"
                    stroke={tick === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}
                    strokeWidth="1"
                    strokeDasharray={tick === 0 ? undefined : '2 3'}
                  />
                  <text
                    x={x + txOffset}
                    y="170"
                    textAnchor={anchor}
                    fill={tick === 2222 ? '#f09b78' : '#8c8a85'}
                    fontSize="8.8"
                    fontFamily="var(--mono)"
                  >
                    {tick === 2222 ? '2222 ns' : tick}
                  </text>
                </g>
              );
            })}

            {/* PCIe 5-crossing bracket callout above RoCE bar */}
            <path
              d={`M ${sx(120)} 42 L ${sx(120)} 34 L ${sx(770)} 34 L ${sx(770)} 42`}
              fill="none"
              stroke="#d4735e"
              strokeWidth="1.2"
            />
            <path
              d={`M ${sx(1222)} 42 L ${sx(1222)} 34 L ${sx(2222)} 34 L ${sx(2222)} 42`}
              fill="none"
              stroke="#d4735e"
              strokeWidth="1.2"
            />
            <line
              x1={(sx(120) + sx(770)) / 2}
              y1="34"
              x2={(sx(120) + sx(770)) / 2}
              y2="24"
              stroke="rgba(212,115,94,0.55)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <line
              x1={(sx(1222) + sx(2222)) / 2}
              y1="34"
              x2={(sx(1222) + sx(2222)) / 2}
              y2="24"
              stroke="rgba(212,115,94,0.55)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <line
              x1={(sx(120) + sx(770)) / 2}
              y1="24"
              x2={(sx(1222) + sx(2222)) / 2}
              y2="24"
              stroke="rgba(212,115,94,0.55)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <rect x="278" y="8" width="286" height="19" rx="9" fill="#171416" stroke="#d4735e" strokeWidth="1" />
            <text x="421" y="21" textAnchor="middle" fill="#f09b78" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              RoCE 5 次 PCIe 横穿合计 1,650 ns (74.3%)
            </text>

            {/* Stacked Horizontal Bars */}
            {barRows.map((row) => (
              <g key={row.id}>
                <text x={plotX - 10} y={row.y + 13} textAnchor="end" fill={row.color} fontSize="10.8" fontWeight="600" fontFamily="var(--mono)">
                  {row.label}
                </text>
                <text x={plotX - 10} y={row.y + 24} textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                  {`(${row.total.toLocaleString()} ns)`}
                </text>

                {/* Track background */}
                <rect x={plotX} y={row.y} width={plotW} height="28" rx="4" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.06)" />

                {/* Colored segments */}
                {row.segs.map((seg) => {
                  if (seg.val <= 0) return null;
                  const showLabel = seg.w >= 38;
                  return (
                    <g key={`${row.id}-${seg.idx}`}>
                      <rect
                        x={seg.x}
                        y={row.y + 1}
                        width={Math.max(1.2, seg.w - 0.8)}
                        height="26"
                        rx="2"
                        fill={seg.color}
                      >
                        <title>{`${row.label} · ${seg.stage}: ${seg.val} ns`}</title>
                      </rect>
                      {showLabel && (
                        <text
                          x={seg.x + seg.w / 2}
                          y={row.y + 18}
                          textAnchor="middle"
                          fill={seg.textColor}
                          fontSize="9.2"
                          fontWeight="600"
                          fontFamily="var(--mono)"
                        >
                          {`${STAGE_SHORT_TEXT[seg.idx]} ${seg.val}`}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Right-hand total label */}
                <text
                  x={sx(row.total) + 7}
                  y={row.y + 18}
                  fill={row.color}
                  fontSize="9.4"
                  fontWeight="600"
                  fontFamily="var(--mono)"
                >
                  {`${row.total.toLocaleString()} ns`}
                </text>
              </g>
            ))}

            {/* 7-color legend */}
            <line x1="16" y1="180" x2="724" y2="180" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            {STAGE_LEGEND.map((item) => (
              <g key={item.label}>
                <rect x={item.x} y={item.y - 8} width="9" height="9" rx="2" fill={item.color} />
                <text x={item.x + 13} y={item.y} fill="#b8b5af" fontSize="8.8" fontFamily="var(--mono)">
                  {item.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: '#d4735e' }}>读图要点：</strong>
          <span>
            {`PCIe RoCE 仅协议+光纤本身只花 452 ns，其余 `}
            <strong>{`${REMOTE_64B_TOTALS.rocePcie} ns (74.3%)`}</strong>
            {` 全耗在 5 次 PCIe 横穿（②③⑤⑥⑦）；UB Load 把外设搬运全抹平，总延迟直接从 2,222 ns 压到 419 ns（快 5.3×）。`}
          </span>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${!sparseMode ? 'active' : ''}`} onClick={() => setSparseMode(false)}>
            全量读 144 MiB (r* ≥ 2)
          </button>
          <button type="button" className={`seg-btn ${sparseMode ? 'active' : ''}`} onClick={() => setSparseMode(true)}>
            稀疏读 10% (r* ≥ 11)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`后续复用次数 r：${reuseCount} 次（当前推荐：${rs.winner}）`}</span>
          <input type="range" min="1" max="20" step="1" value={reuseCount} onChange={(e) => setReuseCount(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">直接远程按需读</div>
            <div className="vlm-kpi-val" style={{ color: rs.directMs <= rs.stageMs ? '#63d48c' : '#d4735e' }}>{`${rs.directMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">先整块搬回本地 HBM</div>
            <div className="vlm-kpi-val" style={{ color: rs.stageMs < rs.directMs ? '#63d48c' : '#eab354' }}>{`${rs.stageMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">搬回本地划算阈值</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`r ≥ ${rs.rStar} 次`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Triple Throughput Wall */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 远程访问三重吞吐墙（50 GB/s · 391 槽位 · RTT = 2 μs）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${proto === 'roce' ? 'active' : ''}`} onClick={() => setProto('roce')}>
            RoCE (δ = 18.6 ns · 53.8 Mops/s)
          </button>
          <button type="button" className={`seg-btn ${proto === 'ub' ? 'active' : ''}`} onClick={() => setProto('ub')}>
            UB (δ = 6.2 ns · 161 Mops/s)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`单次消息粒度 m：${msgBytes} B（跑满 50 GB/s 需 m ≥ ${wall.minMsgLineRate} B）`}</span>
          <input type="range" min="64" max="1536" step="64" value={msgBytes} onChange={(e) => setMsgBytes(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">实测有效吞吐 B_eff</div>
            <div className="vlm-kpi-val" style={{ color: wall.effBwGBs >= 50 ? '#63d48c' : '#d4735e' }}>
              {`${wall.effBwGBs.toFixed(2)} GB/s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">发射率上限 m/δ</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${wall.issueBwGBs.toFixed(2)} GB/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前卡死天花板</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.84rem', color: '#7ab3f8' }}>{wall.bottleneck}</div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#b497f8' }}>KV-Direct 实证（PCIe Gen3 x8 64 B 随机读）：</strong>
          <span>裸链路 123 Mops/s → 扣帧头 87 Mops/s → 撞上 <strong>64 个 Non-Posted Read Tag</strong>（64 ÷ 1.05 μs = <strong>60.95 Mops/s</strong>），与实测 60 Mops/s 严丝合缝！</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 三重上限公式 + 7 阶段表"
        title="展开逐步数学式解析：三重吞吐墙与 64 B 路径明细"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="远程访问三重并发吞吐上界"
            tone="#d4735e"
            shapeTex={String.raw`\text{三者取最小}`}
            tex={String.raw`\begin{aligned}
B_{\mathrm{eff}} \le \min\!\Bigl(&B_{\mathrm{path}},\; \frac{N \times m}{T}, \\
&\frac{m}{\delta}\Bigr)
\end{aligned}`}
            summary="就算在途槽位 N 满足 Little 定律（391 个），如果硬件每发一个包至少隔 δ 纳秒，小消息照样被 m/δ 死死封顶。"
            liveStrip={
              <span className="mono">
                {`当前 ${proto.toUpperCase()} · m=${msgBytes} B → min(50, ${wall.slotBwGBs.toFixed(1)}, ${wall.issueBwGBs.toFixed(2)}) = ${wall.effBwGBs.toFixed(2)} GB/s`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 391 槽位怎么算出来的？" tag="三重墙 + 验算" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>B_path（物理链路带宽墙）</div>
                  光纤和网卡端口本身的标称速度上限（本实验为 <code>50 GB/s</code>），任何软件协议都无法突破物理口宽。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>N·m ÷ T（在途槽位 / Little 定律墙）</div>
                  <code>N</code> 是硬件允许同时悬而未决的请求数（Tag/槽位），<code>m</code> 是每包字节数，<code>T</code> 是往返延迟 RTT（<code>2 μs</code>）。<strong>391 槽位由来：</strong><code>391 = ⌈50 GB/s × 2 μs ÷ 256 B⌉ = ⌈390.625⌉</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>m ÷ δ（发射率墙）与 min(·)</div>
                  <code>δ</code> 是硬件连发两包的最小间隔（RoCE <code>18.6 ns</code> / UB <code>6.2 ns</code>）。三道墙只要撞上任意一道就封顶，所以取三者最小值 <code>min</code>。
                </div>
              </div>
              <p>
                <strong>当前代入（{proto.toUpperCase()}，m = {msgBytes} B，δ = {deltaNs} ns）：</strong>
                链路墙 = <code>50.00 GB/s</code>；槽位墙 = <code>391 × {msgBytes} B ÷ 2 μs = {wall.slotBwGBs.toFixed(2)} GB/s</code>；发射率墙 = <code>{msgBytes} B ÷ {deltaNs} ns = {wall.issueBwGBs.toFixed(2)} GB/s</code> → 当前卡在 <strong>{wall.bottleneck}</strong>（<strong>{wall.effBwGBs.toFixed(2)} GB/s</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清发射率公式"
            to="对照 64 B 七段硬件耗时"
          >
            每消除一次 PCIe 横穿就削掉几百纳秒。
          </FormulaBridge>
          <div className="svg-wrap wide-scroll">
            <table className="vlm-compare-table compact-ledger">
              <thead>
                <tr>
                  <th>关键路径阶段</th>
                  <th>PCIe RoCE</th>
                  <th>UB Async</th>
                  <th>UB Load</th>
                </tr>
              </thead>
              <tbody>
                {REMOTE_64B_STAGES.map((r) => (
                  <tr key={r.stage}>
                    <td>{r.stage}</td>
                    <td className="mono" style={{ color: r.pcie ? '#d4735e' : undefined }}>{`${r.roce} ns`}</td>
                    <td className="mono">{`${r.ubAsync} ns`}</td>
                    <td className="mono" style={{ color: r.ubLoad === 0 ? '#63d48c' : undefined }}>{`${r.ubLoad} ns`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </MathDeepDive>
    </div>
  );
}
