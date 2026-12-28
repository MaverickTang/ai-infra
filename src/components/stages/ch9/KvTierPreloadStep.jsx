import { useState } from 'react';
import {
  KV_TIERS_DGX_A100,
  RECOMPUTE_8K_MS,
  calcKvTierNeeds,
  calcLayerPreload,
  calcSsdEndurance,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

export default function KvTierPreloadStep() {
  const [reuseSec, setReuseSec] = useState(600);
  const [linkGBs, setLinkGBs] = useState(25);
  const [preloadLayers, setPreloadLayers] = useState(14);
  const [prefixHitPct, setPrefixHitPct] = useState(0);

  const tier = calcKvTierNeeds({ reuseIntervalSec: reuseSec, linkGBs, reuseCountK: 1 });
  const pre = calcLayerPreload({ preloadLayers, newTokens: 256, linkGBs: 25 });
  const ssd = calcSsdEndurance({ prefixHitPct });

  // Gantt SVG for 36-layer read vs compute overlap
  const padL = 58;
  const padR = 20;
  const padT = 30;
  const padB = 30;
  const W = 740 - padL - padR;
  const maxT = Math.max(52, pre.totalMs + 2);
  const sx = (ms) => padL + (ms / maxT) * W;

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          A100 连续跑无命中 8K Prefill 每秒吐出 <strong>1.41 GB</strong> 新 KV，10 分钟复用就得存下 <strong>846 GB</strong>，只能往 DRAM / SSD / 远端逐级下沉。真正的陷阱有两个：一是要提前预加载前 14 层（<code>448 MiB</code>）才能把 PCIe 读取完全藏进计算里；二是全量往 SSD 写会以 <strong>31.7×</strong> 的速度写爆寿命，准入率必须卡死在 <strong>≤ 3.15%</strong>。
        </p>
        <div className="step-lead-meta">
          <span>术语速记：<code>DWPD</code>（Drive Writes Per Day）指 SSD 保修期内每天允许全盘擦写几次；<code>Mooncake</code> 是月之暗面开源的 PD 分离架构与 KV 缓存池线上 trace 参考。</span>
        </div>
      </div>

      {/* Lab A: 4-tier DGX A100 Storage & Reuse Interval */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · DGX A100 每卡四级 KV 存储（对比重算 8K = 856 ms）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${reuseSec === 10 ? 'active' : ''}`} onClick={() => setReuseSec(10)}>
            企业 API (10 s 复用)
          </button>
          <button type="button" className={`seg-btn ${reuseSec === 120 ? 'active' : ''}`} onClick={() => setReuseSec(120)}>
            短多轮 (2 min)
          </button>
          <button type="button" className={`seg-btn ${reuseSec === 600 ? 'active' : ''}`} onClick={() => setReuseSec(600)}>
            个人对话 (10 min 复用)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 25 ? 'active' : ''}`} onClick={() => setLinkGBs(25)}>
            200 GbE (25 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 1.25 ? 'active' : ''}`} onClick={() => setLinkGBs(1.25)}>
            10 GbE (1.25 GB/s)
          </button>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          {KV_TIERS_DGX_A100.map((t) => (
            <div key={t.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: t.color }}>{`${t.name} (${t.capLabel})`}</strong>
                <span className="mono ch4-bar-sub">{`${t.path} · 可留 ${t.retainLabel}`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${Math.max(2, (t.readMs / RECOMPUTE_8K_MS) * 100)}%`, background: t.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: t.color }}>{`${t.readMs.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>ms</span>
              </div>
            </div>
          ))}
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>对照：本地重算 8K</strong>
              <span className="mono ch4-bar-sub">A100 50% 峰值算力</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>856.0</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">所需最小容量 C = r·T</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${tier.reqGB.toFixed(1)} GB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">必须下沉到哪一级</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354', fontSize: '0.92rem' }}>{tier.minTier}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前链路取回耗时</div>
            <div className="vlm-kpi-val" style={{ color: tier.worthSaving ? '#63d48c' : '#d4735e' }}>{`${tier.tReadMs.toFixed(1)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">存+取 1 次比重算</div>
            <div className="vlm-kpi-val" style={{ color: tier.worthSaving ? '#63d48c' : '#d4735e', fontSize: '0.88rem' }}>
              {tier.worthSaving ? `省 ${tier.netSaveMs.toFixed(0)} ms ✓` : `倒亏 ${Math.abs(tier.netSaveMs).toFixed(0)} ms ✗`}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: CachedAttention Layer-wise Preload Gantt */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · CachedAttention 逐层预加载流水线（36 层 × 32 MiB · 256 新 token 计算 = 30.9 ms）</div>
        <div className="sub-toolbar">
          {[0, 6, 14, 18].map((pl) => (
            <button key={pl} type="button" className={`seg-btn ${preloadLayers === pl ? 'active' : ''}`} onClick={() => setPreloadLayers(pl)}>
              {pl === 0 ? '0 层（纯边算边读）' : pl === 14 ? '14 层（刚好隐藏）' : `${pl} 层预加载`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`提前预加载层数：${preloadLayers} / 36 层（缓冲 ${pre.preloadMiB} MiB）· 总耗时 ${pre.totalMs.toFixed(1)} ms（串行 ${pre.serialMs.toFixed(1)} ms）`}</span>
          <input type="range" min="0" max="24" step="1" value={preloadLayers} onChange={(e) => setPreloadLayers(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="36层KV读取与GPU计算重叠甘特图">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="6" width="12" height="8" fill="rgba(122,179,248,0.65)" />
              <text x={padL + 16} y="13" fill="#7ab3f8">PCIe 读历史 KV (1.34 ms/层)</text>
              <rect x={padL + 195} y="6" width="12" height="8" fill="#52d1a0" />
              <text x={padL + 211} y="13" fill="#52d1a0">GPU 算新 token (0.86 ms/层)</text>
              <rect x={padL + 385} y="6" width="12" height="8" fill="#d4735e" />
              <text x={padL + 401} y="13" fill="#d4735e">被迫停顿等待读取</text>
            </g>

            <text x={padL - 8} y="48" textAnchor="end" fill="#7ab3f8" fontSize="9.5" fontFamily="var(--mono)">PCIe 读</text>
            <text x={padL - 8} y="82" textAnchor="end" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">GPU 算</text>

            {pre.trace.map((item) => {
              const readW = sx(pre.tReadLayerMs) - sx(0);
              const compW = sx(pre.tCompLayerMs) - sx(0);
              const isPre = item.layer < preloadLayers;
              return (
                <g key={item.layer}>
                  {!isPre && (
                    <rect
                      x={sx(item.readDone - pre.tReadLayerMs)}
                      y={36}
                      width={Math.max(1.5, readW - 1)}
                      height={18}
                      fill="rgba(122,179,248,0.65)"
                    />
                  )}
                  <rect
                    x={sx(item.compStart)}
                    y={69}
                    width={Math.max(1.5, compW - 1)}
                    height={18}
                    fill={item.stalled ? '#d4735e' : '#52d1a0'}
                  />
                </g>
              );
            })}

            <line x1={sx(pre.tCompTotalMs)} y1={28} x2={sx(pre.tCompTotalMs)} y2={98} stroke="#63d48c" strokeDasharray="4 3" strokeWidth="1.2" />
            <text x={sx(pre.tCompTotalMs)} y={110} textAnchor="middle" fill="#63d48c" fontSize="9.5" fontFamily="var(--mono)">
              {`纯计算理想 30.9 ms`}
            </text>
            <text x={sx(pre.totalMs)} y={124} textAnchor="end" fill={pre.fullyHidden ? '#63d48c' : '#eab354'} fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              {`实际完成 ${pre.totalMs.toFixed(1)} ms`}
            </text>
          </svg>
        </div>
      </div>

      {/* Lab C: SSD Endurance Gauge */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 C · Solidigm D7-P5520 (3.84 TB, 1 DWPD = 44.4 MB/s) 寿命门禁</div>
        <div className="vlm-slider-row">
          <span className="mono">{`前端前缀命中率：${prefixHitPct}%（新 KV 写入速率降至 ${ssd.effRateGBs.toFixed(2)} GB/s）`}</span>
          <input type="range" min="0" max="90" step="5" value={prefixHitPct} onChange={(e) => setPrefixHitPct(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对 1 DWPD 超标</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${ssd.overloadX.toFixed(1)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">允许长期准入比例</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${ssd.admitPct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">全量写入烧废时间</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${ssd.burnMonths.toFixed(1)} 个月`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：容量下界、预加载缓冲与 SSD 准入公式">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="容量与链路带宽的临界等效"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{GB}`}
            tex={String.raw`\begin{aligned}
C &\ge rT \\
T_{\mathrm{write}} + k T_{\mathrm{read}} &< k T_{\mathrm{recompute}}
\end{aligned}`}
            summary="取回 V 字节要 V/B，重算要 V/r，所以只要网速 B > r（1.41 GB/s）取回就比重算快；低于 1.41 GB/s（如 10 GbE 1.25 GB/s）直接重算更快！"
            liveStrip={<span>{`当前复用间隔 ${reuseSec}s → 需 ${tier.reqGB.toFixed(1)} GB (${tier.minTier})`}</span>}
          >
            <FormulaDetailFold title="为什么 r = 1.41 GB/s 同时管着容量和网速门槛？" tag="量纲对照" tone="#7ab3f8" defaultOpen={false}>
              <ul>
                <li><code>C ≥ rT</code>：只要数据必须保留 <code>T</code> 秒才能再被命中，期间新产生的 <code>rT</code> 字节就得全留在缓存里。</li>
                <li><code>T_read &lt; T_recompute</code>：约去 KV 大小 <code>V</code> 后得到 <code>B &gt; r</code>。若远端只有 10 GbE（<code>1.25 GB/s</code>），跨网拉缓存比本地直接重算还慢。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            既然每层只需本层 KV，把前面读慢的那一段提前垫进 HBM 缓冲区，就能让后面全被计算吃掉。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="CachedAttention 预加载缓冲区大小"
            tone="#52d1a0"
            shapeTex={String.raw`448\text{ MiB}`}
            tex={String.raw`\begin{aligned}
S_{\mathrm{buf}} &= B_{\mathrm{PCIe}} \cdot (T_{\mathrm{read}} - T_{\mathrm{new}})
\end{aligned}`}
            summary="PCIe 整份读完比计算多出来的那段时间乘以带宽，正是开算前必须预先垫进 HBM 的字节数（约 13–14 层，448 MiB）。"
            liveStrip={<span>{`当前预加载 ${preloadLayers} 层 (${pre.preloadMiB} MiB) → 总耗时 ${pre.totalMs.toFixed(1)} ms`}</span>}
          >
            <FormulaDetailFold title="为什么 Mooncake 线上 trace 里容量超过 50,000 块几乎不涨命中率？">
              <p>因为超过一半的块一辈子只出现一次（冷尾），而 10% 的热点块贡献了 77% 的复用——所以 SSD 的 3.15% 准入额必须优先留给“二次确认的热门前缀”，绝不能见谁都写！</p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
