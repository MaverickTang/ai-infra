import { useState } from 'react';
import {
  calcFlashAttnTiling,
  calcOnlineSoftmaxTrace,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function FlashAttnOnlineStep() {
  const [fedBlocks, setFedBlocks] = useState(3);
  const [bVal, setBVal] = useState(64);

  const trace = calcOnlineSoftmaxTrace(fedBlocks);
  const tile = calcFlashAttnTiling({ b: bVal, L: 8192, d: 128 });
  const tile64 = calcFlashAttnTiling({ b: 64, L: 8192, d: 128 });

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={4} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 标准 Attention 到底有多浪费带宽？</strong>
          <code>L=8192, d=128</code> 时，输入输出 <code>Q, K, V, O</code> 四个加起来才 <strong>8 MiB</strong>；可中间矩阵 <code>S, P</code> 写回又读出产生 <strong>1,024 MiB</strong>（<strong>128 倍</strong>）灾难流量！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 没看完怎么算 Softmax 的最大值 m？</strong>
          <strong>边走边改账！</strong>每读进新的一块发现更大最大值 <code>m'</code>，就给旧分母 <code>ℓ</code> 和旧分子 <code>u</code> 乘上修正因子 <code>r = exp(m − m')</code>，最后结果<strong>零误差精确相等</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ 既然 b 越小省流量，为什么不取 b=1？</strong>
          因为 <code>b=1</code> 时没法调 Tensor Core 矩阵核，而且在线缩放修正次数从 <strong>12,800</strong> 次暴涨 <strong>41 倍</strong>到 <strong>524,288 次</strong>，算力彻底崩溃！
        </div>
      </div>

      {/* Lab A: Online Softmax Step-by-Step Toy Trace */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · Online Softmax 逐块手算模拟器（3 个 KV 块，每块 2 个分数与标量 V）</div>
        <div className="sub-toolbar">
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" className={`seg-btn ${fedBlocks === n ? 'active' : ''}`} onClick={() => setFedBlocks(n)}>
              {`喂入前 ${n} 个 KV 块`}
            </button>
          ))}
        </div>

        <div className="three-pass-strip">
          {trace.trace.map((st) => (
            <div key={st.blockIdx} className="pass-box" style={{ borderColor: st.blockIdx === fedBlocks - 1 ? '#52d1a0' : undefined }}>
              <span className="mono" style={{ color: '#7ab3f8', fontSize: '0.76rem' }}>{`${st.label}: s=[${st.scores.join(', ')}]`}</span>
              <strong>{`m' = ${st.mNew.toFixed(1)} · r = ${st.r.toFixed(4)}`}</strong>
              <span className="pass-sub mono">{`ℓ' = ${st.lNew.toFixed(4)} · u' = ${st.uNew.toFixed(4)}`}</span>
              <span className="pass-sub mono" style={{ color: '#eab354' }}>{`暂估 u/ℓ = ${st.outEst.toFixed(5)}`}</span>
            </div>
          ))}
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: fedBlocks === 3 ? '#63d48c' : '#eab354' }}>
            {fedBlocks === 3 ? '全部扫描完毕！核对离线全局 Softmax 真值：' : `当前仅扫完前 ${fedBlocks}/3 块（继续点“喂入前 3 块”看最终收敛）：`}
          </strong>
          <span className="mono">
            {`在线 u/ℓ = ${trace.finalEst.toFixed(6)} vs 离线真值 = ${trace.offlineExact.toFixed(6)}（绝对误差 ${trace.absError.toExponential(1)}）`}
          </span>
        </div>
      </div>

      {/* Lab B: 99 KB Shared Memory (a, b) Tiling Tradeoff */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 99 KB 共享内存下的 (a, b) 分块对决（对照标准 Attention 1,032 MiB）</div>
        <div className="sub-toolbar">
          {[1, 16, 32, 64, 96].map((b) => (
            <button key={b} type="button" className={`seg-btn ${bVal === b ? 'active' : ''}`} onClick={() => setBVal(b)}>
              {`b = ${b}${b === 64 ? ' (推荐)' : b === 1 ? ' (极端)' : ''}`}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>标准 Attention (落盘 S, P)</strong></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>1,032 MiB</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>{`FlashAttention (a=${tile.a}, b=${bVal})`}</strong>
              <span className="mono ch4-bar-sub">{`Q 切 ${tile.qBlocks} 块 · 占 SMEM ${(tile.smemUsed / 1024).toFixed(1)} / 99 KiB`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(tile.hbmMiB / 1032) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#52d1a0' }}>{`${tile.hbmMiB} MiB`}</span></div>
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最大可行 Q 块行数 a</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${tile.a} 行`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">在线缩放更新总次数</div>
            <div className="vlm-kpi-val" style={{ color: tile.onlineUpdates > tile64.onlineUpdates * 2 ? '#d4735e' : '#63d48c' }}>
              {`${tile.onlineUpdates.toLocaleString()} 次`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对 b=64 更新倍率</div>
            <div className="vlm-kpi-val" style={{ color: bVal === 1 ? '#d4735e' : '#eab354' }}>
              {`${(tile.onlineUpdates / tile64.onlineUpdates).toFixed(1)}×`}
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Online Softmax 递推与 99 KB 分块不等式"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="Online Softmax 滚动修正 5 步曲"
            tone="#d4735e"
            shapeTex={String.raw`\text{片上常驻，S/P 零落盘}`}
            tex={String.raw`\begin{aligned}
m' &= \max(m,\ \max_{j \in B_c} s_j) \\
r &= \exp(m - m'), \quad p_j = \exp(s_j - m') \\
\ell' &= r \ell + \sum p_j, \quad u' = r u + \sum p_j V_j
\end{aligned}`}
            summary="每次遇到新最大值 m'，之前算过的所有旧指数 e^{s-m} 只需统一乘一次 r = e^{m-m'} 就瞬间换算到了新基准 e^{s-m'}！最后全部扫完做一次 u / ℓ 就得到精确输出。"
          />
          <FormulaBridge
            fromLabel="算法上摆脱了整行落盘"
            toLabel="工程上算清 99 KB 共享内存能装多大的 (a, b)"
            reason="Query 块 a 和 Key/Value 块 b 同时抢同一块片上内存，必须兼顾流量与 Tensor Core 粒度。"
            tone="#52d1a0"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="99 KB 共享内存容量约束"
            tone="#52d1a0"
            shapeTex={String.raw`\le 101,376\text{ B}`}
            tex={String.raw`780a + 256b + 4ab \le 101{,}376`}
            summary="当 d=128 时：Q(2ad) + K/V 复用(2bd) + S/P(4ab) + 输出累加器 u(4ad) + 统计量(12a) 合起来就是 780a + 256b + 4ab。取 b=64 得 a=82（404 MiB、12,800 次更新）。"
            liveStrip={<span className="mono">{`当前 a=${tile.a}, b=${bVal}：${tile.smemUsed.toLocaleString()} / 101,376 B`}</span>}
          >
            <FormulaDetailFold title="为什么 b=1 会让更新暴涨 41 倍？" tag="反直觉追问" tone="#eab354">
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                <code>b=1</code> 时每个 Q 块要循环 <code>8,192</code> 次（<code>64 × 8192 = 524,288</code> 次），且退化为逐列向量点积用不上 Tensor Core。工程上往往把 <code>a, b</code> 同时取 64 或 128。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
