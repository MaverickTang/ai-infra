import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ACCELERATOR_COMPARE_TABLE,
  ARCH_FAMILY_LEDGER,
  DUAL_DIE_PRESETS,
  GROQ_SRAM_SCALING,
  calcAlphaBeta,
  calcAsicPayback,
  calcDualDie,
} from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

const ASIC_SCENARIOS = [
  { id: 'rom_base', label: 'Mask ROM 基准（默认）', nreM: 4.0, savings: 0.1, servers: 100, note: '40T 回本 · 约 2.54 年' },
  { id: 'rom_1yr', label: '1 年回本扩产档', nreM: 4.0, savings: 0.1, servers: 254, note: '铺满 254 台 · 1.00 年内回本' },
  { id: 'big_asic', label: '大厂自研 ASIC 档', nreM: 15.0, savings: 0.25, servers: 400, note: '高研发费 · 高单价差价' },
];

export default function PackagingSelectionStep({ onJumpChapter }) {
  const [dieId, setDieId] = useState('ascend910c');
  const [msgKiB, setMsgKiB] = useState(8);
  const [nreM, setNreM] = useState(4.0);
  const [savings, setSavings] = useState(0.1);
  const [servers, setServers] = useState(100);

  const diePreset = DUAL_DIE_PRESETS.find((d) => d.id === dieId) || DUAL_DIE_PRESETS[1];
  const dieRes = calcDualDie({
    d2dGBs: diePreset.d2dUniGBs,
    localHbmGBs: diePreset.localHbmGBs,
    weightGiB: diePreset.weightGiB,
    actCommMs: diePreset.actCommMs,
  });

  const nvlink = calcAlphaBeta({ alphaUs: 2.0, bwGBs: 450, msgKiB });
  const asic = calcAsicPayback({
    nreMillion: nreM,
    savingsPerMTok: savings,
    tokPerSecPerServer: 10000,
    utilPct: 50,
    servers,
  });

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={5} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#eab354' }}>
        <div className="step-lead-meta">
          <span><code>Die</code>（裸片核心）/ <code>D2D / NV-HBI</code>（Die-to-Die 裸片间互联 / 英伟达高带宽互联）</span>
          <span><code>α-β 模型</code>（通信耗时 = 固定启动费 α + 数据量 ÷ 带宽）</span>
          <span><code>NRE</code>（Non-Recurring Engineering，一次性流片研发费）/ <code>ASIC / ROM</code>（专用芯片 / 掩膜只读存储）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>底层原理：为何把两颗裸片胶合成一张卡不一定像“单卡”？</strong>
          <p>先进工艺单片面积撞上光刻上限，只能把两颗 Die 拼进同一封装。判断它能不能“无感当一张卡用”，关键看跨裸片桥带宽 ÷ 本地 HBM 带宽的比值 <code>ρ</code>：比值太低（如 <code>0.17</code>）时，跨裸片搬权重比本地读慢 6 倍，只能把模型切半驻留各自显存并尽量少过桥。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>不同芯片路线各解一堵墙：<strong>GPU+HBM</strong> 通用平衡；<strong>纯片上 SRAM</strong>（如 Groq）砍掉 HBM 延迟但容量极小，大模型得串几十上百片；<strong>定制 ASIC / 固化 ROM</strong> 省掉搬运与通用控制开销，但前期 NRE 研发费高达数百万美元，必须铺到足够台数、跑够足够 token 才能回本。</p>
        </div>
      </div>

      {/* Lab A: Dual-Die ρ & NVLink α-β */}
      <div className="panel-box">
        <div className="mono panel-kicker">封装判据 · 双 Die 互联比 ρ（64 GiB 模型）与 H100 NVLink 小包延迟拐点</div>

        <div className="sub-toolbar">
          {DUAL_DIE_PRESETS.map((d) => (
            <button key={d.id} type="button" className={`seg-btn ${dieId === d.id ? 'active' : ''}`} onClick={() => setDieId(d.id)}>
              {d.name}
            </button>
          ))}
        </div>

        {(() => {
          const bridgeH = Math.max(8, Math.min(38, dieRes.rho * 32));
          const bridgeY = 68 - bridgeH / 2;
          const halfGiB = (diePreset.weightGiB / 2).toFixed(0);
          const hbmLabel =
            diePreset.localHbmGBs >= 1000
              ? `${(diePreset.localHbmGBs / 1000).toFixed(1)} TB/s`
              : `${diePreset.localHbmGBs} GB/s`;
          const bridgeColor = dieRes.canUnify ? '#63d48c' : '#d4735e';
          const bridgeBg = dieRes.canUnify ? 'rgba(99,212,140,0.18)' : 'rgba(212,115,94,0.22)';
          return (
            <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
              <svg viewBox="0 0 740 158" width="100%" role="img" aria-label="双裸片物理互联与本地 HBM 带宽对比图">
                <defs>
                  <marker id="ch4-die-arrow-ok" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0,1 L7,4 L0,7 z" fill="#52d1a0" />
                  </marker>
                  <marker id="ch4-die-arrow-bad" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0,1 L7,4 L0,7 z" fill="#d4735e" />
                  </marker>
                  <marker id="ch4-die-arrow-uni" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0,1 L7,4 L0,7 z" fill="#63d48c" />
                  </marker>
                </defs>

                <rect x="0" y="0" width="740" height="158" fill="#0f0f11" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

                {/* Left HBM0 + Die 0 */}
                <rect x="22" y="36" width="62" height="64" fill="#18181d" stroke="#52d1a0" strokeWidth="1.2" />
                <text x="53" y="61" textAnchor="middle" fill="#52d1a0" fontSize="10.5" fontWeight="600">HBM0</text>
                <text x="53" y="77" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">{hbmLabel}</text>
                <text x="53" y="91" textAnchor="middle" fill="#6c6a66" fontSize="8">本地显存</text>
                <line x1="84" y1="68" x2="102" y2="68" stroke="#52d1a0" strokeWidth="2.5" markerEnd="url(#ch4-die-arrow-ok)" />

                <rect x="104" y="26" width="148" height="84" fill="#18181d" stroke={dieRes.canUnify ? '#63d48c' : '#7ab3f8'} strokeWidth="1.5" />
                <text x="178" y="53" textAnchor="middle" fill="#f2efe9" fontSize="11.5" fontWeight="600">Die 0 算力核心</text>
                <text x="178" y="73" textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">{`驻留权重 ${halfGiB} GiB`}</text>
                <text x="178" y="92" textAnchor="middle" fill="#52d1a0" fontSize="9.2" fontFamily="var(--mono)">{`本地读 ${dieRes.localReadMs.toFixed(1)} ms`}</text>

                {/* Right Die 1 + HBM1 */}
                <rect x="488" y="26" width="148" height="84" fill="#18181d" stroke={dieRes.canUnify ? '#63d48c' : '#7ab3f8'} strokeWidth="1.5" />
                <text x="562" y="53" textAnchor="middle" fill="#f2efe9" fontSize="11.5" fontWeight="600">Die 1 算力核心</text>
                <text x="562" y="73" textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">{`驻留权重 ${halfGiB} GiB`}</text>
                <text x="562" y="92" textAnchor="middle" fill="#52d1a0" fontSize="9.2" fontFamily="var(--mono)">{`本地读 ${dieRes.localReadMs.toFixed(1)} ms`}</text>

                <line x1="656" y1="68" x2="638" y2="68" stroke="#52d1a0" strokeWidth="2.5" markerEnd="url(#ch4-die-arrow-ok)" />
                <rect x="656" y="36" width="62" height="64" fill="#18181d" stroke="#52d1a0" strokeWidth="1.2" />
                <text x="687" y="61" textAnchor="middle" fill="#52d1a0" fontSize="10.5" fontWeight="600">HBM1</text>
                <text x="687" y="77" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">{hbmLabel}</text>
                <text x="687" y="91" textAnchor="middle" fill="#6c6a66" fontSize="8">本地显存</text>

                {/* Center status badge */}
                <rect x="258" y="8" width="224" height="22" rx="11" fill={bridgeBg} stroke={bridgeColor} strokeWidth="1" />
                <text x="370" y="23" textAnchor="middle" fill={bridgeColor} fontSize="9.6" fontWeight="600" fontFamily="var(--mono)">
                  {dieRes.canUnify
                    ? `ρ = ${dieRes.rho.toFixed(2)} ≥ 1 · 无损合体`
                    : `ρ = ${dieRes.rho.toFixed(2)} ≪ 1 · 跨 Die 慢 ${dieRes.crossDiePenalty.toFixed(1)}×`}
                </text>

                {/* Interconnect bridge scaled strictly by rho */}
                {!dieRes.canUnify && (
                  <g>
                    <polygon points={`252,44 266,${bridgeY} 266,${bridgeY + bridgeH} 252,92`} fill="rgba(212,115,94,0.12)" />
                    <polygon points={`488,44 474,${bridgeY} 474,${bridgeY + bridgeH} 488,92`} fill="rgba(212,115,94,0.12)" />
                    <text x="370" y="42" textAnchor="middle" fill="#d4735e" fontSize="9" fontFamily="var(--mono)">
                      {`✕ 跨 Die 拉权重 ${dieRes.remoteReadMs.toFixed(1)} ms`}
                    </text>
                    <line x1="274" y1="49" x2="466" y2="49" stroke="#d4735e" strokeWidth="1.6" strokeDasharray="5 3" markerEnd="url(#ch4-die-arrow-bad)" />
                  </g>
                )}

                <rect
                  x={dieRes.canUnify ? 252 : 266}
                  y={bridgeY}
                  width={dieRes.canUnify ? 236 : 208}
                  height={bridgeH}
                  fill={bridgeBg}
                  stroke={bridgeColor}
                  strokeWidth={dieRes.canUnify ? 1.8 : 1.4}
                />

                {dieRes.canUnify ? (
                  <g>
                    <line x1="264" y1="56" x2="474" y2="56" stroke="#63d48c" strokeWidth="1.4" opacity="0.55" markerEnd="url(#ch4-die-arrow-uni)" />
                    <text x="370" y="70" textAnchor="middle" fill="#63d48c" fontSize="9.8" fontWeight="600" fontFamily="var(--mono)">
                      {diePreset.d2dLabel}
                    </text>
                    <text x="370" y="82" textAnchor="middle" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">
                      {`单向 ${diePreset.d2dUniGBs} GB/s ≥ 本地 HBM`}
                    </text>
                    <text x="370" y="106" textAnchor="middle" fill="#63d48c" fontSize="9" fontFamily="var(--mono)">
                      {`✓ 透明互访 · 理想 ${dieRes.unifiedIdealMs.toFixed(2)} ms`}
                    </text>
                  </g>
                ) : (
                  <g>
                    <text x="370" y="84" textAnchor="middle" fill="#d4735e" fontSize="9" fontFamily="var(--mono)">
                      {diePreset.d2dLabel}
                    </text>
                    <line x1="274" y1="98" x2="466" y2="98" stroke="#52d1a0" strokeWidth="1.8" markerEnd="url(#ch4-die-arrow-ok)" />
                    <text x="370" y="113" textAnchor="middle" fill="#52d1a0" fontSize="9" fontFamily="var(--mono)">
                      {`✓ 仅传小激活 (+${diePreset.actCommMs.toFixed(2)} ms)`}
                    </text>
                  </g>
                )}

                {/* Legend bar */}
                <line x1="22" y1="126" x2="718" y2="126" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                <line x1="26" y1="141" x2="54" y2="141" stroke="#52d1a0" strokeWidth="2.4" />
                <text x="62" y="144" fill="#a19f9a" fontSize="9.2">实线：本地 HBM 读权重 / 小激活通信（推荐）</text>
                {dieRes.canUnify ? (
                  <g>
                    <line x1="420" y1="141" x2="448" y2="141" stroke="#63d48c" strokeWidth="4" />
                    <text x="456" y="144" fill="#63d48c" fontSize="9.2">宽桥：D2D 带宽 ≥ 本地 HBM，可合体编程</text>
                  </g>
                ) : (
                  <g>
                    <line x1="420" y1="141" x2="448" y2="141" stroke="#d4735e" strokeWidth="2" strokeDasharray="5 3" />
                    <text x="456" y="144" fill="#d4735e" fontSize="9.2">虚线：跨 Die 拉大权重（带宽瓶颈，禁用）</text>
                  </g>
                )}
              </svg>
            </div>
          );
        })()}

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Die 间 / 本地 HBM 比值 ρ</div>
            <div className="vlm-kpi-val" style={{ color: dieRes.canUnify ? '#63d48c' : '#d4735e' }}>
              {`${dieRes.rho.toFixed(2)} ${dieRes.canUnify ? '(≥1 无损合体)' : '(≪1 须拆 2 Rank)'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">错误做法：跨 Die 直接拉权重</div>
            <div className="vlm-kpi-val" style={{ color: dieRes.canUnify ? '#63d48c' : '#d4735e' }}>
              {`${dieRes.canUnify ? dieRes.unifiedIdealMs.toFixed(2) : dieRes.remoteReadMs.toFixed(1)} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">本地读权重 + 跨 Die 传激活</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>
              {`${dieRes.canUnify ? dieRes.unifiedIdealMs.toFixed(2) : dieRes.localTpMs.toFixed(2)} ms`}
            </div>
          </div>
        </div>
        <p style={{ margin: '8px 0 14px', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          结论：<strong style={{ color: dieRes.canUnify ? '#63d48c' : '#eab354' }}>{diePreset.verdict}</strong>
          {!dieRes.canUnify && `（远端拉权重慢了 ${dieRes.crossDiePenalty.toFixed(1)}×！）`}
        </p>

        <div className="mono panel-kicker" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          小包拐点 · 就算连上了高速 NVLink，传 8 KiB 小包依然 99% 在等启动（α-β 拐点）
        </div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${msgKiB === 8 ? 'active' : ''}`} onClick={() => setMsgKiB(8)}>
            Decode 1 行 (8 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 879 ? 'active' : ''}`} onClick={() => setMsgKiB(879)}>
            拐点 V* (879 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 2048 ? 'active' : ''}`} onClick={() => setMsgKiB(2048)}>
            Prefill 256 行 (2 MiB)
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`H100 NVLink 消息体积：${msgKiB} KiB（α = 2.0 μs, R = 450 GB/s）`}</span>
          <input type="range" min="8" max="2048" step="8" value={msgKiB} onChange={(e) => setMsgKiB(Number(e.target.value))} />
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 10 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${nvlink.latSharePct}%`, background: '#d4735e' }} />
            <div style={{ width: `${100 - nvlink.latSharePct}%`, background: '#7ab3f8' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#d4735e' }}>{`■ 固定启动延迟 α = ${nvlink.tLatUs.toFixed(2)} μs (${nvlink.latSharePct.toFixed(1)}%)`}</span>
            <span style={{ color: '#7ab3f8' }}>{`■ 真正传输耗时 V/R = ${nvlink.tBwUs.toFixed(3)} μs (${(100 - nvlink.latSharePct).toFixed(1)}%)`}</span>
            <span style={{ color: '#f2efe9' }}>{`总耗时 ${nvlink.tTotalUs.toFixed(3)} μs`}</span>
          </div>
        </div>
      </div>

      {/* Lab B: Groq Pure SRAM Wall & ASIC NRE Payback */}
      <div className="panel-box">
        <div className="mono panel-kicker">路线权衡 · 纯片上 SRAM 容量墙（Groq 215 MiB/芯）与定制 ASIC 回本算账</div>

        <div className="ch4-bar-list" style={{ marginBottom: 18 }}>
          {GROQ_SRAM_SCALING.map((row) => (
            <div key={row.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: row.color }}>{row.label}</strong>
                <span className="mono ch4-bar-sub">{row.note}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(row.total / 240) * 100}%`, background: row.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span>{`${row.total} 颗`}</span>
                <span style={{ color: row.color }}>{row.id === 'w' ? '权重' : `+${row.extra}`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mono panel-kicker" style={{ paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          商业盈亏 · 掩膜 ROM / 定制 ASIC 商业盈亏平衡对照（单台 10,000 tok/s × 50% 平均利用率）
        </div>
        <div className="sub-toolbar">
          {ASIC_SCENARIOS.map((sc) => {
            const active = nreM === sc.nreM && savings === sc.savings && servers === sc.servers;
            return (
              <button
                key={sc.id}
                type="button"
                className={`seg-btn ${active ? 'active' : ''}`}
                onClick={() => {
                  setNreM(sc.nreM);
                  setSavings(sc.savings);
                  setServers(sc.servers);
                }}
              >
                {sc.label}
              </button>
            );
          })}
        </div>

        <div className="data-table-wrap">
          <table className="data-table is-compact">
            <thead>
              <tr>
                <th>商业情景（点击行切换）</th>
                <th>流片费 F₀</th>
                <th>省 Δc / 1M tok</th>
                <th>部署规模</th>
                <th>回本 Token V*</th>
                <th>回本年限</th>
              </tr>
            </thead>
            <tbody>
              {ASIC_SCENARIOS.map((sc) => {
                const rowCalc = calcAsicPayback({
                  nreMillion: sc.nreM,
                  savingsPerMTok: sc.savings,
                  tokPerSecPerServer: 10000,
                  utilPct: 50,
                  servers: sc.servers,
                });
                const isSel = nreM === sc.nreM && savings === sc.savings && servers === sc.servers;
                return (
                  <tr
                    key={sc.id}
                    className={`is-clickable ${isSel ? 'is-active' : ''}`}
                    onClick={() => {
                      setNreM(sc.nreM);
                      setSavings(sc.savings);
                      setServers(sc.servers);
                    }}
                  >
                    <td><strong>{sc.label}</strong></td>
                    <td className="mono">{`$${sc.nreM.toFixed(1)}M`}</td>
                    <td className="mono">{`$${sc.savings.toFixed(2)}`}</td>
                    <td className="mono">{`${sc.servers} 台`}</td>
                    <td className="mono">{`${rowCalc.breakevenTrillion.toFixed(1)} T`}</td>
                    <td className="mono" style={{ color: rowCalc.yearsAtServers <= 1.2 ? '#63d48c' : '#eab354' }}>
                      {`${rowCalc.yearsAtServers.toFixed(2)} 年`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 10 }}>
          <FormulaDetailFold title="自定义流片与规模参数微调（± 步进）" tag="可选微调" tone="#eab354" defaultOpen={false}>
            <div className="stage-grid-3" style={{ gap: 10 }}>
              <div className="panel-box" style={{ padding: '8px 10px' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginBottom: 6 }}>
                  {`流片费 F₀：$${nreM.toFixed(1)}M`}
                </div>
                <div className="sub-toolbar" style={{ marginBottom: 0 }}>
                  <button type="button" className="seg-btn" onClick={() => setNreM((v) => Math.max(1, Number((v - 1).toFixed(1))))}>− $1M</button>
                  <button type="button" className="seg-btn" onClick={() => setNreM((v) => Math.min(20, Number((v + 1).toFixed(1))))}>+ $1M</button>
                </div>
              </div>
              <div className="panel-box" style={{ padding: '8px 10px' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginBottom: 6 }}>
                  {`每百万 tok 省 Δc：$${savings.toFixed(2)}`}
                </div>
                <div className="sub-toolbar" style={{ marginBottom: 0 }}>
                  <button type="button" className="seg-btn" onClick={() => setSavings((v) => Math.max(0.05, Number((v - 0.05).toFixed(2))))}>− $0.05</button>
                  <button type="button" className="seg-btn" onClick={() => setSavings((v) => Math.min(0.5, Number((v + 0.05).toFixed(2))))}>+ $0.05</button>
                </div>
              </div>
              <div className="panel-box" style={{ padding: '8px 10px' }}>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginBottom: 6 }}>
                  {`部署规模：${servers} 台`}
                </div>
                <div className="sub-toolbar" style={{ marginBottom: 0 }}>
                  <button type="button" className="seg-btn" onClick={() => setServers((v) => Math.max(20, v - 20))}>− 20 台</button>
                  <button type="button" className="seg-btn" onClick={() => setServers((v) => Math.min(400, v + 20))}>+ 20 台</button>
                </div>
              </div>
            </div>
          </FormulaDetailFold>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">回本所需总 Token 量 V*</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${asic.breakevenTrillion.toFixed(1)} 万亿`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`当前 ${servers} 台回本年限`}</div>
            <div className="vlm-kpi-val" style={{ color: asic.yearsAtServers <= 1.2 ? '#63d48c' : '#d4735e' }}>
              {`${asic.yearsAtServers.toFixed(2)} 年`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">1 年回本至少要铺满</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${asic.serversFor1Year} 台`}</div>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：α-β 通信拐点 V* 与 ASIC 盈亏平衡 V*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="点对点互联 α-β 模型与延迟拐点"
            tone="#7ab3f8"
            shapeTex={String.raw`V^* = \text{Bytes}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{edge}}(V) &= \alpha + \frac{V}{R} \\
V^* &= \alpha \times R
\end{aligned}`}
            summary="反直觉真相：物理带宽 R 升得越高，小包边界阈值 V* 反而越往上涨！在 450 GB/s NVLink 上，小于 878.9 KiB（110 行激活）的通信全在等固定启动延迟 α，此时压低协议延迟比继续堆带宽重要得多。"
            liveStrip={<span className="mono">{`H100 NVLink：2 μs × 450 GB/s = 900 KB ≈ ${nvlink.vStarKiB.toFixed(1)} KiB（当前 ${msgKiB} KiB）`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与为何带宽越高拐点越难跨？" tag="符号 + 反直觉" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">α</span>
                    <span className="formula-sym-text"><strong>固定启动延迟</strong>：握手、发包和协议处理开销（NVLink 约 <code>2 μs</code>），哪怕只传 1 字节也得先交这笔钱。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">V ÷ R</span>
                    <span className="formula-sym-text"><strong>真正带宽传输耗时</strong>：数据体积 <code>V</code> 除以链路带宽 <code>R</code>（450 GB/s）。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">V* = α × R</span>
                    <span className="formula-sym-text"><strong>收支打平点</strong>：当 <code>V/R = α</code> 时得出。物理带宽 <code>R</code> 越高，传数据越快，反而把固定启动费 <code>α</code> 衬托得更显眼！</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="看清多芯与通信的物理成本"
            to="落回最现实的商业账：选现成 GPU 还是定制专用芯片？"
          >
            硬件架构没有绝对第一，只有“固定成本 vs 业务规模”的平衡。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="定制 ASIC / 掩膜 ROM 回本阈值"
            tone="#eab354"
            shapeTex={String.raw`V^* = \text{Tokens}`}
            tex={String.raw`\begin{aligned}
V^* &= \frac{F_0}{c_{\mathrm{GPU}} - c_{\mathrm{ASIC}}} = \frac{F_0}{\Delta c}
\end{aligned}`}
            summary="一次性流片研发费 F₀ 除以每个 Token 省下来的差价 Δc，就是必须连续卖出的总 Token 数。在模型几个月一迭代的时代，冻结权重整整 1 年不改很难，除非是超大规模的稳定主干业务。"
            liveStrip={<span className="mono">{`$${nreM.toFixed(1)}M ÷ ($${savings.toFixed(2)}/1M tok) = ${asic.breakevenTrillion.toFixed(1)}T tokens`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与跨代通用卡性价比判据" tag="符号 + 选型" tone="#52d1a0">
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">F₀ ÷ Δc</span>
                    <span className="formula-sym-text"><strong>回本所需总 Token 量</strong>：流片研发费 <code>F₀</code> 除以每 Token 省下的成本差 <code>Δc = c_GPU − c_ASIC</code>（<code>$4M ÷ $0.10/1M = 40T tokens</code>）。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">通用卡判据</span>
                    <span className="formula-sym-text">若无流片费，A 卡比 B 卡更省钱的条件是 <code>c_A / c_B &lt; t_B / t_A</code>（涨价倍率 &lt; 提速倍率），利用率不同时需各除 <code>u_A, u_B</code>。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Finale Ledger */}
      <MathDeepDive
        defaultOpen
        badge="默认展开 · 第 4 章硬核收官总表"
        title="7 款主流加速器标尺横向对比 & 6 大硬件路线取舍清单"
      >
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>加速器</th>
                <th>容量 C</th>
                <th>带宽 R</th>
                <th>BF16 算力</th>
                <th>8B Decode</th>
                <th>8B 4K Prefill</th>
                <th>235B 4-bit MoE</th>
              </tr>
            </thead>
            <tbody>
              {ACCELERATOR_COMPARE_TABLE.map((row) => (
                <tr key={row.name}>
                  <td><strong>{row.name}</strong></td>
                  <td className="mono">{row.cap}</td>
                  <td className="mono">{row.bw}</td>
                  <td className="mono">{row.peak}</td>
                  <td className="mono">{row.decode8b}</td>
                  <td className="mono">{row.prefill4k}</td>
                  <td className="mono" style={{ color: row.good235 ? '#63d48c' : '#8c8a85' }}>{row.fit235b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
          * 亮点：在 Apple M3 Ultra 上，<strong>Qwen3-235B-A22B (4-bit)</strong> 每步只激活 22B 参数（读 13.7 GB → <strong>16.7 ms</strong>），反而比 8B BF16 稠密模型（读 16.35 GB → 19.96 ms）还快 16%！
        </p>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>架构路线</th>
                <th>核心特点</th>
                <th>最大优势</th>
                <th>核心代价 / 约束</th>
              </tr>
            </thead>
            <tbody>
              {ARCH_FAMILY_LEDGER.map((r) => (
                <tr key={r.family}>
                  <td><strong>{r.family}</strong></td>
                  <td className="mono">{r.core}</td>
                  <td>{r.strength}</td>
                  <td style={{ color: 'var(--ink-muted)' }}>{r.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 5 章《算子与运行时》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              既然掀开盖子看清了 SRAM、HBM、TMA 和 1 μs 全局同步地板，下一步就看软件怎么写 Kernel（分块、算子融合、Online Softmax、CUDA Graph）把这颗芯片彻底榨干。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch5')}>
            <span>前往第 5 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
