import { useState } from 'react';
import { QWEN3_8B_LAYER, calcQwen8bForward } from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

export default function LayerAnatomyStep() {
  const [preset, setPreset] = useState('prefill8k'); // 'prefill8k' | 'prefill512' | 'decode8k'
  const [P, setP] = useState(8192);
  const [S, setS] = useState(0);

  const res = calcQwen8bForward({ B: 1, P, S, mOut: 1 });
  const maxFlop = Math.max(res.fLinear, res.fAttn, 1);
  const linPct = (res.fLinear / maxFlop) * 100;
  const attnPct = Math.max((res.fAttn / maxFlop) * 100, res.fAttn > 0 ? 1.5 : 0);

  // Live FLOPs share breakdown (linear split into QKV/O ~21.7% and SwiGLU FFN ~78.3%)
  const ffnFrac = QWEN3_8B_LAYER.ffnSharePct / 100;
  const projFrac = 1 - ffnFrac;
  const fProj = res.fLinear * projFrac;
  const fFfn = res.fLinear * ffnFrac;
  const fSum = Math.max(res.fTotal, 1);
  const projSharePct = (fProj / fSum) * 100;
  const ffnSharePct = (fFfn / fSum) * 100;
  const attnShareTotalPct = (res.fAttn / fSum) * 100;

  const fmtFlopShort = (val) => (val >= 1e12 ? `${(val / 1e12).toFixed(2)} T` : `${(val / 1e9).toFixed(2)} G`);

  // Compute proportional stacked bar widths summing to exactly 364px
  const BAR_W = 364;
  let wProj = res.fLinear > 0 ? Math.max((fProj / fSum) * BAR_W, 2) : 0;
  let wFfn = res.fLinear > 0 ? Math.max((fFfn / fSum) * BAR_W, 2) : 0;
  let wAttn = res.fAttn > 0 ? Math.max((res.fAttn / fSum) * BAR_W, 2) : 0;
  const wTotal = wProj + wFfn + wAttn;
  if (wTotal > 0) {
    const scale = BAR_W / wTotal;
    wProj *= scale;
    wFfn *= scale;
    wAttn *= scale;
  }

  // Map (S, P) onto an 8×8 interactive causal mask grid
  const GRID_N = 8;
  const totalCtx = Math.max(S + P, 1);
  let sCols = 0;
  if (S > 0) {
    if (P <= 1) {
      sCols = GRID_N - 1;
    } else {
      const rawS = Math.round((S / totalCtx) * GRID_N);
      sCols = Math.min(GRID_N - 1, Math.max(1, rawS));
    }
  }
  const pCols = GRID_N - sCols;
  const pairHist = P * S;
  const pairTri = Math.round((P * (P + 1)) / 2);

  const bottleneckHint =
    attnShareTotalPct >= 30
      ? '长输入读题：注意力二次项显著膨胀'
      : attnShareTotalPct >= 5
        ? '过渡区间：线性层为主，注意力明显抬升'
        : '短输入 / Decode：线性层计算几乎占满';

  const pickPreset = (id) => {
    setPreset(id);
    if (id === 'prefill8k') {
      setP(8192);
      setS(0);
    } else if (id === 'prefill512') {
      setP(512);
      setS(0);
    } else {
      setP(1);
      setS(8192);
    }
  };

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          第 1 章把模型当整块黑盒用 <code>2BN</code> 估粗账，看不出几十亿参数躲在哪一层，也漏掉了随对话长度暴涨的<strong>注意力打分</strong>。把单层拆开，就能一眼看清 <strong>78.3% 参数压在 FFN</strong>，而读题时因果掩码让 8,192 个词不像 RNN 那样排队串行，可以一口气并行算完。
        </p>
        <div className="step-lead-meta">
          <span><code>Attention</code>（自注意力：翻看前文找词间关系）/ <code>FFN</code>（Feed-Forward Network，前馈网络）</span>
          <span><code>SwiGLU</code>（门控线性单元激活）/ <code>RMSNorm</code>（均方根归一化）</span>
          <span><code>RNN</code>（Recurrent Neural Network，必须串行排队的老架构）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：78.3% 权重躲在哪里？</strong>
          <p>把 <code>Qwen3-8B</code> 单层剖开：QKV 与输出投影仅占 <code>21.7%</code>，而 FFN 前馈层（三个大矩阵 <code>gate / up / down</code>）独揽 <strong><code>78.3%</code></strong> 参数。因此逐字生成（Decode）时，搬运时间的大头几乎全花在搬运 FFN 权重上。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>破局机制与工程代价</strong>
          <p>Transformer 相比 RNN 的杀手锏是<strong>因果掩码并行</strong>：读题（Prefill）时 8,192 个词可以一口气拼成大矩阵喂给 Tensor Core；但代价是自注意力打分随序列长度 <code>P</code> 呈<strong>平方级</strong>增长，上下文越长注意力占比越高。</p>
        </div>
      </div>

      {/* Main Interactive Panel: Qwen3-8B single layer */}
      <div className="panel-box">
        <div className="mono panel-kicker">真实解剖 · Qwen3-8B 单层 FLOPs 实时构成与因果掩码（L=36, d=4096, f=12288, n_Q=32, n_KV=8, d_h=128）</div>
        <div className="svg-wrap wide-scroll">
          <svg viewBox="0 0 740 218" width="100%" role="img" aria-label="Qwen3-8B 实时单层 FLOPs 构成与 8×8 因果掩码联动示意图">
            <defs>
              <pattern id="ch2-future-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="6" height="6" fill="#14161a" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
              </pattern>
            </defs>

            {/* Left panel: Live stacked FLOPs breakdown */}
            <rect x="10" y="10" width="392" height="178" rx="6" fill="#101318" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            <text x="24" y="30" fill="#f2efe9" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
              单层 FLOPs 占比（实时联动 P / S）
            </text>
            <text x="24" y="47" fill="#a19f9a" fontSize="10.5" fontFamily="var(--mono)">
              {`P=${P.toLocaleString()}, S=${S.toLocaleString()} · 总计 ${fmtFlopShort(res.fTotal)}FLOPs`}
            </text>

            {/* Proportional horizontal stacked bar (total 364px) */}
            <rect x="24" y="60" width="364" height="30" rx="3" fill="#181c22" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            {wProj > 0 && (
              <rect x="24" y="60" width={wProj} height="30" fill="#7ab3f8" />
            )}
            {wFfn > 0 && (
              <rect x={24 + wProj} y="60" width={wFfn} height="30" fill="#eab354" />
            )}
            {wAttn > 0 && (
              <rect x={24 + wProj + wFfn} y="60" width={wAttn} height="30" fill="#4fd1c5" />
            )}

            {/* Breakdown legend rows (never overlap regardless of percentages) */}
            <rect x="24" y="108" width="10" height="10" rx="2" fill="#7ab3f8" />
            <text x="40" y="117" fill="#d9d6d0" fontSize="11">QKV / O 投影（占线性层 21.7%）</text>
            <text x="388" y="117" textAnchor="end" fill="#7ab3f8" fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {`${fmtFlopShort(fProj)} · ${projSharePct.toFixed(1)}%`}
            </text>

            <rect x="24" y="130" width="10" height="10" rx="2" fill="#eab354" />
            <text x="40" y="139" fill="#d9d6d0" fontSize="11">SwiGLU FFN（占线性层 78.3%）</text>
            <text x="388" y="139" textAnchor="end" fill="#eab354" fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {`${fmtFlopShort(fFfn)} · ${ffnSharePct.toFixed(1)}%`}
            </text>

            <rect x="24" y="152" width="10" height="10" rx="2" fill="#4fd1c5" />
            <text x="40" y="161" fill="#d9d6d0" fontSize="11">注意力 QKᵀ+AV（0 参数）</text>
            <text x="388" y="161" textAnchor="end" fill="#4fd1c5" fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {`${fmtFlopShort(res.fAttn)} · ${attnShareTotalPct.toFixed(1)}%`}
            </text>

            <text x="24" y="179" fill="#8c8a85" fontSize="10.2">
              {bottleneckHint}
            </text>

            {/* Right panel: 8×8 Interactive Causal Mask Grid */}
            <rect x="414" y="10" width="316" height="178" rx="6" fill="#101318" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            <text x="428" y="30" fill="#f2efe9" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
              8×8 因果掩码（随 P / S 联动）
            </text>

            {/* 8×8 cells: top sCols rows = cached history; bottom pCols rows = active queries */}
            {Array.from({ length: GRID_N * GRID_N }).map((_, idx) => {
              const r = Math.floor(idx / GRID_N);
              const c = idx % GRID_N;
              const cx = 428 + c * 15;
              const cy = 42 + r * 15;
              const isActiveRow = r >= sCols;
              let fill = '#181c22';
              let stroke = 'rgba(255,255,255,0.06)';
              let opacity = 1;
              if (!isActiveRow) {
                fill = c <= r ? '#232830' : 'url(#ch2-future-hatch)';
                opacity = c <= r ? 0.55 : 0.4;
              } else if (c < sCols) {
                fill = '#4fd1c5';
                stroke = 'rgba(79,209,197,0.45)';
                opacity = 0.85;
              } else if (c <= r) {
                fill = '#eab354';
                stroke = 'rgba(234,179,84,0.5)';
                opacity = 0.9;
              } else {
                fill = 'url(#ch2-future-hatch)';
                stroke = 'rgba(255,255,255,0.08)';
              }
              return (
                <rect
                  key={`${r}-${c}`}
                  x={cx}
                  y={cy}
                  width="13"
                  height="13"
                  rx="2"
                  fill={fill}
                  fillOpacity={opacity}
                  stroke={stroke}
                  strokeWidth="0.7"
                />
              );
            })}

            {/* Right-side mask legend (x=562..718, width=156) */}
            <rect x="562" y="48" width="10" height="10" rx="2" fill="#4fd1c5" fillOpacity="0.88" />
            <text x="578" y="57" fill="#d9d6d0" fontSize="10.5">P×S 历史矩形</text>
            <text x="578" y="71" fill="#4fd1c5" fontSize="9.8" fontFamily="var(--mono)">
              {`${pairHist.toLocaleString()} 对`}
            </text>

            <rect x="562" y="85" width="10" height="10" rx="2" fill="#eab354" fillOpacity="0.9" />
            <text x="578" y="94" fill="#d9d6d0" fontSize="10.5">P(P+1)/2 下三角</text>
            <text x="578" y="108" fill="#eab354" fontSize="9.8" fontFamily="var(--mono)">
              {`${pairTri.toLocaleString()} 对`}
            </text>

            <rect x="562" y="122" width="10" height="10" rx="2" fill="url(#ch2-future-hatch)" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
            <text x="578" y="131" fill="#a19f9a" fontSize="10.5">未来区（斜纹遮罩）</text>

            <rect x="562" y="144" width="10" height="10" rx="2" fill="#232830" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
            <text x="578" y="153" fill="#8c8a85" fontSize="10.5">已缓存旧行（免重算）</text>

            <text x="428" y="179" fill="#7ab3f8" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
              {`N_pair = ${res.nPair.toLocaleString()}`}
            </text>
            <text x="716" y="179" textAnchor="end" fill="#8c8a85" fontSize="9.8" fontFamily="var(--mono)">
              {`历史 ${sCols} 行 · 新词 ${pCols} 行`}
            </text>

            {/* Concise 1-line single-layer structure annotation */}
            <text x="370" y="207" textAnchor="middle" fill="#8c8a85" fontSize="10.8">
              单层 192.94M（投影 21.7% + FFN 78.3%）× 36 层 + 词表 = 8.19B
            </text>
          </svg>
        </div>

        {/* Stacked parameter share bar */}
        <div className="vram-meter-wrap" style={{ marginTop: 10 }}>
          <div className="vram-track" style={{ height: 20 }}>
            <div className="vram-seg" style={{ width: `${100 - QWEN3_8B_LAYER.ffnSharePct}%`, background: '#7ab3f8' }} />
            <div className="vram-seg" style={{ width: `${QWEN3_8B_LAYER.ffnSharePct}%`, background: '#eab354' }} />
          </div>
          <div className="vram-legend mono" style={{ marginTop: 6 }}>
            <span><i style={{ background: '#7ab3f8' }} />{`注意力投影 (Q/K/V/O)：${(100 - QWEN3_8B_LAYER.ffnSharePct).toFixed(1)}%`}</span>
            <span><i style={{ background: '#eab354' }} />{`SwiGLU FFN (3 矩阵)：${QWEN3_8B_LAYER.ffnSharePct.toFixed(1)}%`}</span>
          </div>
        </div>

        {/* Interactive workload selector */}
        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${preset === 'prefill8k' ? 'active' : ''}`} onClick={() => pickPreset('prefill8k')}>
            8K 读题 Prefill (P=8192, S=0)
          </button>
          <button type="button" className={`seg-btn ${preset === 'prefill512' ? 'active' : ''}`} onClick={() => pickPreset('prefill512')}>
            512 短输入 (P=512, S=0)
          </button>
          <button type="button" className={`seg-btn ${preset === 'decode8k' ? 'active' : ''}`} onClick={() => pickPreset('decode8k')}>
            8K 逐字 Decode (P=1, S=8192)
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`本次输入 P：${P} tok`}</span>
            <input type="range" min="1" max="8192" step="1" value={P} onChange={(e) => { setPreset('custom'); setP(Number(e.target.value)); }} />
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`已有历史 S：${S} tok`}</span>
            <div className="ctrl-pills">
              {[0, 2048, 8192, 32768].map((sv) => (
                <button key={sv} type="button" className={`seg-btn ${S === sv ? 'active' : ''}`} onClick={() => { setPreset('custom'); setS(sv); }}>
                  {sv === 0 ? '0' : `${sv / 1024}K`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="race-bars">
          <div className="race-row">
            <span className="mono race-label">线性层 FLOPs</span>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${linPct}%`, background: '#eab354' }} />
            </div>
            <span className="mono race-val" style={{ color: '#eab354' }}>
              {res.fLinear >= 1e12 ? `${res.fLinearT.toFixed(2)} T` : `${(res.fLinear / 1e9).toFixed(2)} G`}
            </span>
          </div>
          <div className="race-row">
            <span className="mono race-label">注意力交互 FLOPs</span>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${attnPct}%`, background: '#4fd1c5' }} />
            </div>
            <span className="mono race-val" style={{ color: '#4fd1c5' }}>
              {res.fAttn >= 1e12 ? `${res.fAttnT.toFixed(2)} T` : `${(res.fAttn / 1e9).toFixed(2)} G`}
            </span>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">整模型总计算量</div>
            <div className="vlm-kpi-val" style={{ color: '#f2efe9' }}>
              {res.fTotal >= 1e12 ? `${res.fTotalT.toFixed(2)} TFLOPs` : `${res.fTotalG.toFixed(2)} GFLOPs`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">注意力占比</div>
            <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${res.attnSharePct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">因果有效配对数 N_pair</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{res.nPair.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：黄金定律 2×m×k×n 与注意力配对计算量"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="黄金定律：线性层矩阵乘法运算量"
            tone="#eab354"
            shapeTex={String.raw`[m \times k] \times [k \times n]`}
            tex={String.raw`\begin{aligned}
F_{\mathrm{linear}} &= 2 \times m \times k \times n \\
&= 2 \times m \times N_W
\end{aligned}`}
            summary="Transformer 里 95% 以上的参数都住在 Y = XW 线性层里。输出矩阵一共 m×n 个格子，算每个格子都要做长度为 k 的点积（k 次乘 + k 次加 ≈ 2k 次运算），所以总运算量永远等于 2 × Token 总数 × 参数量！"
            liveStrip={<span className="mono">{`当前 Qwen3-8B：P=${P} → 36 层线性层 + LM Head = ${res.fLinear >= 1e12 ? `${res.fLinearT.toFixed(2)} TFLOPs` : `${(res.fLinear / 1e9).toFixed(2)} GFLOPs`}`}</span>}
          >
            <FormulaDetailFold title="逐符号含义：m、k、n 和系数 2 分别代表什么？" tag="符号 + 运算含义" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>m（本次喂进几行 Token）</div>
                  并发请求数 <code>B</code> × 每请求本次新输入 <code>P</code>。Decode 单用户就是 <code>m = 1</code>；8K Prefill 就是 <code>m = 8,192</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>k × n（权重矩阵的元素数 N_W）</div>
                  <code>k</code> 是输入特征宽度（如 4096），<code>n</code> 是输出宽度（如 12288）。两者相乘就是这张矩阵里的参数个数！
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>系数 2（乘 + 加）</div>
                  点积时每对数字要做 <strong>1 次乘法 + 1 次累加</strong>，合计 2 次浮点运算（2 FLOPs）。
                </div>
              </div>
              <div className="formula-subgrid" style={{ marginTop: 10 }}>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#b497f8' }}>① 全貌视角</div>
                  整张模型 = <code>36 × [QKV/O 投影 + 3-FFN]</code> 线性层堆叠（外加 Embedding / LM Head 词表头）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>② 放大镜视角</div>
                  聚焦输出矩阵里的 1 个格子：做 1 次长度 <code>k</code> 的点积，要 <code>k</code> 次乘法 + <code>k</code> 次加法 = <code>2k</code> FLOPs。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>③ 工程打包视角</div>
                  把 <code>m×n</code> 个输出格子打包回一次矩阵乘 <code>Y = XW</code>，总计算量正好是 <code>m × n × 2k = 2mkn</code>。
                </div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="线性层投影完算出 Q、K、V" to="下一步：两两打分并加权求和">
            注意这一关<strong>一个模型参数都没有</strong>，但只要对话一长，新词和旧词的配对数量会暴涨！
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="注意力交互计算量（QKᵀ 与 AV）"
            tone="#4fd1c5"
            shapeTex={String.raw`\text{GQA 仍按 } n_Q \text{ 算！}`}
            tex={String.raw`\begin{aligned} N_{\mathrm{pair}} &= B \times \left(P \cdot S + \frac{P(P+1)}{2}\right) \\ F_{\mathrm{attn}} &= 4 \times n_Q \times d_h \times N_{\mathrm{pair}} \end{aligned}`}
            summary="每 1 对 Token 在每个查询头上，算 Q·Kᵀ 点积要 2·d_h 次运算，算 A·V 加权求和又要 2·d_h 次运算，加起来就是 4·d_h。因为 K/V 头要广播复制给全部 n_Q=32 个查询头，所以 GQA 省了显存但没省这里的计算量！"
            liveStrip={<span className="mono">{`N_pair = ${res.nPair.toLocaleString()} 对 → 36 层共 ${res.fAttn >= 1e12 ? `${res.fAttnT.toFixed(2)} TFLOPs` : `${(res.fAttn / 1e9).toFixed(2)} GFLOPs`}`}</span>}
          >
            <FormulaDetailFold title="为什么配对数是 P×S + P(P+1)/2？" tag="几何直觉" tone="#4fd1c5">
              <ul className="symbol-list">
                <li><strong>长方形区域 <code>P × S</code></strong>：新来的 <code>P</code> 个词中，<strong>每一个</strong>都可以回看前面全部 <code>S</code> 个旧历史词。</li>
                <li><strong>下三角形区域 <code>P(P+1) ÷ 2</code></strong>：新来的词互相看时受因果掩码限制——第 1 词只能看自己（1 对），第 2 词看前 2 词（2 对）……等差数列求和正好是 <code>P(P+1) ÷ 2</code>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
