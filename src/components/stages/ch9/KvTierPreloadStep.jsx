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
          <span><code>DRAM</code>（Dynamic Random Access Memory，主机动态内存）/ <code>SSD</code>（Solid-State Drive，固态硬盘）</span>
          <span><code>DWPD</code>（Drive Writes Per Day，保修期内每日允许全盘擦写次数）</span>
          <span><code>Mooncake</code>（月之暗面开源 PD 分离与分级 KV 池参考）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：算多快，就吐多快</strong>
          <p>每算完一段无命中长文，GPU 就像印钞机一样以 <code>r = 1.41 GB/s</code> 的速度产出新 KV。如果想把这份记忆留 10 分钟等用户下一轮追问，光一张卡就得攒下 <code>846 GB</code>，远超 HBM（High Bandwidth Memory）显存容量——必须顺着 DRAM → 本地 SSD → 远端存储池逐级下沉。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>分级存储藏着两道物理红线：一是读比算慢，必须像 <code>CachedAttention</code> 那样<strong>提前预加载前 14 层</strong>，才能把 PCIe 搬运完全藏进后续计算；二是闪存寿命有限，见谁都往 SSD 写会以 <code>31.7×</code> 速度烧穿保修，所以准入阀值必须卡在 <code>≤ 3.15%</code>，只存高频热前缀。</p>
        </div>
      </div>

      {/* Lab A: 4-tier DGX A100 Storage & Reuse Interval */}
      <div className="panel-box">
        <div className="mono panel-kicker">结构对照 · DGX A100 每卡四级 KV 存储（对比重算 8K = 856 ms）</div>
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
        <div className="mono panel-kicker">机制拆解 · CachedAttention 逐层预加载流水线（36 层 × 32 MiB · 256 新 token 计算 = 30.9 ms）</div>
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
        <div className="mono panel-kicker">寿命边界 · Solidigm D7-P5520 (3.84 TB, 1 DWPD = 44.4 MB/s) 寿命门禁</div>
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
            <FormulaDetailFold title="符号逐项拆解：为何 r = 1.41 GB/s 同时管着容量与网速门槛？" tag="量纲对照" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>C ≥ r · T</code></strong>：<code>r</code> 是每张卡生产新 KV 的速率（<code>1.41 GB/s</code>），<code>T</code> 是用户两次复用之间的等待秒数。两者<strong>相乘</strong>得这段时间内所有必须留存的 KV 总量，即最小缓存容量 <code>C</code>。</li>
                <li><strong><code>T<sub>write</sub> + kT<sub>read</sub> &lt; kT<sub>recompute</sub></code></strong>：把一份缓存写进去 1 次、未来被命中复用 <code>k</code> 次，总花销必须小于直接重算 <code>k</code> 次。</li>
                <li><strong>约去体积 <code>V</code> 得 <code>B &gt; r</code></strong>：单看一次读取，如果链路带宽 <code>B</code>（如 10 GbE <code>1.25 GB/s</code>）连 GPU 生成速率 <code>r</code> 都追不上，跨网拉缓存反而比本地重算更慢。</li>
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
            <FormulaDetailFold title="符号与冷尾定律：为何预加载缓冲区与准入控制缺一不可？">
              <ul className="formula-sym-list">
                <li><strong><code>T<sub>read</sub> − T<sub>new</sub></code></strong>：PCIe 读完 36 层历史 KV（<code>49.2 ms</code>）比 GPU 算完 256 个新 token（<code>30.9 ms</code>）多出的“时间缺口”。</li>
                <li><strong><code>× B<sub>PCIe</sub></code></strong>：缺口秒数乘以 PCIe 有效带宽，等于开算前必须提前垫进 HBM 的缓冲量 <code>S<sub>buf</sub></code>（约 13–14 层，<code>448 MiB</code>），把缺口刚好填平。</li>
                <li><strong>准入策略</strong>：线上 trace 中超过一半缓存块一辈子只出现 1 次（冷尾），而 10% 热点块贡献了 77% 复用——SSD 的 <code>3.15%</code> 写入额度必须留给“二次确认的热门前缀”。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
