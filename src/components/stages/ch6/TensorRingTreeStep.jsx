import { useState } from 'react';
import {
  TP_SCALING_32B,
  calcRingVsTree,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function TensorRingTreeStep() {
  const [msgKiB, setMsgKiB] = useState(10);
  const [selectedTp, setSelectedTp] = useState(16);

  const rv = calcRingVsTree({ n: 8, msgKiB, alphaUs: 0.822, bwGBs: 450 });
  const tpRow = TP_SCALING_32B.find((r) => r.tp === selectedTp) || TP_SCALING_32B[4];
  const maxBarUs = Math.max(rv.ringUs, rv.treeUs, 1);

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① Ring 和 Tree AllReduce 谁更快？</strong>
          Ring 要走 <strong>14 步</strong>（怕延迟），Tree 只需走 <strong>6 步</strong>（但每步传整块怕大包）。在 8 卡 H100 上拐点是 <strong>680 KiB</strong>：小包 Tree 完胜，大包 Ring 反超！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>② 为什么跨机 TP16 反慢于单机 TP8？</strong>
          Qwen3-32B 有 64 层，每步要做 <strong>128 次 AllReduce</strong>！跨出单机走 50 GB/s 网卡，本地读只省了 <code>1.84 ms</code>，通信却暴涨 <code>+3.36 ms</code>（总耗时 <strong>5.15 → 6.67 ms</strong>）！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 记住哪条铁律？</strong>
          <strong>张量并行（TP）原则上绝不跨出超节点（Scale-up 域）边界！</strong>
        </div>
      </div>

      {/* Lab A: Ring vs Tree 680 KiB crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 8 卡 H100 Ring vs Tree AllReduce（α = 0.822 μs, B = 450 GB/s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${msgKiB === 10 ? 'active' : ''}`} onClick={() => setMsgKiB(10)}>
            Decode 小包 (10 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 680 ? 'active' : ''}`} onClick={() => setMsgKiB(680)}>
            黄金交点 (680 KiB)
          </button>
          <button type="button" className={`seg-btn ${msgKiB === 2048 ? 'active' : ''}`} onClick={() => setMsgKiB(2048)}>
            Prefill 大包 (2 MiB)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`单次 AllReduce 消息体积 M：${msgKiB} KiB（交点 M* = ${rv.crossKiB.toFixed(1)} KiB）`}</span>
          <input type="range" min="10" max="4096" step="10" value={msgKiB} onChange={(e) => setMsgKiB(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 12 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>{`Ring（14 步 · ${rv.winner === 'Ring' ? '胜出 ✓' : '较慢'}）`}</strong>
              <span className="mono ch4-bar-sub">{`延迟 ${rv.ringLatUs.toFixed(2)} + 带宽 ${rv.ringBwUs.toFixed(2)} μs`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(rv.ringUs / maxBarUs) * 100}%`, background: '#d4735e' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${rv.ringUs.toFixed(2)} μs`}</span></div>
          </div>

          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>{`Tree（6 步 · ${rv.winner === 'Tree' ? '胜出 ✓' : '较慢'}）`}</strong>
              <span className="mono ch4-bar-sub">{`延迟 ${rv.treeLatUs.toFixed(2)} + 带宽 ${rv.treeBwUs.toFixed(2)} μs`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(rv.treeUs / maxBarUs) * 100}%`, background: '#52d1a0' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${rv.treeUs.toFixed(2)} μs`}</span></div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          当前胜出：<strong style={{ color: rv.winner === 'Tree' ? '#52d1a0' : '#d4735e' }}>{rv.winner}</strong>（快 <strong>{`${rv.speedup.toFixed(2)}×`}</strong>）。
        </p>
      </div>

      {/* Lab B: Qwen3-32B TP1 -> TP16 */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · Qwen3-32B (128K Decode) TP 扩展：为什么多花一倍卡反而更慢？</div>
        <div className="sub-toolbar">
          {TP_SCALING_32B.map((r) => (
            <button key={r.tp} type="button" className={`seg-btn ${selectedTp === r.tp ? 'active' : ''}`} onClick={() => setSelectedTp(r.tp)}>
              {r.label}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          {TP_SCALING_32B.map((r) => {
            const localPct = (r.localMs / 29.35) * 100;
            const commPct = (r.commMs / 29.35) * 100;
            return (
              <div key={r.tp} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: r.crossNode ? '#d4735e' : r.tp === 8 ? '#63d48c' : r.oom ? '#8c8a85' : 'var(--ink)' }}>
                    {r.label}
                  </strong>
                  <span className="mono ch4-bar-sub">{`本地 ${r.localMs.toFixed(2)} + 通信 ${r.commMs.toFixed(2)} ms`}</span>
                </div>
                <div className="ch4-bar-track" style={{ display: 'flex' }}>
                  <div style={{ width: `${localPct}%`, background: '#7ab3f8' }} />
                  <div style={{ width: `${commPct}%`, background: '#d4735e' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: r.crossNode ? '#d4735e' : r.tp === 8 ? '#63d48c' : 'var(--ink)' }}>{`${r.totalMs.toFixed(2)} ms`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: tpRow.crossNode ? '#d4735e' : '#63d48c' }}>{`${tpRow.label} 诊断：`}</strong>
          <span>{tpRow.note}</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Ring vs Tree 与 TP(p) 耗时曲线"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="Ring 与 Tree AllReduce 延迟模型"
            tone="#52d1a0"
            shapeTex={String.raw`M^* = 680\text{ KiB}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{ring}} &= 2(n-1)\alpha + \frac{2(n-1)}{n}\frac{M}{B} \\
T_{\mathrm{tree}} &= 2\log_2 n \cdot \left(\alpha + \frac{M}{B}\right)
\end{aligned}`}
            summary="n=8 时：Ring 跑 14 步但每步带宽系数仅 1.75；Tree 仅跑 6 步但每步传整块（系数 6）。消息小于 680 KiB 选 Tree，大于 680 KiB 选 Ring。"
          />
          <FormulaBridge
            fromLabel="看清单次 AllReduce 成本"
            toLabel="乘上 64 层 × 2 次 = 128 次累加"
            reason="层数越深、跨机带宽越窄，通信项就会反超本地读取项。"
            tone="#d4735e"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="Qwen3-32B TP 单步总耗时"
            tone="#d4735e"
            shapeTex={String.raw`\text{TP8 甜点}`}
            tex={String.raw`T(p) = \frac{29.35\text{ ms}}{p} + 128 \times T_{\mathrm{AR}}(p)`}
            summary="TP8→TP16 本地读取只从 3.67 降到 1.83 ms，跨机网卡却让通信从 1.48 暴涨到 4.84 ms，总耗时恶化到 6.67 ms！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
