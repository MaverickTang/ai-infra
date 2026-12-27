import { useState } from 'react';
import {
  calcSpeculativeDecode,
  getDsparkTable,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function SpecDecodeStep() {
  const [acceptProb, setAcceptProb] = useState(0.75);
  const [draftMs, setDraftMs] = useState(0.1);

  const spec = calcSpeculativeDecode({ acceptProb, draftMs, verifyMs: 26.26 });
  const dspark = getDsparkTable();
  const bestK = dspark.reduce((best, r) => (r.ratePerMs > best.ratePerMs ? r : best), dspark[0]);

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={4} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>① 推测解码为什么数学上严格无损？</strong>
          随机采样时按 <code>min(1, p/q)</code> 接受草稿，拒绝后从归一化正差额 <code>[p−q]_+</code> 里重采样——两路概率相加<strong>严格等于原目标分布 p(x)</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 为什么并行验证 5 个词几乎不慢？</strong>
          Decode 卡在读 15 GB 权重！多算 4 行只多 0.2 ms 算力，总耗时仍约 <code>26.26 ms</code>——只要草稿能猜对 <code>a=0.75</code>，每轮吐 <strong>3.05 个词（8.64 ms/tok）</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ 草稿是不是越长越划算？</strong>
          <strong>不是！</strong>越靠后全接受概率连乘衰减越狠。练习 8-8 的 DSpark 逐位置接受率下，<strong>验证 k=4 达到峰值 12.000 tok/ms</strong>，第 5 个反而拖后腿！
        </div>
      </div>

      {/* Lab A: Speculative Decoding Acceptance & Query Budget */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 4 草稿 Token 几何级数与查询开销拐点（基准 Decode = 26.26 ms）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${acceptProb === 0.25 ? 'active' : ''}`} onClick={() => setAcceptProb(0.25)}>
            低接受草稿 AAAA (a=0.25)
          </button>
          <button type="button" className={`seg-btn ${acceptProb === 0.75 ? 'active' : ''}`} onClick={() => setAcceptProb(0.75)}>
            高接受草稿 BBBB (a=0.75)
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`单位置接受率 a：${acceptProb.toFixed(2)}`}</span>
            <input type="range" min="0.1" max="0.95" step="0.05" value={acceptProb} onChange={(e) => setAcceptProb(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每轮草稿生成耗时：${draftMs.toFixed(1)} ms（盈亏上限 ${spec.maxDraftMs.toFixed(1)} ms）`}</span>
            <input type="range" min="0.1" max="60" step="0.1" value={draftMs} onChange={(e) => setDraftMs(Number(e.target.value))} />
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每轮平均输出数 E[N]</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${spec.eN.toFixed(2)} tok`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">均摊每 Token 耗时</div>
            <div className="vlm-kpi-val" style={{ color: spec.msPerTok < 26.26 ? '#63d48c' : '#d4735e' }}>
              {`${spec.msPerTok.toFixed(2)} ms/tok`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对普通 Decode 提速</div>
            <div className="vlm-kpi-val" style={{ color: spec.speedup > 1 ? '#63d48c' : '#d4735e' }}>
              {`${spec.speedup.toFixed(2)}×`}
            </div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#7ab3f8' }}>串行 vs DFlash 并行草稿反转：</strong>
          <span>DFlash 前向 1 次仅 <code>3.57 ms</code>（串行 4 次要 <code>14.28 ms</code>），同样输出 3 个词时并行 <strong>9.9 ms/tok</strong> 完胜串行 <code>13.5 ms/tok</code>；但若并行接受率掉到只吐 2 个词，<code>14.9 ms/tok</code> 反输给串行！</span>
        </div>
      </div>

      {/* Lab B: Exercise 8-8 DSpark Optimal Verify Length */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 按把握决定验证长度（练习 8-8：t(k) = 200 + 40k μs）</div>
        <div className="ch4-bar-list">
          {dspark.map((row) => {
            const isBest = row.k === bestK.k;
            return (
              <div key={row.k} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: isBest ? '#63d48c' : 'var(--ink)' }}>
                    {`k = ${row.k}（接受率 ${row.a.toFixed(2)}）${isBest ? ' ← 最优峰值' : ''}`}
                  </strong>
                  <span className="mono ch4-bar-sub">{`E[N]=${row.eN.toFixed(3)} · t=${row.tUs} μs`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(row.ratePerMs / 12.2) * 100}%`, background: isBest ? '#63d48c' : 'rgba(180,151,248,0.5)' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: isBest ? '#63d48c' : 'var(--ink-subtle)' }}>{`${row.ratePerMs.toFixed(3)} tok/ms`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式" title="展开逐步数学式解析：接受率几何级数与边际停止判据">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="4 草稿平均输出数（几何级数）"
            tone="#b497f8"
            shapeTex={String.raw`a=0.75 \to 3.05`}
            tex={String.raw`\mathbb{E}[N] = 1 + a + a^2 + a^3 + a^4`}
            summary="第 1 个修正/额外 token 必得（1），后面每多输出 1 个都必须前面所有草稿全部被接受。"
          />
          <FormulaBridge fromLabel="每多猜 1 个收益越来越小" toLabel="何时立刻停手？" reason="边际时间 ΔT/ΔN 一旦超过当前均耗 T/N，就别再往后验了！" tone="#eab354" />
          <FormulaStepCard
            step={2}
            total={2}
            title="变长验证边际判据"
            tone="#eab354"
            shapeTex={String.raw`\text{最优 } k=4`}
            tex={String.raw`\frac{\Delta T}{\Delta N} < \frac{T}{N}`}
            summary="练习 8-8 中，第 4→5 位置连乘期望新增 ΔN 仅 0.295，多花 40 μs，边际成本 135.6 μs/tok 远差于 k=4 的均耗 83.3 μs/tok，因此立刻停在 k=4！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
