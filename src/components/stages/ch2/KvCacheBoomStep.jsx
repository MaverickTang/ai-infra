import { useState } from 'react';
import { calcKvCumulative } from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

export default function KvCacheBoomStep() {
  const [H, setH] = useState(8192);
  const [G, setG] = useState(1025); // nd = 1024 decode steps
  const [batch, setBatch] = useState(1);

  const res = calcKvCumulative({ H, G, batch, cKvKiB: 144, weightReadGB: 15.14 });
  const isKvHeavierThanWeight = res.stepKvReadGB > 15.14;

  // Build 8-step visual staircase bars for cumulative KV read growth
  const stepsPreview = Array.from({ length: 8 }, (_, idx) => {
    const frac = (idx + 1) / 8;
    const stepTok = Math.round(H + res.nd * frac);
    const pct = ((stepTok) / (H + res.nd)) * 100;
    return { idx: idx + 1, stepTok, pct };
  });

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#4fd1c5' }}>
        <p>
          为了不在每吐 1 个新字时把前文重算一遍，系统只留下历史词的 <strong>K 和 V</strong>（旧词的 <code>Q</code> 用完即弃，不必再留），换来极快的前向；但每吐 1 词都得把整本笔记重读 1 遍，长文本加高并发下<strong>读 KV 甚至会超过读 15.14 GB 权重</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>KV Cache（键值缓存）</code>= 用显存空间换免重算时间</span>
          <span><code>KiB / GiB</code>= 1024 进制容量单位（1 GiB ≈ 1.074 GB）</span>
        </div>
      </div>

      {/* Main Interactive Panel */}
      <div className="panel-box">
        <div className="mono panel-kicker">震撼算账 · Qwen3-8B（每 Token 144 KiB，主干权重 15.14 GB）</div>

        <div className="stage-grid-3">
          <div className="vlm-slider-row">
            <span className="mono">{`提示词 H：${H}`}</span>
            <input type="range" min="512" max="16384" step="512" value={H} onChange={(e) => setH(Number(e.target.value))} />
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`生成词数 G：${G}`}</span>
            <div className="ctrl-pills">
              {[65, 513, 1025, 2049].map((g) => (
                <button key={g} type="button" className={`seg-btn ${G === g ? 'active' : ''}`} onClick={() => setG(g)}>
                  {`${g}`}
                </button>
              ))}
            </div>
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`并发用户 B：${batch}`}</span>
            <input type="range" min="1" max="64" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 10 }}>
          <button type="button" className="seg-btn" onClick={() => { setH(8192); setG(1025); setBatch(1); }}>
            原书算例：8K 写 1024 词（B=1）
          </button>
          <button type="button" className="seg-btn" onClick={() => { setH(8192); setG(1025); setBatch(13); }}>
            B=13（8K 下 KV 追平权重！）
          </button>
          <button type="button" className="seg-btn" onClick={() => { setH(2048); setG(513); setBatch(51); }}>
            B=51（2K 下 KV 追平权重！）
          </button>
        </div>

        {/* Visual Staircase: Every step re-reads ALL previous KV */}
        <div className="kv-stair-box">
          <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--ink-subtle)', marginBottom: 8 }}>
            {`每多吐 1 批词，都要从显存重读下面每一行越变越长的历史 KV（共 ${res.nd} 步）：`}
          </div>
          <div className="kv-stair-rows">
            {stepsPreview.map((row) => (
              <div key={row.idx} className="kv-stair-row">
                <span className="mono kv-stair-lbl">{`第 ${Math.round((res.nd * row.idx) / 8)} 步`}</span>
                <div className="kv-stair-track">
                  <div className="kv-stair-fill" style={{ width: `${row.pct}%` }} />
                </div>
                <span className="mono kv-stair-val">{`${row.stepTok.toLocaleString()} tok`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">结束时显存里存的总 KV</div>
            <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${res.finalKvGiB.toFixed(2)} GiB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${res.nd} 步累计从显存读出的 KV`}</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>
              {`${res.cumReadGiB.toFixed(0)} GiB`}
              <span className="mono" style={{ fontSize: '0.72rem', marginLeft: 6, color: '#eab354' }}>
                {`(${res.amplifyRatio.toFixed(0)}×!)`}
              </span>
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单步 KV 读取 vs 权重 15.14 GB</div>
            <div className="vlm-kpi-val" style={{ color: isKvHeavierThanWeight ? '#d4735e' : '#52d1a0' }}>
              {`${res.stepKvReadGB.toFixed(2)} GB`}
            </div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: isKvHeavierThanWeight ? '#d4735e' : 'var(--accent)' }}>
            {isKvHeavierThanWeight ? '⚠ 警报：读 KV 已经超过读模型权重！' : '带宽平衡提示：'}
          </strong>
          <span>
            {`在上下文 H=${H} 下，只要并发 B 超过 `}
            <strong>{`${Math.ceil(res.turningBatchKvGtW)} 人`}</strong>
            {`（精确拐点 ${res.turningBatchKvGtW.toFixed(1)}），每吐 1 个词读全员 KV 缓存的字节数就会超过读整份 15.14 GB 模型权重！呼应“五问法则”第 3 问（搬几次）：存下只有 ${res.finalKvGiB.toFixed(2)} GiB（${res.finalKvGB.toFixed(2)} GB），累计却反复搬了 `}
            <strong>{`${res.cumReadGiB.toFixed(0)} GiB`}</strong>。
            {`（口径核对：右卡单步读取 ${res.stepKvReadGB.toFixed(2)} GB 按初始提示长度 H=${H} 与十进制 GB 计；左卡最终容量 ${res.finalKvGiB.toFixed(2)} GiB = ${res.finalKvGB.toFixed(2)} GB 另含新生成的 n_d=${res.nd} 个词，两者差额来自 +n_d 与 1024/1000 进制换算。）`}
          </span>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：c_KV 容量 → KV 反超权重拐点 → 等差数列累计读量"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="每 1 个 Token 要占多少 KV 显存？"
            tone="#4fd1c5"
            shapeTex={String.raw`c_{\mathrm{KV}} \text{ (Bytes/tok)}`}
            tex={String.raw`\begin{aligned}
c_{\mathrm{KV}} &= 2 \times L \times n_{\mathrm{KV}} \\
&\quad \times d_h \times b_{\mathrm{KV}}
\end{aligned}`}
            summary="5 个数全部用乘法串起来——“存几份（K 和 V 共 2 份）× 叠几层 × 每层几组 KV 头 × 每头几个数字 × 每数字几字节”！"
            liveStrip={<span className="mono">{`Qwen3-8B: 2 × 36 × 8 × 128 × 2 B = 147,456 B = 144 KiB/tok`}</span>}
          >
            <FormulaDetailFold title="每个符号含义（一眼记住 5 个乘数）" tag="符号含义" tone="#4fd1c5" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>2（Key + Value 两份）</div>每个词要同时存“标签 K”和“内容 V”，所以固定乘 2。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>L（模型层数）</div>Qwen3-8B 有 36 层，每层都要各自记一份。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>n_KV × d_h（KV 总宽度）</div>8 个 KV 头 × 每头 128 维 = 1,024 个数字。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>b_KV（每数字字节数）</div>BF16 下每个数字占 2 字节（量化到 FP8 可砍半）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="知道每人每词占 c_KV" to="什么时候读全员 KV 比读权重还重？">
            权重大家共享只读 1 遍（R_W），但 KV 每多 1 个用户就多读一份（H × c_KV）。让两者划等号！
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={3}
            title="KV 带宽反超权重的临界并发 B_KV*"
            tone="#eab354"
            shapeTex={String.raw`B \cdot c_{\mathrm{KV}} \cdot H = R_W`}
            tex={String.raw`\begin{aligned}
B_{\mathrm{KV}}^* &= \frac{R_W}{c_{\mathrm{KV}} \times H}
\end{aligned}`}
            summary="分子是“全批共享读 1 遍权重有多重”，分母是“1 个用户的完整历史 KV 有多重”。一除就知道：同时来几个人，读聊天记录就超过读模型本身！"
            liveStrip={<span className="mono">{`当前 H=${H}: 15.14 GB ÷ (${H} × 144 KiB) ≈ ${res.turningBatchKvGtW.toFixed(1)} 人`}</span>}
          >
            <FormulaDetailFold title="符号含义与 8K / 2K 手算核对" tag="符号 + 算例" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>R_W（单步权重读取）</div>Qwen3-8B 在 BF16 下每步共享读取主干权重 <code>15.14 GB</code>（固定不变）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>c_KV × H（单人历史 KV）</div><code>H=8,192</code> 时为 <code>8,192 × 147,456 B = 1.21 GB</code>（<code>1.125 GiB</code>），因此 <code>15.14 ÷ 1.21 ≈ 12.5</code> → 第 13 人反超！</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="单步读多少" to="生成整段回答累计读多少？">
            写完 G 个词要跑 n_d = G − 1 步 Decode，每步的历史长度都在 +1：H, H+1, H+2……把它们全加起来就是等差数列求和！
          </FormulaBridge>

          <FormulaStepCard
            step={3}
            total={3}
            title="生成完整回答的累计 KV 读取量 R_old"
            tone="#d4735e"
            shapeTex={String.raw`\text{等差数列求和}`}
            tex={String.raw`\begin{aligned}
R_{\mathrm{old}} &= c_{\mathrm{KV}} \times \Bigl(n_d \cdot H \\
&\quad + \frac{n_d (n_d - 1)}{2}\Bigr)
\end{aligned}`}
            summary="括号里第一项是“每一步都要把最初那段 H 词提示词重读一遍”，第二项是“自己刚吐出来的新词也会越积越多被反复重读”。"
            liveStrip={<span className="mono">{`当前：存下 ${res.finalKvGiB.toFixed(2)} GiB，累计搬运 ${res.cumReadGiB.toFixed(1)} GiB（放大 ${res.amplifyRatio.toFixed(0)}×）`}</span>}
          >
            <FormulaDetailFold title="为什么原书是 1.21 GB vs 1.27 GiB（1.36 GB）？" tag="口径 + 放大倍" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>两项各读了多少？</div><code>H=8192, n_d=1024</code> 时：提示词被重读 1024 遍（<code>1,152 GiB</code>），新生成词彼此重读 <code>1024×1023÷2</code>（<code>~71.9 GiB</code>），合计 <code>1,223.9 GiB</code>。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>单位与长度差额</div>初始 <code>8,192</code> 词占 <code>1.125 GiB = 1.21 GB</code>（单步读量）；写完 <code>1,024</code> 新词后共 <code>9,216</code> 词占 <code>1.27 GiB = 1.36 GB</code>（放大 <code>967×</code>）。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
