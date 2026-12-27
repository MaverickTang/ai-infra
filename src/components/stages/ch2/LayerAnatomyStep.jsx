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

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 为什么要拆开模型？</strong>
          第 1 章用 <code>2BN</code> 估算总账时，漏掉了随对话长度狂涨的<strong>注意力打分</strong>，也看不清几十亿参数到底躲在哪一层。拆开看才能抓准大头！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 1 层里只干两件大事</strong>
          <strong>注意力（Attention）</strong>负责翻看前面的词、搞清楚“它”指代谁；<strong>前馈网络（FFN）</strong>让每个词消化刚才收集到的信息，做深度思考。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 为什么不用老一代 RNN？</strong>
          RNN 算第 100 个词必须死等第 99 个词算完（串行）；因果 Transformer 用下三角掩码遮住未来，<strong>读题时 8,192 个词能一口气同时并行算！</strong>
        </div>
      </div>

      {/* Main Interactive Panel: Qwen3-8B single layer */}
      <div className="panel-box">
        <div className="mono panel-kicker">真实解剖 · Qwen3-8B 单层参数占比（L=36, d=4096, f=12288, n_Q=32, n_KV=8, d_h=128）</div>
        <div className="svg-wrap wide-scroll">
          <svg viewBox="0 0 820 176" width="100%" role="img" aria-label="Qwen3-8B 单层四个计算关口示意图">
            {/* Box 1: QKV + O Projections */}
            <rect x="14" y="24" width="210" height="114" fill="#131c2b" stroke="rgba(122,179,248,0.55)" strokeWidth="1.4" />
            <text x="119" y="48" textAnchor="middle" fill="#7ab3f8" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">关口 1 · 投影矩阵</text>
            <text x="119" y="70" textAnchor="middle" fill="#f2efe9" fontSize="12.5" fontWeight="500">Q / O: 4096×4096 (各 16.8M)</text>
            <text x="119" y="90" textAnchor="middle" fill="#a19f9a" fontSize="11.5">K / V: 4096×1024 (GQA 共享)</text>
            <text x="119" y="118" textAnchor="middle" fill="#7ab3f8" fontSize="11" fontFamily="var(--mono)">41.94M 参数（占 21.7%）</text>

            <line x1="224" y1="81" x2="256" y2="81" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
            <polygon points="252,76 260,81 252,86" fill="rgba(255,255,255,0.6)" />

            {/* Box 2: Attention Interaction */}
            <rect x="262" y="24" width="224" height="114" fill="#102424" stroke="rgba(79,209,197,0.55)" strokeWidth="1.4" />
            <text x="374" y="48" textAnchor="middle" fill="#4fd1c5" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">关口 2 · 注意力打分交互</text>
            <text x="374" y="70" textAnchor="middle" fill="#f2efe9" fontSize="12.5" fontWeight="500">QKᵀ 打分 + AV 加权汇总</text>
            <text x="374" y="90" textAnchor="middle" fill="#a19f9a" fontSize="11.5">GQA 广播到全部 32 个 Q 头</text>
            <text x="374" y="118" textAnchor="middle" fill="#4fd1c5" fontSize="11" fontFamily="var(--mono)">0 个参数！（但有计算量）</text>

            <line x1="486" y1="81" x2="518" y2="81" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
            <polygon points="514,76 522,81 514,86" fill="rgba(255,255,255,0.6)" />

            {/* Box 3: SwiGLU FFN */}
            <rect x="524" y="24" width="282" height="114" fill="#211b10" stroke="rgba(234,179,84,0.65)" strokeWidth="1.8" />
            <text x="665" y="48" textAnchor="middle" fill="#eab354" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">关口 3 · SwiGLU FFN（大胃王！）</text>
            <text x="665" y="70" textAnchor="middle" fill="#f2efe9" fontSize="12.5" fontWeight="500">Gate / Up / Down（3 个矩阵）</text>
            <text x="665" y="90" textAnchor="middle" fill="#a19f9a" fontSize="11.5">4096 ↔ 12288（先放大 3 倍再压回）</text>
            <text x="665" y="118" textAnchor="middle" fill="#eab354" fontSize="11.5" fontFamily="var(--mono)" fontWeight="700">151.00M 参数（独占 78.3%！）</text>

            <text x="410" y="160" textAnchor="middle" fill="#8c8a85" fontSize="11">
              单层线性层共 192.94M 参数 × 36 层 + Embedding 与 LM Head（各 622.33M）= Qwen3-8B 共 8.19B 参数（BF16 占 16.38 GB）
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
          <div className="vlm-slider-row">
            <span className="mono">{`已有历史 S：${S} tok`}</span>
            <input type="range" min="0" max="32768" step="512" value={S} onChange={(e) => { setPreset('custom'); setS(Number(e.target.value)); }} />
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
            tex={String.raw`F_{\mathrm{linear}} = 2 \times m \times k \times n = 2 \times m \times N_W`}
            summary="Transformer 里 95% 以上的参数都住在 Y = XW 线性层里。输出矩阵一共 m×n 个格子，算每个格子都要做长度为 k 的点积（k 次乘 + k 次加 ≈ 2k 次运算），所以总运算量永远等于 2 × Token 总数 × 参数量！"
            liveStrip={<span className="mono">{`当前 Qwen3-8B：P=${P} → 36 层线性层 + LM Head = ${res.fLinear >= 1e12 ? `${res.fLinearT.toFixed(2)} TFLOPs` : `${(res.fLinear / 1e9).toFixed(2)} GFLOPs`}`}</span>}
          >
            <FormulaDetailFold title="逐符号含义：m、k、n 和系数 2 分别代表什么？" tag="符号 + 运算含义" tone="#eab354" defaultOpen>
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
