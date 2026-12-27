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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 为什么要把大矩阵切成小块？</strong>
          HBM 显存慢又费电，而片上共享内存（SMEM）只有几百 KB。如果不切块，每算一个数字都要重读一遍大矩阵；切块放进片上，就能<strong>一次搬进来反复复用几十上百次</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>② 占用率（Occupancy）高就一定快吗？</strong>
          <strong>不一定！</strong>很多新手硬凑 100% 占用率，把分块砍小了，结果 HBM 重复读取暴涨。唯一金标准是第 4 章的 <strong>Little 定律</strong>：驻留线程在途字节够不够填满显存管道？
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 切块越大越好吗？</strong>
          也不是。单块从 <code>32²</code> 扩到 <code>128²</code>，流量骤降 <strong>4 倍</strong>，但单块占用暴涨 10 倍，单个 SM 只能塞下 <strong>1 块</strong>，容易失去并发掩盖！
        </div>
      </div>

      {/* Lab A: H100 SM 4D Quota + Little's Law */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · H100 单 SM 四维资源木桶 & Little 定律覆盖检验</div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`每块线程数：${threadsPerBlock}（${threadsPerBlock / 32} Warps）`}</span>
            <input type="range" min="128" max="512" step="64" value={threadsPerBlock} onChange={(e) => setThreadsPerBlock(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每线程寄存器：${regsPerThread} 个`}</span>
            <input type="range" min="32" max="256" step="32" value={regsPerThread} onChange={(e) => setRegsPerThread(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每块共享内存：${smemKiB} KiB`}</span>
            <input type="range" min="32" max="200" step="1" value={smemKiB} onChange={(e) => setSmemKiB(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每 Warp 挂起宽加载：${loadsPerWarp} 条 (512 B/条)`}</span>
            <input type="range" min="1" max="6" step="1" value={loadsPerWarp} onChange={(e) => setLoadsPerWarp(Number(e.target.value))} />
          </div>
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

        <div className="vlm-kpi-grid">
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
        <div className="mono panel-kicker">实验 B · GEMM 分块博弈（M=1024, K=4096, N=12288, k=32 · 理论下界 128 MiB）</div>

        <div className="sub-toolbar">
          {[32, 64, 128].map((sz) => (
            <button key={sz} type="button" className={`seg-btn ${tileSize === sz ? 'active' : ''}`} onClick={() => setTileSize(sz)}>
              {`分块 ${sz}×${sz}`}
            </button>
          ))}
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
            tex={String.raw`B_{\mathrm{have}} = W_{\mathrm{active}} \times N_{\mathrm{load}} \times 512\text{ B} \ge R_{\mathrm{SM}} \times L`}
            summary="别光盯着 Occupancy 百分比。只要驻留的 Warp 数乘上每 Warp 并发挂起的宽加载字节数，大于单 SM 带宽份额乘以延迟（15.2 KB），显存管道就已经吃饱了！"
            liveStrip={<span className="mono">{`当前：${occ.activeWarps}×${loadsPerWarp}×512 = ${occ.bHaveBytes.toLocaleString()} B vs 需求 15,227 B（${occ.coverage.toFixed(2)}×）`}</span>}
          />

          <FormulaBridge
            fromLabel="确认单个 SM 不会被延迟饿死"
            toLabel="核算分块尺寸 (m, n) 对 HBM 总流量的影响"
            reason="输出矩阵切得越碎，相邻块重复读取 A 和 W 的次数就成倍增加。"
            tone="#52d1a0"
          />

          <FormulaStepCard
            step={2}
            total={2}
            title="GEMM 分块 HBM 实际总流量"
            tone="#52d1a0"
            shapeTex={String.raw`V(m,n) = \text{MiB}`}
            tex={String.raw`V(m,n) = \frac{N}{n}(2MK) + \frac{M}{m}(2KN) + 2MN`}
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
