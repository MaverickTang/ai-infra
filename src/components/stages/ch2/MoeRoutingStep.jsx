import { useMemo, useState } from 'react';
import { QWEN36_MOE, calcMoeRouting } from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

export default function MoeRoutingStep() {
  const [U, setU] = useState(256); // Unique hit experts out of 256
  const B = 64;
  const res = calcMoeRouting({ B, U });

  // Deterministic spread of `U` active experts across the 16×16 (256) grid so toggling feels authentic
  const activeMask = useMemo(() => {
    const arr = new Array(256).fill(false);
    const step = 256 / res.clampedU;
    for (let i = 0; i < res.clampedU; i += 1) {
      const idx = Math.min(255, Math.floor(i * step));
      arr[idx] = true;
    }
    return arr;
  }, [res.clampedU]);

  const readPct = (res.rLayerMiB / 1536) * 100;

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          稠密模型里“脑容量越大 = 每步算得越慢”，<strong>MoE</strong> 把大 FFN 拆成 256 个小专家、每个词只挑 8 个干活，把显存容量与单步算力彻底解耦。可 64 个用户同时发问时，路由器容易把 256 个专家摸个遍——<strong>算术一分没多，显存搬运却暴涨 32 倍</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>MoE（混合专家）</code>= 稀疏激活 FFN，如 35B 总参每词只算 3B</span>
          <span><code>U（路由并集）</code>= 一整批用户合起来摸到的不同专家数</span>
        </div>
      </div>

      {/* Main Interactive Heatmap + 32x Proof */}
      <div className="panel-box">
        <div className="mono panel-kicker">反直觉实验室 · Qwen3.6 单层 MoE（E=256 个专家，每词选 k_top=8，批大小 B=64，共 512 次分派）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${U === 8 ? 'active' : ''}`} onClick={() => setU(8)}>
            完全集中（U = 8 · 大家全选同一组）
          </button>
          <button type="button" className={`seg-btn ${U === 192 ? 'active' : ''}`} onClick={() => setU(192)}>
            较分散（U = 192）
          </button>
          <button type="button" className={`seg-btn ${U === 256 ? 'active' : ''}`} onClick={() => setU(256)}>
            均匀分散（U = 256 · 全摸一遍！）
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`被命中的不重复专家数 U = ${res.clampedU} / 256`}</span>
          <input type="range" min="8" max="256" step="8" value={U} onChange={(e) => setU(Number(e.target.value))} />
        </div>

        <div className="moe-layout">
          {/* 16x16 = 256 Experts Grid */}
          <div className="moe-grid-wrap">
            <div className="moe-grid" role="img" aria-label={`256 个专家中被激活 ${res.clampedU} 个的热力网格`}>
              {activeMask.map((on, idx) => (
                <span key={idx} className={`moe-cell ${on ? 'is-on' : ''}`} />
              ))}
            </div>
            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-subtle)', marginTop: 6, textAlign: 'center' }}>
              {`亮灯 = 本步必须从显存读取（每盏灯 6 MiB）· 平均每专家分到 ${res.avgRowsPerExpert.toFixed(1)} 行 Token`}
            </div>
          </div>

          {/* Live Proof Bars */}
          <div className="moe-metrics">
            <div className="race-bars" style={{ marginTop: 0 }}>
              <div className="race-row" style={{ gridTemplateColumns: '112px minmax(0,1fr) 86px' }}>
                <span className="mono race-label">计算量 F_expert</span>
                <div className="race-track">
                  <div className="race-fill" style={{ width: '100%', background: '#52d1a0' }} />
                </div>
                <span className="mono race-val" style={{ color: '#52d1a0' }}>{`${res.fLayerGflops.toFixed(3)} G`}</span>
              </div>
              <div className="race-row" style={{ gridTemplateColumns: '112px minmax(0,1fr) 86px' }}>
                <span className="mono race-label">单层读权重 R</span>
                <div className="race-track">
                  <div className="race-fill" style={{ width: `${readPct}%`, background: '#d4735e' }} />
                </div>
                <span className="mono race-val" style={{ color: '#d4735e' }}>{`${res.rLayerMiB} MiB`}</span>
              </div>
            </div>

            <div className="vlm-kpi-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">40 层总专家读取量</div>
                <div className="vlm-kpi-val" style={{ color: res.readAmplify > 16 ? '#d4735e' : '#eab354' }}>
                  {`${res.rTotalGiB.toFixed(2)} GiB`}
                </div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">相对理想情况放大倍数</div>
                <div className="vlm-kpi-val" style={{ color: res.readAmplify > 16 ? '#d4735e' : '#52d1a0' }}>
                  {`${res.readAmplify.toFixed(1)}×`}
                </div>
              </div>
            </div>

            <div className="lens-explain" style={{ marginTop: 10 }}>
              <strong style={{ color: '#d4735e' }}>核心顿悟：</strong>
              <span>
                不管 <code>U</code> 是 8 还是 256，全批总共就是 <code>64 × 8 = 512</code> 次分派，所以计算量永远锁死在 <strong><code>3.221 GFLOPs</code></strong>！
                但因为 <code>U=256</code> 时每个专家只分到 <code>2 行</code>，搬运量却从 <code>48 MiB</code> 暴涨到 <strong><code>1,536 MiB (1.5 GiB)</code></strong>——整整 <strong>32 倍</strong>！
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsed off-track extension: Shape variants & Ch8 MTP preview */}
      <MathDeepDive
        defaultOpen={false}
        badge="拓展对照 · 可跳过"
        title="等参数形状变体与后续章剧透（MTP / 推测解码盈亏线）"
      >
        <div className="vlm-note-grid">
          <div className="vlm-note-card">
            <div className="vlm-note-card-title">形状变体 · 等参数 ≠ 等速度</div>
            <p style={{ margin: 0 }}>
              把宽度 <code>d</code> 减半、层数 <code>L</code> 加到 4 倍，参数量 <code>L·d²</code> 不变，但串行依赖链拉长 4 倍、矩阵变碎更难跑满！
              同理，粗专家（64 选 4）比细专家（256 选 16）矩阵更厚，更容易吃满算力。
            </p>
          </div>
          <div className="vlm-note-card">
            <div className="vlm-note-card-title">后续第 8 章剧透 · MTP 与推测解码盈亏线</div>
            <p style={{ margin: 0 }}>
              轻量头先猜 <code>k</code> 词（耗时 <code>T_s</code>），主模型 1 次并行验完（耗时 <code>T_v</code>）。只有平均通过词数 <strong><code>ḡ &gt; (T_s + T_v) ÷ T_d</code></strong> 才赚！比如 <code>T_d=20ms, T_s+T_v=30ms</code>：通过 2 词赚 25%，只过 1 词反而倒亏 10 ms。
            </p>
          </div>
        </div>
      </MathDeepDive>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：为什么 MoE 计算量不变，读取量却差 32 倍？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="单层路由专家的总计算量（与分散度 U 无关）"
            tone="#52d1a0"
            shapeTex={String.raw`\sum t_e = m \cdot k_{\mathrm{top}}`}
            tex={String.raw`\begin{aligned}
F_{\mathrm{routed}} &= 2 \times N_e \times m \times k_{\mathrm{top}}
\end{aligned}`}
            summary="不管 512 次分派是挤在 8 个专家里还是撒进 256 个专家里，所有专家收到的 Token 行数加起来永远等于 m × k_top，所以总计算量一模一样！"
            liveStrip={<span className="mono">{`2 × 3,145,728 × 64 × 8 = 3.221 GFLOPs / 层`}</span>}
          >
            <FormulaDetailFold title="为什么 ∑t_e 恒等于 m × k_top？" tag="守恒直觉" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>m × k_top（总分派票数）</div>64 个 Token × 每词投给 8 个专家 = 固定发出 <code>512</code> 张工作票。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>2 × N_e（每票算术量）</div>每张票都要在 1 个 <code>N_e = 3.15M</code> 的专家里做 <code>2N_e</code> 次乘加，算力只跟票数走，不管票撒得多散。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="算术总量不变" to="显存搬运总量却看“碰了多少个不同专家 U”">
            只要某个专家被哪怕 1 个 Token 选中，它一整份 6 MiB 的权重就必须从显存搬进芯片！
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="单层路由专家的显存读取量"
            tone="#d4735e"
            shapeTex={String.raw`k_{\mathrm{top}} \le U \le E`}
            tex={String.raw`R_{\mathrm{expert}} = b_W \times N_e \times U`}
            summary="每个专家权重体积是 b_W × N_e（6 MiB），乘上这批 Token 一共摸到了多少个“不重复专家 U”！U 最小是 8，最大是 256——恰好相差 32 倍。"
            liveStrip={<span className="mono">{`当前 U=${res.clampedU} → 2 B × 3,145,728 × ${res.clampedU} = ${res.rLayerMiB} MiB / 层`}</span>}
          >
            <FormulaDetailFold title="每个符号含义（一眼分清 N_e、k_top、E 和 U）" tag="符号含义" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>N_e（单个专家参数数）</div>SwiGLU 三矩阵 <code>3 × d × f = 3,145,728</code>（BF16 下 <code>6 MiB</code>）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>k_top（每人选几个）</div>Qwen3.6 每词选 8 个，决定单个用户的计算量。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>E（专家总数）</div>Qwen3.6 每层一共 256 个专家，决定显存容量。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>U（本批并集大小）</div>这一批所有人<strong>合起来</strong>摸到了几个不重复的专家，决定搬运量！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
