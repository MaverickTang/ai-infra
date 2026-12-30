import { useState } from 'react';
import { calcFa4Pipeline, calcMoePadding } from '../../../data/ch4Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch4FormulaLadder from './Ch4FormulaLadder.jsx';

export default function MatrixVectorPipeStep() {
  const [activeExperts, setActiveExperts] = useState(256);
  const [tileM, setTileM] = useState(16);

  const [matrixScale, setMatrixScale] = useState(1);
  const [expScale, setExpScale] = useState(1);
  const [smemScale, setSmemScale] = useState(1);

  const moe = calcMoePadding({ totalDispatches: 512, activeExperts, tileM });
  const fa4 = calcFa4Pipeline({ matrixScale, expScale, smemScale });

  // Visual preview grid of up to 8 representative experts showing real vs padded rows
  const previewRows = Math.min(32, Math.max(4, Math.ceil(moe.paddedRowsPerExpert)));
  const realCount = Math.min(
    previewRows,
    Math.max(1, Math.round((moe.rowsPerExpert / moe.paddedRowsPerExpert) * previewRows))
  );
  const padScale = moe.paddedRowsPerExpert / Math.max(1, previewRows);

  const units = [
    { key: 'matrix', label: 'Tensor Core 矩阵核', val: fa4.tMatrix, base: 1024, color: '#7ab3f8', note: 'QKᵀ 与 PV 矩阵乘' },
    { key: 'exp', label: 'MUFU 超越函数 (exp)', val: fa4.tExp, base: 1024, color: '#d4735e', note: 'Softmax 逐元素求指数' },
    { key: 'smem', label: 'SMEM 共享内存读写', val: fa4.tSmem, base: 768, color: '#eab354', note: '片上中转搬运分数矩阵' },
  ];

  return (
    <div className="stage-stack">
      <Ch4FormulaLadder activeStage={2} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#b497f8' }}>
        <div className="step-lead-meta">
          <span><code>SM</code>= Streaming Multiprocessor（GPU 流式多处理器计算单元）</span>
          <span><code>MoE</code>= Mixture of Experts（混合专家稀疏模型）</span>
          <span><code>MUFU (exp)</code>= Multi-Function Unit（负责 Softmax 指数的超越函数单元）</span>
          <span><code>SMEM</code>= Shared Memory（SM 片上高速共享内存）</span>
          <span><code>TPU</code>= Tensor Processing Unit（谷歌张量脉动阵列芯片）</span>
        </div>
      </div>

      {/* Lab A: MoE Shape Padding Simulator */}
      <div className="panel-box">
        <div className="mono panel-kicker">对齐惩罚 · MoE 形状补零开销（总分派 512 行 = B=64 × k_top=8）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${activeExperts === 8 ? 'active' : ''}`} onClick={() => setActiveExperts(8)}>
            话题集中：8 专家（64 行/专家）
          </button>
          <button type="button" className={`seg-btn ${activeExperts === 64 ? 'active' : ''}`} onClick={() => setActiveExperts(64)}>
            中等分散：64 专家（8 行/专家）
          </button>
          <button type="button" className={`seg-btn ${activeExperts === 256 ? 'active' : ''}`} onClick={() => setActiveExperts(256)}>
            完全打散：256 专家（2 行/专家）
          </button>
          <button type="button" className={`seg-btn ${tileM === 16 ? 'active' : ''}`} onClick={() => setTileM(16)}>
            GPU 块高 m_t = 16
          </button>
          <button type="button" className={`seg-btn ${tileM === 128 ? 'active' : ''}`} onClick={() => setTileM(128)}>
            TPU 大阵列 m_t = 128
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`被命中的不重复专家数：${activeExperts} 个（每专家平均 ${moe.rowsPerExpert.toFixed(1)} 行）`}</span>
          <input type="range" min="8" max="256" step="8" value={activeExperts} onChange={(e) => setActiveExperts(Number(e.target.value))} />
        </div>

        <div className="ch4-pad-visual" style={{ marginTop: 12 }}>
          <div className="ch4-pad-caption mono">
            <span>{`单个专家分块放大镜（向上取整到 ${tileM} 行的整数倍，每格 ≈ ${padScale.toFixed(1)} 行）`}</span>
            <span style={{ color: moe.etaPct < 40 ? '#d4735e' : '#63d48c' }}>
              {`有效 ${moe.rowsPerExpert.toFixed(1)} 行 / 执行 ${moe.paddedRowsPerExpert} 行`}
            </span>
          </div>
          <div className="ch4-pad-cells">
            {Array.from({ length: previewRows }).map((_, idx) => (
              <span
                key={idx}
                className={idx < realCount ? 'ch4-cell-real' : 'ch4-cell-pad'}
                title={idx < realCount ? '有效 Token 行' : '硬补的零（白做算术）'}
              />
            ))}
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">真实需要算的行数</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>512 行</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">硬件实际执行行数</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${moe.totalExecutedRows.toLocaleString()} 行`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">形状有效率 η_shape</div>
            <div className="vlm-kpi-val" style={{ color: moe.etaPct < 40 ? '#d4735e' : moe.etaPct < 80 ? '#eab354' : '#63d48c' }}>
              {`${moe.etaPct.toFixed(1)}%`}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: B200 SM FlashAttention-4 Three-Unit Pipeline */}
      <div className="panel-box">
        <div className="mono panel-kicker">流水木桶 · B200 SM FlashAttention-4（128×128, d_h=128）三车间并行</div>

        <div className="ch4-upgrade-grid">
          <div className="ch4-upgrade-box">
            <span className="mono" style={{ color: '#7ab3f8' }}>矩阵核 Tensor Core</span>
            <div className="sub-toolbar" style={{ marginTop: 6, marginBottom: 0 }}>
              {[1, 2, 4].map((s) => (
                <button key={s} type="button" className={`seg-btn ${matrixScale === s ? 'active' : ''}`} onClick={() => setMatrixScale(s)}>
                  {`${s}×`}
                </button>
              ))}
            </div>
          </div>
          <div className="ch4-upgrade-box">
            <span className="mono" style={{ color: '#d4735e' }}>超越函数 MUFU (exp)</span>
            <div className="sub-toolbar" style={{ marginTop: 6, marginBottom: 0 }}>
              {[1, 2, 4].map((s) => (
                <button key={s} type="button" className={`seg-btn ${expScale === s ? 'active' : ''}`} onClick={() => setExpScale(s)}>
                  {`${s}×`}
                </button>
              ))}
            </div>
          </div>
          <div className="ch4-upgrade-box">
            <span className="mono" style={{ color: '#eab354' }}>共享内存 SMEM 带宽</span>
            <div className="sub-toolbar" style={{ marginTop: 6, marginBottom: 0 }}>
              {[1, 2].map((s) => (
                <button key={s} type="button" className={`seg-btn ${smemScale === s ? 'active' : ''}`} onClick={() => setSmemScale(s)}>
                  {`${s}×`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 14 }}>
          {units.map((u) => {
            const isMax = u.val === fa4.tau;
            return (
              <div key={u.key} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: isMax ? u.color : 'var(--ink-muted)' }}>
                    {`${u.label}${isMax ? ' ← 最慢短板' : ''}`}
                  </strong>
                  <span className="mono ch4-bar-sub">{u.note}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(u.val / 1024) * 100}%`, background: isMax ? u.color : 'rgba(255,255,255,0.22)' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span>{`${Math.round(u.val)} cyc`}</span>
                  <span style={{ color: isMax ? u.color : 'var(--ink-subtle)' }}>{isMax ? '瓶颈' : '空闲'}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单块总周期 τ = max(...)</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${Math.round(fa4.tau)} cycles`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对原版加速比</div>
            <div className="vlm-kpi-val" style={{ color: fa4.speedup > 1.05 ? '#63d48c' : '#d4735e' }}>
              {`${fa4.speedup.toFixed(2)}×`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前卡死单元</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.88rem', color: '#eab354' }}>
              {fa4.atMax.join(' + ')}
            </div>
          </div>
        </div>
        <div className="explain-grid">
          <div className="explain-card tone-w">
            <h4 className="explain-card-title">用白话看懂：矩阵核为什么挑食？</h4>
            <div className="explain-card-body">
              <p>
                <strong>Tensor Core</strong> 像一台一次必须切一整盒豆腐的机器：哪怕某个 MoE 专家本批只分到 <strong>2 行 Token</strong>，硬件也必须把盒子补满 16 行（TPU 更是 128 行），多出来的 <strong>14 行填零</strong>照样耗电走周期，效率跌到 <code>2 ÷ 16 = 12.5%</code>。
              </p>
              <p>
                <strong>FA4</strong>（FlashAttention-4，第四代片上分块注意力算子）同样讲究均衡：矩阵核、<code>exp</code> 核与共享内存同时开工，木桶只看最慢那块板。
              </p>
            </div>
          </div>
          <div className="explain-card tone-v">
            <h4 className="explain-card-title">B200 FA4 升级方案对照表</h4>
            <div className="data-table-wrap" style={{ marginTop: 4 }}>
              <table className="data-table is-compact">
                <thead>
                  <tr>
                    <th>硬件升级假设</th>
                    <th>三单元周期 (矩阵/SMEM/exp)</th>
                    <th>总周期 τ</th>
                    <th>提速</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>原版基准</td>
                    <td className="mono">1024 / 768 / 1024</td>
                    <td className="mono">1024</td>
                    <td className="mono">1.00×</td>
                  </tr>
                  <tr>
                    <td>只升矩阵核 2×</td>
                    <td className="mono">512 / 768 / 1024</td>
                    <td className="mono">1024</td>
                    <td className="mono" style={{ color: '#d4735e' }}>1.00× (0提速)</td>
                  </tr>
                  <tr>
                    <td>矩阵 + exp 同升 2×</td>
                    <td className="mono">512 / 768 / 512</td>
                    <td className="mono">768</td>
                    <td className="mono" style={{ color: '#eab354' }}>1.33× (撞SMEM)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：形状补零效率 η_shape 与三单元并行周期 τ"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="矩阵分块补零效率"
            tone="#b497f8"
            shapeTex={String.raw`\eta_{\mathrm{shape}} \in (0, 1]`}
            tex={String.raw`\begin{aligned}
\eta_{\mathrm{shape}} &= \frac{M \cdot N \cdot K}{M_{\mathrm{pad}} \cdot N_{\mathrm{pad}} \cdot K_{\mathrm{pad}}} \\
M_{\mathrm{pad}} &= \lceil M / m_t \rceil m_t
\end{aligned}`}
            summary="分子是你真正要算的有效数字乘积，分母是硬件把每一维强行向上凑成固定块高（如 m_t=16 或 TPU 的 128）之后实际跑的乘积。如果 MoE 把请求撒到 256 个专家，每个专家只有 2 行，光 M 维就浪费掉 87.5%！"
            liveStrip={
              <span className="mono">
                {`当前：512 ÷ ${moe.totalExecutedRows.toLocaleString()} = ${moe.etaPct.toFixed(1)}%（浪费 ${(100 - moe.etaPct).toFixed(1)}%）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐个符号与补零取整含义" tag="符号 + 运算" tone="#b497f8" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">M, N, K</span>
                    <span className="formula-sym-text"><strong>真实矩阵尺寸</strong>：本实验总分派 512 行均匀撒给 U 个专家时，单专家真实行数 <code>M = 512 ÷ U</code>。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">m_t, n_t, k_t</span>
                    <span className="formula-sym-text"><strong>硬件硬性块高</strong>：GPU Tensor Core 最小颗粒通常为 16，TPU 大脉动阵列高达 128。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">⌈M/m_t⌉·m_t</span>
                    <span className="formula-sym-text"><strong>向上凑整算式</strong>：<code>2 ÷ 16 = 0.125 → ⌈0.125⌉ = 1 → 1 × 16 = 16</code>，意思是不满一整箱也必须占一整箱填零执行。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="就算单个矩阵块塞得满满当当"
            to="真实注意力算子还要拉上 exp 核和片上内存一起干活"
          >
            硬件可以并行重叠三件事，但每一步都必须等最慢的那个车间收工。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="三单元并行流水下界（木桶效应）"
            tone="#eab354"
            shapeTex={String.raw`\tau = \text{cycles}`}
            tex={String.raw`\begin{aligned}
\tau \ge \max\!\bigl(&T_{\mathrm{matrix}},\; T_{\mathrm{smem}}, \\
&T_{\mathrm{exp}}\bigr)
\end{aligned}`}
            summary="三个车间同时开工，耗时取最大值 max。原版 B200 里矩阵核 1,024 周期、exp 核 1,024 周期、SMEM 768 周期：单把 Tensor Core 翻倍只能得 1.00×；把矩阵与 exp 都翻倍又会撞在 768 周期的 SMEM 上（仅 1.33×）！这也解释了为什么下一代 Rubin 要重点猛升 exp 单元吞吐。"
            liveStrip={
              <span className="mono">
                {`max(${Math.round(fa4.tMatrix)}, ${Math.round(fa4.tSmem)}, ${Math.round(fa4.tExp)}) = ${Math.round(fa4.tau)} cycles（${fa4.speedup.toFixed(2)}×）`}
              </span>
            }
          >
            <FormulaDetailFold title="三个车间分别卡在哪一步？" tag="符号 + 木桶" tone="#eab354" defaultOpen={false}>
              <div className="formula-breakdown">
                <ul className="formula-sym-list">
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">max(·)</span>
                    <span className="formula-sym-text"><strong>并行木桶规则</strong>：三个独立单元同时开工，但下一块必须等最慢那个单元收工才能交付，所以总周期取三者最大值。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">T_matrix</span>
                    <span className="formula-sym-text">算注意力 <code>QKᵀ</code> 和 <code>PV</code> 的矩阵乘时间（原版 1,024 周期）；单独翻倍后仍被 <code>exp</code> 拖在 1,024 周期。</span>
                  </li>
                  <li className="formula-sym-item">
                    <span className="formula-sym-badge">T_exp / T_smem</span>
                    <span className="formula-sym-text">矩阵核和 <code>exp</code> 同升 2× 降到 512 周期后，瓶颈立刻转移到 <code>768 周期</code> 的 SMEM 读写（<code>1024 ÷ 768 = 1.33×</code>）。</span>
                  </li>
                </ul>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
