import { useState } from 'react';
import {
  GPUS,
  GPU_ORDER,
  MODELS,
  MODEL_ORDER,
  PRECISIONS,
  PRECISION_ORDER,
  calcCapacity,
} from '../../../data/ch1Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch1FormulaLadder from './Ch1FormulaLadder.jsx';

export default function CapacityBudgetStep() {
  const [modelId, setModelId] = useState('llama70b');
  const [gpuId, setGpuId] = useState('h100');
  const [precisionId, setPrecisionId] = useState('bf16');
  const [gpuCount, setGpuCount] = useState(1);
  const [ctx, setCtx] = useState(8192);
  const [batch, setBatch] = useState(1);

  const model = MODELS[modelId];
  const gpu = GPUS[gpuId];
  const prec = PRECISIONS[precisionId];

  const cap = calcCapacity({ modelId, precisionId, gpuId, gpuCount, ctx, batch });

  // Scale bar relative to max(totalGB, capTotalGB) * 1.08 so OOM bar visibly crosses red cap line
  const maxAxis = Math.max(cap.totalGB, cap.capTotalGB) * 1.1;
  const wPct = (cap.wGB / maxAxis) * 100;
  const kvPct = (cap.kvGB / maxAxis) * 100;
  const wsPct = (cap.wsGB / maxAxis) * 100;
  const capLinePct = (cap.capTotalGB / maxAxis) * 100;

  return (
    <div className="stage-stack">
      <Ch1FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          从这一节起切到原书主力算例 <strong>DeepSeek-R1-Distill-Llama-70B @ H100 80 GB</strong>。动手算速度之前先查生死线：模型权重、全员历史 KV 与临时工作区三笔账加起来，到底塞不塞得进这张卡？
        </p>
        <div className="step-lead-meta">
          <span><code>OOM</code>（Out Of Memory，显存溢出） / <code>M_cap</code>（单卡可用显存上限）</span>
          <span>口径对照：本节 <code>73.73 GB</code> 是含分组缩放因子与 BF16 保留层的精确体积；第 4～5 节心算取 <code>70 GB</code> 近似（<code>70B × 1 B</code>），结论一致。</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为何连 1 个字都还没吐就可能爆显存？</strong>
          <p>推理启动时，整份冻结权重 <code>W</code> 必须常驻显存（70B BF16 就要 <code>141.1 GB</code>，直接爆掉 80 GB 的 H100）。此外还得给每位并发用户预留历史 KV 缓存（随 <code>B × 上下文长度</code> 增长）以及临时算子工作区（约 2 GB）——三笔账加起来一旦越过 <code>M_cap</code> 就报 OOM。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>单卡装不下有三条路：<strong>低精度量化</strong>（BF16→8-bit 砍半到 <code>73.73 GB</code>，略损精度）、<strong>张量并行拆多卡</strong>（用互联带宽换容量）、或<strong>控制并发/上下文上限</strong>。先算清容量生死线，再谈后面的速度优化。</p>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="panel-box">
        <div className="ctrl-grid">
          <div className="ctrl-row">
            <span className="mono ctrl-label">模型</span>
            <div className="ctrl-pills">
              {MODEL_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${modelId === id ? 'active' : ''}`}
                  onClick={() => {
                    setModelId(id);
                    setCtx(MODELS[id].defaultCtx);
                  }}
                >
                  {MODELS[id].short}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-row">
            <span className="mono ctrl-label">权重精度</span>
            <div className="ctrl-pills">
              {PRECISION_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${precisionId === id ? 'active' : ''}`}
                  onClick={() => setPrecisionId(id)}
                >
                  {PRECISIONS[id].short}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-row">
            <span className="mono ctrl-label">显卡与卡数</span>
            <div className="ctrl-pills">
              {GPU_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${gpuId === id ? 'active' : ''}`}
                  onClick={() => setGpuId(id)}
                >
                  {`${GPUS[id].short} (${GPUS[id].capGB}G)`}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-row">
            <span className="mono ctrl-label">{`卡数：${gpuCount} 张（总 ${cap.capTotalGB} GB）`}</span>
            <div className="ctrl-pills">
              {[1, 2, 4, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`seg-btn ${gpuCount === n ? 'active' : ''}`}
                  onClick={() => setGpuCount(n)}
                >
                  {`${n} 卡`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="stage-grid-2" style={{ marginTop: 10 }}>
          <div className="vlm-slider-row">
            <span className="mono">{`上下文 S：${ctx} tok`}</span>
            <input
              type="range"
              min="1024"
              max="32768"
              step="1024"
              value={ctx}
              onChange={(e) => setCtx(Number(e.target.value))}
            />
          </div>
          <div className="ctrl-row" style={{ justifyContent: 'space-between' }}>
            <span className="mono ctrl-label">{`并发用户 B：${batch}`}</span>
            <div className="ctrl-pills">
              {[1, 4, 8, 16, 32].map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`seg-btn ${batch === b ? 'active' : ''}`}
                  onClick={() => setBatch(b)}
                >
                  {`${b}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stacked VRAM Bar vs Red Capacity Line */}
        <div className="vram-meter-wrap">
          <div className="vram-meter-head">
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              显存总占用拆解（十进制 GB，对齐显卡标称容量）
            </span>
            <span
              className="mono"
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                color: cap.fits ? '#63d48c' : '#d4735e',
              }}
            >
              {cap.fits
                ? `✓ 装得下！剩余余量 ${cap.headroomGB.toFixed(2)} GB`
                : `✗ 爆显存（OOM）！超出 ${Math.abs(cap.headroomGB).toFixed(2)} GB`}
            </span>
          </div>

          <div className="vram-track">
            <div className="vram-seg" style={{ width: `${wPct}%`, background: '#eab354' }} title={`权重 ${cap.wGB.toFixed(2)} GB`} />
            <div className="vram-seg" style={{ width: `${kvPct}%`, background: '#4fd1c5' }} title={`KV 缓存 ${cap.kvGB.toFixed(2)} GB`} />
            <div className="vram-seg" style={{ width: `${wsPct}%`, background: '#b497f8' }} title={`工作区 ${cap.wsGB.toFixed(2)} GB`} />
            <div className="vram-cap-line" style={{ left: `${capLinePct}%` }}>
              <span className="mono vram-cap-label">{`红线 ${cap.capTotalGB} GB`}</span>
            </div>
          </div>

          <div className="vram-legend mono">
            <span><i style={{ background: '#eab354' }} />{`权重 M_W: ${cap.wGB.toFixed(2)} GB`}</span>
            <span><i style={{ background: '#4fd1c5' }} />{`KV 缓存 M_state: ${cap.kvGB.toFixed(2)} GB (${cap.kvGiB.toFixed(2)} GiB)`}</span>
            <span><i style={{ background: '#b497f8' }} />{`工作区 M_work: ${cap.wsGB.toFixed(2)} GB (${cap.wsGiB} GiB)`}</span>
          </div>
        </div>

        {/* Preset Quick Comparisons */}
        <div className="preset-row">
          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)' }}>一键看原书经典案例：</span>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => {
              setModelId('llama70b');
              setGpuId('h100');
              setPrecisionId('bf16');
              setGpuCount(1);
              setCtx(8192);
              setBatch(1);
            }}
          >
            70B BF16 单卡 H100（爆）
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => {
              setModelId('llama70b');
              setGpuId('h100');
              setPrecisionId('int8');
              setGpuCount(1);
              setCtx(8192);
              setBatch(1);
            }}
          >
            70B 8-bit 单卡 H100（卡边过）
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => {
              setModelId('llama70b');
              setGpuId('rtx4090');
              setPrecisionId('int8');
              setGpuCount(4);
              setCtx(8192);
              setBatch(1);
            }}
          >
            70B 8-bit 4×4090
          </button>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：每个符号代表什么？× / + / ≤ 又在算什么？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="模型权重本身占多少显存？"
            tone="#eab354"
            shapeTex={String.raw`M_W \;\text{(GB)}`}
            tex={String.raw`M_W = N \times b_W`}
            summary="把模型“有多少个数字旋钮（N）”乘上“每个数字占几字节（b_W）”，就是整本只读权重课本的原始大小。用乘法（×）是因为每一个参数占的空间完全一样，直接把份数相加等同于相乘。"
            liveStrip={
              <span className="mono">
                {`当前 ${model.short}：N = ${(model.exactParams / 1e9).toFixed(2)}B × b_W(${prec.short}) → M_W = ${cap.wGB.toFixed(2)} GB`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号是什么 + 为什么 70B 做 8-bit 不是 70.55 GB 而是 73.73 GB？" tag="符号 + 避坑" tone="#d4735e">
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>N（参数总个数）</div>
                  模型里所有可训练浮点旋钮的总数量。DeepSeek-R1-Distill-Llama-70B 精确为 <code>70,553,706,496</code> 个。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>b_W（每参数字节数）</div>
                  存 1 个数字占多大：BF16 是 <code>2 B</code>，8-bit 是 <code>1 B</code>，4-bit 是 <code>0.5 B</code>。两者用 <code>×</code> 相乘就得到总字节数，最后除以 <code>10⁹</code> 换成十进制 GB。
                </div>
              </div>
              <p>
                <strong>反直觉避坑：</strong>量化不是直接把数字砍半就完了——每 128 个 8-bit 整数必须额外配 <strong>1 个 BF16（2 字节）的缩放因子（Scale）</strong> 才能还原大致大小，这会多出 <code>2 ÷ 128 = 1.5625%</code> 的空间；再加上词表、归一化等敏感层保留 BF16，所以总重量会从理想 <code>70.55 GB</code> 涨到 <strong><code>73.73 GB</code></strong>。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="上一步拿到：固定权重体积 M_W" to="下一步加上：全员聊天草稿本 + 临时草稿纸">
            只把书架上的课本（权重）搬进显存还不能开始聊天。模型还得同时腾出地方记住<strong>每个用户聊过的话（KV 缓存）</strong>，再留一点干活用的<strong>临时草稿纸（工作区）</strong>，三样加起来不能超过仓库上限。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="完整显存容量检查不等式"
            tone="#4fd1c5"
            shapeTex={String.raw`\text{Bytes} \div 10^9 \to \text{GB}`}
            tex={String.raw`\begin{aligned} M_{\mathrm{total}} &= M_W + \bigl(B \times S \times m_{\mathrm{KV}}\bigr) + M_{\mathrm{work}} \\ &\le n_{\mathrm{GPU}} \times M_{\mathrm{cap}} \end{aligned}`}
            summary="这条不等式回答 AI Infra 最先要查的生死题——“这台机器能不能把模型装下并跑起来？”。左边是同一瞬间必须同时挤在显存里的三笔硬开销，右边是所有显卡凑起来的仓库总容量；左边小于等于右边才能稳稳运行，哪怕超 0.1 GB 也会直接崩溃（OOM）。"
            liveStrip={
              <span className="mono">
                {`${cap.wGB.toFixed(2)} + (${batch} × ${ctx} × ${model.kvKiBPerTok} KiB = ${cap.kvGB.toFixed(2)} GB) + ${cap.wsGB.toFixed(2)} = ${cap.totalGB.toFixed(2)} GB ${cap.fits ? '≤' : '>'} ${gpuCount} × ${gpu.capGB} = ${cap.capTotalGB} GB`}
              </span>
            }
          >
            <FormulaDetailFold title="逐字拆解：每个字母代表什么？为什么有的用 ×、有的用 +、最后用 ≤？" tag="逐符号 + 运算含义" tone="#7ab3f8" defaultOpen>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>M_W · 权重（固定课本）</div>
                  模型本身的参数体积，只要启动好就<strong>只读不改</strong>。不管同时有 1 个用户还是 32 个用户聊天，大家都共享这一份课本，所以 <code>M_W</code> <strong>不用乘 B</strong>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>B · 并发用户数（多少人同时问）</div>
                  此刻一起挤在显卡里等回复的用户人数。每个人的对话内容互不相同，所以草稿本（KV 缓存）不能共享，必须每人一份。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>S · 上下文长度（每人聊了几词）</div>
                  每条对话里已经累积的 Token 总数（提问 + 已生成的回答）。话越说越长，草稿本就越写越厚。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>m_KV · 单字草稿费（每词几 KiB）</div>
                  模型每记住 1 个 Token 需要在所有层存下的一小撮 Key 和 Value 数字（Llama-70B 为 <code>320 KiB</code>，Qwen3-8B 为 <code>144 KiB</code>）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#b497f8' }}>M_work · 工作区（临时草稿纸）</div>
                  做矩阵乘法、归一化、跨卡通信时临时借用的缓冲区，算完即释放。工程估算里单卡一般预留 <code>1～2 GiB</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#63d48c' }}>n_GPU × M_cap · 总容量红线</div>
                  几张显卡（<code>n_GPU</code>）× 每张显卡标称容量（<code>M_cap</code>，如 H100 为 <code>80 GB</code>）。假设模型均匀切到这几张卡上，总容量就按乘法叠加。
                </div>
              </div>
              <p><strong>把公式里的每一个运算符号翻译成人话：</strong></p>
              <ul className="symbol-list">
                <li><strong>第一层乘法 <code>S × m_KV</code>：</strong>每聊 1 个词要写 <code>m_KV</code> 字节笔记，聊了 <code>S</code> 个词，所以<strong>单个用户</strong>的草稿本厚达 <code>S × m_KV</code> 字节。</li>
                <li><strong>第二层乘法 <code>B × (S × m_KV)</code>：</strong>有 <code>B</code> 个用户同时聊天，每人要独占一本互不干扰的笔记，所以再乘 <code>B</code>，得到<strong>全员 KV 总显存</strong>。</li>
                <li><strong>两次加法 <code>M_W + KV + M_work</code>：</strong>在干活的那一瞬间，权重、全员 KV 和工作区<strong>必须同时躺在显存里</strong>，谁都不能先腾地方，因此空间直接相加。</li>
                <li><strong>右边乘法 <code>n_GPU × M_cap</code> 与不等号 <code>≤</code>：</strong>左边总需求必须<strong>小于等于</strong>右边总仓库容量；一旦左边大于右边，程序根本跑不起来，直接报 OOM（Out Of Memory，爆显存）。</li>
              </ul>
            </FormulaDetailFold>

            <FormulaDetailFold title="当前滑块实时代入：一步步把 KiB / GiB 统一换成 GB 验算" tag="手算验算" tone="#52d1a0">
              <ul className="symbol-list">
                <li><strong>① 先算全员 KV（二进制 → 字节 → 十进制 GB）：</strong>
                  <code>{`${batch} 人 × ${ctx} 词 × ${model.kvKiBPerTok} KiB × 1024 B/KiB = ${(batch * ctx * model.kvKiBPerTok * 1024).toLocaleString()} B`}</code>
                  {' '}→ 除以 <code>10⁹</code> 得 <strong><code>{`${cap.kvGB.toFixed(2)} GB`}</code></strong>（按 <code>1024³</code> 算则是 <code>{`${cap.kvGiB.toFixed(2)} GiB`}</code>）。
                </li>
                <li><strong>② 再换算工作区：</strong>
                  <code>{`${cap.wsGiB} GiB × 1024³ ÷ 10⁹ = ${cap.wsGB.toFixed(2)} GB`}</code>。
                </li>
                <li><strong>③ 三笔相加对比红线：</strong>
                  <code>{`${cap.wGB.toFixed(2)} + ${cap.kvGB.toFixed(2)} + ${cap.wsGB.toFixed(2)} = ${cap.totalGB.toFixed(2)} GB`}</code>
                  {' '}vs <code>{`${gpuCount} × ${gpu.capGB} = ${cap.capTotalGB} GB`}</code> →{' '}
                  <strong style={{ color: cap.fits ? '#63d48c' : '#d4735e' }}>
                    {cap.fits ? `装得下，还剩 ${cap.headroomGB.toFixed(2)} GB` : `超出 ${Math.abs(cap.headroomGB).toFixed(2)} GB（爆显存）`}
                  </strong>。
                </li>
                <li><strong>④ 原书经典对照（70B 8-bit, S=8192, B=1, 单卡 H100）：</strong>
                  <code>73.73 + 2.68 + 2.15 = 78.56 GB ≤ 80 GB</code>（只剩 <code>1.44 GB</code>！）。
                </li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
