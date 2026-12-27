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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① 为什么会有“双 Die 拼一颗芯”？</strong>
          光刻机一次能曝光的面积有上限。把两颗裸片封在一起时，如果<strong>跨 Die 通道比本地 HBM 还快</strong>（ρ≥1），软件可以无感合体；否则必须拆开当 2 台设备用！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>② 为什么高速卡传小包还是慢？</strong>
          任何通信都要先交“固定启动费”α。H100 NVLink 带宽高达 450 GB/s，但算出来的拐点 <strong>V* = 878.9 KiB</strong>——传 8 KiB 单行激活时，<strong>99.1% 时间都在等启动</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 定制专用芯片一定比 GPU 省钱吗？</strong>
          不一定！硬件省下来的每一分电费都要先填流片研发费（NRE）的大坑。如果一个模型半年就淘汰，通用 GPU（零重流片成本）往往稳赢。
        </div>
      </div>

      {/* Lab A: Dual-Die ρ & NVLink α-β */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 双 Die 封装判据 ρ（64 GiB 模型）与 H100 NVLink 小包延迟拐点</div>

        <div className="sub-toolbar">
          {DUAL_DIE_PRESETS.map((d) => (
            <button key={d.id} type="button" className={`seg-btn ${dieId === d.id ? 'active' : ''}`} onClick={() => setDieId(d.id)}>
              {d.name}
            </button>
          ))}
        </div>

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
        <div className="mono panel-kicker">实验 B · 纯片上 SRAM 容量墙（Groq 215 MiB/芯）与定制 ASIC 回本算账</div>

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

        <div className="mono panel-kicker">掩膜 ROM / 定制 ASIC 商业盈亏平衡模拟器（单台 10,000 tok/s × 50% 平均利用率）</div>
        <div className="stage-grid-3">
          <div className="vlm-slider-row">
            <span className="mono">{`流片固定成本 F₀：$${nreM.toFixed(1)}M`}</span>
            <input type="range" min="1" max="20" step="0.5" value={nreM} onChange={(e) => setNreM(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每百万 Token 省 Δc：$${savings.toFixed(2)}`}</span>
            <input type="range" min="0.05" max="0.5" step="0.05" value={savings} onChange={(e) => setSavings(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`部署服务器规模：${servers} 台`}</span>
            <input type="range" min="20" max="400" step="10" value={servers} onChange={(e) => setServers(Number(e.target.value))} />
          </div>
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
          />

          <FormulaBridge
            fromLabel="看清多芯与通信的物理成本"
            toLabel="落回最现实的商业账：选现成 GPU 还是定制专用芯片？"
            reason="硬件架构没有绝对第一，只有“固定成本 vs 业务规模”的平衡。"
            tone="#eab354"
          />

          <FormulaStepCard
            step={2}
            total={2}
            title="定制 ASIC / 掩膜 ROM 回本阈值"
            tone="#eab354"
            shapeTex={String.raw`V^* = \text{Tokens}`}
            tex={String.raw`V^* = \frac{F_0}{c_{\mathrm{GPU}} - c_{\mathrm{ASIC}}} = \frac{F_0}{\Delta c}`}
            summary="一次性流片研发费 F₀ 除以每个 Token 省下来的差价 Δc，就是必须连续卖出的总 Token 数。在模型几个月一迭代的时代，冻结权重整整 1 年不改很难，除非是超大规模的稳定主干业务。"
            liveStrip={<span className="mono">{`$${nreM.toFixed(1)}M ÷ ($${savings.toFixed(2)}/1M tok) = ${asic.breakevenTrillion.toFixed(1)}T tokens`}</span>}
          >
            <FormulaDetailFold title="跨代通用卡性价比判据" tag="选型不等式" tone="#52d1a0">
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                若两款现成芯片都没有流片费，则 A 卡比 B 卡完成同样任务更省钱的条件是 <code>c_A / c_B &lt; t_B / t_A</code>（涨价倍率 &lt; 提速倍率）；若利用率不同，则需各自除以平均利用率 <code>u_A, u_B</code>。
              </p>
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
