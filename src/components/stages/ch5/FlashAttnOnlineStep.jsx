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

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          标准 Attention 的输入输出 <code>Q, K, V, O</code> 加起来才 8 MiB，却因把中间分数矩阵 <code>S, P</code> 写回显存又读出而暴涨到 <strong>1,024 MiB（128 倍）</strong>。FlashAttention 用 <strong>Online Softmax</strong> 边扫 KV 块边乘修正因子 <code>r = exp(m − m')</code> 改账，做到<strong>零落盘、零误差</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>Online Softmax</code>= 边读边更新最大值 m、分母 ℓ 与加权分子 u</span>
          <span><code>(a, b) 分块</code>= a 为 Q 块行数，b 为 K/V 块行数（同抢 99 KiB SMEM）</span>
        </div>
      </div>

      {/* Lab A: Online Softmax Step-by-Step Toy Trace */}
      <div className="panel-box">
        <div className="mono panel-kicker">原理模拟 · Online Softmax 逐块手算 trace（3 个 KV 块，每块 2 个分数与标量 V）</div>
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
        <div className="mono panel-kicker">物理权衡 · 99 KB 共享内存下的 (a, b) 分块对决（对照标准 Attention 1,032 MiB）</div>
        <div className="sub-toolbar">
          {[1, 16, 32, 64, 96].map((b) => (
            <button key={b} type="button" className={`seg-btn ${bVal === b ? 'active' : ''}`} onClick={() => setBVal(b)}>
              {`b = ${b}${b === 64 ? ' (推荐)' : b === 1 ? ' (极端)' : ''}`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          {(() => {
            const qSliceH = Math.max(10, Math.min(34, (tile.a / 128) * 34));
            const kvSliceH = Math.max(4, Math.min(46, (bVal / 96) * 46));
            const smemPct = Math.min(1, tile.smemUsed / (99 * 1024));
            const updatesWarn = bVal === 1;
            return (
              <svg viewBox="0 0 740 158" width="100%" role="img" aria-label="FlashAttention Q 常驻与 KV 流式分块 SMEM 示意图">
                <defs>
                  <marker id="ch5-fa-arr-amber" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#eab354" strokeWidth="1.4" />
                  </marker>
                  <marker id="ch5-fa-arr-green" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M1 1 L7 4 L1 7" fill="none" stroke="#52d1a0" strokeWidth="1.4" />
                  </marker>
                </defs>

                {/* Left HBM box */}
                <rect x="14" y="14" width="210" height="130" rx="8" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
                <text x="26" y="28" fill="#a19f9a" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">HBM 显存 (L=8192, d=128)</text>

                {/* Q matrix */}
                <text x="48" y="42" textAnchor="middle" fill="#7ab3f8" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">Q</text>
                <rect x="26" y="46" width="44" height="78" rx="3" fill="rgba(122,179,248,0.06)" stroke="rgba(122,179,248,0.4)" />
                <rect x="26" y="58" width="44" height={qSliceH} fill="rgba(122,179,248,0.36)" stroke="#7ab3f8" strokeWidth="1.4" />
                <text x="48" y="136" textAnchor="middle" fill="#7ab3f8" fontSize="8.2" fontFamily="var(--mono)">{`a=${tile.a}`}</text>

                {/* K matrix */}
                <text x="113" y="42" textAnchor="middle" fill="#eab354" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">K</text>
                <rect x="86" y="46" width="54" height="78" rx="3" fill="rgba(234,179,84,0.06)" stroke="rgba(234,179,84,0.4)" />
                <rect x="86" y="64" width="54" height={kvSliceH} fill="rgba(234,179,84,0.38)" stroke="#eab354" strokeWidth="1.4" />
                <text x="113" y="136" textAnchor="middle" fill="#eab354" fontSize="8.2" fontFamily="var(--mono)">{`b=${bVal} 行`}</text>

                {/* V matrix */}
                <text x="183" y="42" textAnchor="middle" fill="#eab354" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">V</text>
                <rect x="156" y="46" width="54" height="78" rx="3" fill="rgba(234,179,84,0.06)" stroke="rgba(234,179,84,0.4)" />
                <rect x="156" y="64" width="54" height={kvSliceH} fill="rgba(234,179,84,0.38)" stroke="#eab354" strokeWidth="1.4" />
                <text x="183" y="136" textAnchor="middle" fill="#eab354" fontSize="8.2" fontFamily="var(--mono)">{`b=${bVal} 行`}</text>

                {/* Gap 1: Streaming arrow + S/P zero spill badge */}
                <text x="259" y="57" textAnchor="middle" fill="#eab354" fontSize="8.6" fontFamily="var(--mono)">KV 滑入</text>
                <line x1="224" y1="68" x2="292" y2="68" stroke="#eab354" strokeWidth="1.8" markerEnd="url(#ch5-fa-arr-amber)" />
                <text x="259" y="81" textAnchor="middle" fill="#8c8a85" fontSize="8" fontFamily="var(--mono)">{`${tile.innerSteps} 步`}</text>

                <rect x="229" y="96" width="60" height="22" rx="11" fill="rgba(82,209,160,0.14)" stroke="#52d1a0" strokeWidth="1" />
                <text x="259" y="110" textAnchor="middle" fill="#52d1a0" fontSize="8" fontWeight="700" fontFamily="var(--mono)">S/P 零落盘</text>

                {/* Center SMEM box */}
                <rect x="294" y="14" width="296" height="130" rx="8" fill="rgba(234,179,84,0.05)" stroke="rgba(234,179,84,0.45)" strokeWidth="1.3" />
                <text x="306" y="28" fill="#eab354" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">片上 99 KiB SMEM（Q 常驻 · K/V 复用）</text>

                <rect x="306" y="38" width="84" height="44" rx="5" fill="rgba(122,179,248,0.14)" stroke="#7ab3f8" strokeWidth="1.2" />
                <text x="348" y="56" textAnchor="middle" fill="#7ab3f8" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">Q_i 常驻</text>
                <text x="348" y="72" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`a = ${tile.a} 行`}</text>

                <rect x="400" y="38" width="84" height="44" rx="5" fill="rgba(234,179,84,0.16)" stroke="#eab354" strokeWidth="1.2" />
                <text x="442" y="56" textAnchor="middle" fill="#eab354" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">K_j / V_j</text>
                <text x="442" y="72" textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)">{`b = ${bVal} 行`}</text>

                <rect x="494" y="38" width="84" height="44" rx="5" fill="rgba(82,209,160,0.10)" stroke="#52d1a0" strokeWidth="1.2" strokeDasharray="3 2" />
                <text x="536" y="56" textAnchor="middle" fill="#52d1a0" fontSize="9.5" fontWeight="700" fontFamily="var(--mono)">S/P 临时</text>
                <text x="536" y="72" textAnchor="middle" fill="#a19f9a" fontSize="8.5" fontFamily="var(--mono)">{`${tile.a}×${bVal}`}</text>

                <rect x="306" y="90" width="272" height="24" rx="5" fill={updatesWarn ? 'rgba(212,115,94,0.16)' : 'rgba(82,209,160,0.12)'} stroke={updatesWarn ? '#d4735e' : '#52d1a0'} strokeWidth="1" />
                <text x="442" y="106" textAnchor="middle" fill={updatesWarn ? '#d4735e' : '#f2efe9'} fontSize="8.9" fontWeight="700" fontFamily="var(--mono)">
                  {`Online (m, ℓ, u) · 更新 ${tile.onlineUpdates.toLocaleString()} 次`}
                </text>

                <rect x="306" y="120" width="272" height="7" rx="3.5" fill="rgba(255,255,255,0.08)" />
                <rect x="306" y="120" width={Math.max(6, smemPct * 272)} height="7" rx="3.5" fill={smemPct > 0.92 ? '#eab354' : '#52d1a0'} />
                <text x="442" y="138" textAnchor="middle" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">
                  {`SMEM ${(tile.smemUsed / 1024).toFixed(1)} / 99 KiB · Q 切 ${tile.qBlocks} 块`}
                </text>

                {/* Gap 2: writeback O */}
                <text x="611" y="67" textAnchor="middle" fill="#52d1a0" fontSize="8.5" fontFamily="var(--mono)">u / ℓ</text>
                <line x1="590" y1="78" x2="630" y2="78" stroke="#52d1a0" strokeWidth="1.8" markerEnd="url(#ch5-fa-arr-green)" />
                <text x="611" y="91" textAnchor="middle" fill="#8c8a85" fontSize="8" fontFamily="var(--mono)">写回</text>

                {/* Right HBM O */}
                <rect x="632" y="14" width="94" height="130" rx="8" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
                <text x="679" y="28" textAnchor="middle" fill="#52d1a0" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">HBM 输出</text>
                <text x="679" y="42" textAnchor="middle" fill="#52d1a0" fontSize="9.2" fontWeight="700" fontFamily="var(--mono)">O</text>
                <rect x="654" y="46" width="50" height="78" rx="3" fill="rgba(82,209,160,0.06)" stroke="rgba(82,209,160,0.4)" />
                <rect x="654" y="58" width="50" height={qSliceH} fill="rgba(82,209,160,0.38)" stroke="#52d1a0" strokeWidth="1.4" />
                <text x="679" y="136" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">仅写 1× (2M)</text>
              </svg>
            );
          })()}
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
        {bVal === 1 && (
          <p style={{ margin: '8px 0 0', fontSize: '0.78rem', color: '#eab354', lineHeight: 1.5 }}>
            注：纯按共享内存算 <code>b=1</code> 时理论上限 <code>a_max = {tile.aMax}</code> 行，但受硬件寄存器与常用 tile 尺寸封顶，代码里按 <code>Math.min(128, aMax)</code> 截断为 <strong>128 行</strong>。
          </p>
        )}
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
          >
            <FormulaDetailFold title="为什么乘一次 r 就能无损换基准？" tag="符号 + 推导" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>指数法则抵消</div>旧权重是 <code>exp(s − m)</code>，乘上 <code>r = exp(m − m')</code> 后指数相加正好抵消 <code>m</code>，变成 <code>exp(s − m')</code>。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>ℓ 与 u 同步缩放</div>分母 <code>ℓ</code> 和分子 <code>u</code> 都是旧权重的线性组合，所以同乘 <code>r</code> 就把整笔旧账一键迁到了新基准！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="算法上摆脱了整行落盘"
            to="工程上算清 99 KB 共享内存能装多大的 (a, b)"
          >
            Query 块 a 和 Key/Value 块 b 同时抢同一块片上内存，必须兼顾流量与 Tensor Core 粒度。
          </FormulaBridge>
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
