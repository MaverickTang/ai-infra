import { useState } from 'react';
import {
  SCHEDULING_POLICIES,
  calcBatchAmortization,
  calcChunkPairs,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function BatchChunkStep() {
  const [batch, setBatch] = useState(16);
  const [ctx, setCtx] = useState(2048);
  const [historyH, setHistoryH] = useState(7680);
  const [selectedPolicy, setSelectedPolicy] = useState('continuous');

  const am = calcBatchAmortization({ batch, ctx });
  const cp = calcChunkPairs({ c: 512, h: historyH });
  const cp0 = calcChunkPairs({ c: 512, h: 0 });
  const activePolicy = SCHEDULING_POLICIES.find((p) => p.id === selectedPolicy) || SCHEDULING_POLICIES[1];

  // Gantt chart geometry (0..900 ms)
  const gPadL = 104;
  const gPadR = 24;
  const gPlotW = 740 - gPadL - gPadR;
  const gMaxT = 900;
  const gx = (ms) => gPadL + (ms / gMaxT) * gPlotW;
  const gTicks = [0, 200, 400, 600, 800, 900];
  const lanes = [
    { id: 'r0', label: 'r0 (早到短问)', y: 40 },
    { id: 'r1', label: 'r1 (早到短问)', y: 72 },
    { id: 'r2', label: 'r2 (8K 长文)', y: 104 },
    { id: 'r3', label: 'r3 (后续短问)', y: 136 },
  ];
  const barH = 22;

  const renderGanttContent = () => {
    if (selectedPolicy === 'static') {
      return (
        <g>
          {/* Batch boundary */}
          <line x1={gx(430)} y1={32} x2={gx(430)} y2={166} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 3" />
          <text x={gx(430)} y={30} textAnchor="middle" fill="#a19f9a" fontSize="8.5" fontFamily="var(--mono)">
            第一批结束 → 启动第二批
          </text>

          {/* r0 */}
          <rect x={gx(0)} y={40} width={gx(430) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(0) + gx(430)) / 2} y={54.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode (平滑吐字 · ITL 26 ms)
          </text>

          {/* r1 */}
          <rect x={gx(0)} y={72} width={gx(260) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(0) + gx(260)) / 2} y={86.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode 完 (260 ms)
          </text>
          <rect x={gx(260)} y={72} width={gx(430) - gx(260)} height={barH} rx="3" fill="url(#ch8-gantt-bubble)" stroke="rgba(140,138,133,0.6)" strokeDasharray="3 2" />
          <text x={(gx(260) + gx(430)) / 2} y={86.5} textAnchor="middle" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">
            空槽气泡
          </text>

          {/* r2 */}
          <line x1={gx(0)} y1={115} x2={gx(430)} y2={115} stroke="rgba(140,138,133,0.45)" strokeDasharray="3 3" strokeWidth="1.5" />
          <text x={(gx(0) + gx(430)) / 2} y={111} textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">
            排队等第一批结束
          </text>
          <rect x={gx(430)} y={104} width={gx(790) - gx(430)} height={barH} rx="3" fill="rgba(212,115,94,0.84)" stroke="#d4735e" strokeWidth="1" />
          <text x={(gx(430) + gx(790)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            8K Prefill (360 ms)
          </text>
          <rect x={gx(790)} y={104} width={gx(870) - gx(790)} height={barH} rx="3" fill="rgba(82,209,160,0.8)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(790) + gx(870)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9" fontWeight="600">
            输出
          </text>

          {/* r3 */}
          <line x1={gx(0)} y1={147} x2={gx(430)} y2={147} stroke="rgba(140,138,133,0.45)" strokeDasharray="3 3" strokeWidth="1.5" />
          <rect x={gx(430)} y={136} width={gx(620) - gx(430)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(430) + gx(620)) / 2} y={150.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode 完
          </text>
          <rect x={gx(620)} y={136} width={gx(870) - gx(620)} height={barH} rx="3" fill="url(#ch8-gantt-bubble)" stroke="rgba(140,138,133,0.6)" strokeDasharray="3 2" />
          <text x={(gx(620) + gx(870)) / 2} y={150.5} textAnchor="middle" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">
            空槽气泡 (等 r2 收尾)
          </text>

          <text x={gPadL + gPlotW / 2} y={199} textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
            平滑吐字 ITL 26 ms · 空槽浪费总长 870 ms
          </text>
        </g>
      );
    }

    if (selectedPolicy === 'continuous') {
      return (
        <g>
          {/* Insert boundary highlights */}
          <rect x={gx(180)} y={36} width={gx(556) - gx(180)} height={128} fill="rgba(212,115,94,0.06)" />
          <line x1={gx(180)} y1={34} x2={gx(180)} y2={166} stroke="rgba(212,115,94,0.45)" strokeDasharray="3 3" />
          <line x1={gx(556)} y1={34} x2={gx(556)} y2={166} stroke="rgba(212,115,94,0.45)" strokeDasharray="3 3" />

          {/* r0 */}
          <rect x={gx(0)} y={40} width={gx(180) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(0) + gx(180)) / 2} y={54.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode
          </text>
          <rect x={gx(180)} y={40} width={gx(556) - gx(180)} height={barH} rx="3" fill="url(#ch8-gantt-stall)" stroke="#d4735e" strokeWidth="1.2" strokeDasharray="4 2" />
          <line
            x1={gx(186)}
            y1={51}
            x2={gx(550)}
            y2={51}
            stroke="#d4735e"
            strokeWidth="1.4"
            markerStart="url(#ch8-arr-red-s)"
            markerEnd="url(#ch8-arr-red-e)"
          />
          <rect x={(gx(180) + gx(556)) / 2 - 74} y={42.5} width="148" height="17" rx="3" fill="rgba(14,15,18,0.9)" />
          <text x={(gx(180) + gx(556)) / 2} y={54.5} textAnchor="middle" fill="#ff9e8a" fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
            r0 被卡住 376 ms (14×!)
          </text>
          <rect x={gx(556)} y={40} width={gx(680) - gx(556)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(556) + gx(680)) / 2} y={54.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.2" fontWeight="600">
            恢复吐字
          </text>

          {/* r1 */}
          <rect x={gx(0)} y={72} width={gx(180) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(0) + gx(180)) / 2} y={86.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode 完
          </text>
          <text x={gx(186)} y={86.5} fill="#d4735e" fontSize="8.5" fontFamily="var(--mono)">
            ← 180 ms 空出槽位，立刻插队 r2
          </text>

          {/* r2 */}
          <line x1={gx(0)} y1={115} x2={gx(180)} y2={115} stroke="rgba(140,138,133,0.45)" strokeDasharray="3 3" strokeWidth="1.5" />
          <rect x={gx(180)} y={104} width={gx(556) - gx(180)} height={barH} rx="3" fill="rgba(212,115,94,0.88)" stroke="#d4735e" strokeWidth="1.2" />
          <text x={(gx(180) + gx(556)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            8K 整块 Prefill 霸占 GPU (376 ms)
          </text>
          <rect x={gx(556)} y={104} width={gx(766) - gx(556)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(556) + gx(766)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
            Decode 输出
          </text>

          {/* r3 */}
          <line x1={gx(0)} y1={147} x2={gx(556)} y2={147} stroke="rgba(140,138,133,0.4)" strokeDasharray="3 3" strokeWidth="1.5" />
          <text x={(gx(180) + gx(556)) / 2} y={143} textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">
            排队等 r2 预填充结束
          </text>
          <rect x={gx(556)} y={136} width={gx(660) - gx(556)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
          <text x={(gx(556) + gx(660)) / 2} y={150.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.2" fontWeight="600">
            Decode
          </text>

          <text x={gPadL + gPlotW / 2} y={199} textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">
            总长缩短至 766 ms (−12%) · 但 r0 被 8K Prefill 掐断 376 ms (14×!)
          </text>
        </g>
      );
    }

    // Chunked 2048 policy: 4 chunks of 105 ms interleaved with 28 ms Decode slices (max ITL = 133 ms)
    const chunks = [
      { start: 180, end: 285, label: 'C0 (2K)' },
      { start: 313, end: 418, label: 'C1 (2K)' },
      { start: 446, end: 551, label: 'C2 (2K)' },
      { start: 579, end: 684, label: 'C3 (2K)' },
    ];
    const decSlices = [
      { start: 285, end: 313 },
      { start: 418, end: 446 },
      { start: 551, end: 579 },
    ];
    return (
      <g>
        {/* ITL <= 133 ms double-arrow callout spanning one decode slice + one chunk */}
        <line
          x1={gx(287)}
          y1={32}
          x2={gx(416)}
          y2={32}
          stroke="#52d1a0"
          strokeWidth="1.4"
          markerStart="url(#ch8-arr-green-s)"
          markerEnd="url(#ch8-arr-green-e)"
        />
        <text x={gx(351.5)} y={27.5} textAnchor="middle" fill="#52d1a0" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
          ITL = 133 ms
        </text>
        <text x={gx(472)} y={31.5} textAnchor="start" fill="#7ce3ba" fontSize="8.5" fontFamily="var(--mono)">
          ↓ 绿色短片 = Decode 优先穿插
        </text>

        {/* r0 */}
        <rect x={gx(0)} y={40} width={gx(180) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
        <text x={(gx(0) + gx(180)) / 2} y={54.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
          Decode
        </text>
        {chunks.map((c) => (
          <rect
            key={`r0-w-${c.start}`}
            x={gx(c.start)}
            y={40}
            width={gx(c.end) - gx(c.start)}
            height={barH}
            rx="2"
            fill="url(#ch8-gantt-bubble)"
            stroke="rgba(234,179,84,0.45)"
            strokeDasharray="3 2"
          />
        ))}
        {decSlices.map((d) => (
          <rect
            key={`r0-d-${d.start}`}
            x={gx(d.start)}
            y={40}
            width={gx(d.end) - gx(d.start)}
            height={barH}
            rx="2"
            fill="#52d1a0"
            stroke="#0b0b0c"
            strokeWidth="0.8"
          >
            <title>{`Decode 优先吐字 (${d.start}–${d.end} ms)`}</title>
          </rect>
        ))}
        <rect x={gx(684)} y={40} width={gx(748) - gx(684)} height={barH} rx="3" fill="rgba(82,209,160,0.8)" stroke="#52d1a0" strokeWidth="1" />

        {/* r1 */}
        <rect x={gx(0)} y={72} width={gx(180) - gx(0)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
        <text x={(gx(0) + gx(180)) / 2} y={86.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.5" fontWeight="600">
          Decode 完
        </text>

        {/* r2: 4 chunks of 2048 */}
        <line x1={gx(0)} y1={115} x2={gx(180)} y2={115} stroke="rgba(140,138,133,0.45)" strokeDasharray="3 3" strokeWidth="1.5" />
        {chunks.map((c) => (
          <g key={c.label}>
            <rect x={gx(c.start)} y={104} width={gx(c.end) - gx(c.start)} height={barH} rx="3" fill="rgba(234,179,84,0.86)" stroke="#eab354" strokeWidth="1" />
            <text x={(gx(c.start) + gx(c.end)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9" fontWeight="600" fontFamily="var(--mono)">
              {c.label}
            </text>
          </g>
        ))}
        {decSlices.map((d) => (
          <line key={`r2-g-${d.start}`} x1={gx(d.start) + 2} y1={115} x2={gx(d.end) - 2} y2={115} stroke="rgba(82,209,160,0.55)" strokeDasharray="2 2" strokeWidth="1.2" />
        ))}
        <rect x={gx(684)} y={104} width={gx(844) - gx(684)} height={barH} rx="3" fill="rgba(82,209,160,0.8)" stroke="#52d1a0" strokeWidth="1" />
        <text x={(gx(684) + gx(844)) / 2} y={118.5} textAnchor="middle" fill="#0b0b0c" fontSize="9.2" fontWeight="600">
          Decode 输出
        </text>

        {/* r3 */}
        <line x1={gx(0)} y1={147} x2={gx(285)} y2={147} stroke="rgba(140,138,133,0.4)" strokeDasharray="3 3" strokeWidth="1.5" />
        {decSlices.map((d) => (
          <rect
            key={`r3-d-${d.start}`}
            x={gx(d.start)}
            y={136}
            width={gx(d.end) - gx(d.start)}
            height={barH}
            rx="2"
            fill="#52d1a0"
            stroke="#0b0b0c"
            strokeWidth="0.8"
          >
            <title>{`r3 Decode 优先穿插 (${d.start}–${d.end} ms)`}</title>
          </rect>
        ))}
        <rect x={gx(684)} y={136} width={gx(778) - gx(684)} height={barH} rx="3" fill="rgba(82,209,160,0.78)" stroke="#52d1a0" strokeWidth="1" />
        <text x={(gx(684) + gx(778)) / 2} y={150.5} textAnchor="middle" fill="#0b0b0c" fontSize="9" fontWeight="600">
          Decode
        </text>

        <text x={gPadL + gPlotW / 2} y={199} textAnchor="middle" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">
          最大停顿砍回 133 ms（28 ms 吐字 + 105 ms 分块）· 总长 844 ms
        </text>
      </g>
    );
  };

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          回到单实例线上推理：把请求拼成一批能让 14.1 GiB 权重只读一遍，单 Token 分摊读取骤降 29 倍，直到 <code>b_KV = 51</code>（2K）/ <code>13</code>（8K）才被 KV 反超；但连续批处理直接插队 8K Prefill 会把吐字卡顿放大 14×（<code>376 ms</code>），必须上 <strong>Chunked Prefill（分块 2048）</strong>压回 <code>133 ms</code>——而且越靠后的块还要回看更长历史矩形，计算量暴涨 <strong>30.9 倍</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>Continuous Batching</code>（连续批处理：谁结束就立刻换新请求补槽）</span>
          <span><code>Chunked Prefill</code>（分块预填充：把长输入拆小穿插进吐字步）</span>
          <span><code>ITL</code>（Inter-Token Latency，相邻两输出词的间隔耗时）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为何批越大权重越便宜，却又会被 KV 与长输入反噬？</strong>
          <p><code>b</code> 个请求拼批时，模型权重 <code>D_w = 14.10 GiB</code> 全员共享只读 1 遍，摊到每人仅 <code>D_w / b</code>；但每个用户的历史 KV 缓存彼此独立、无法共享。当 <code>b</code> 超过临界值 <code>b_KV</code>（8K 上下文仅 <code>13</code>），读 KV 的流量就反超读权重。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p><strong>静态批</strong>浪费空槽气泡，<strong>连续批</strong>消掉了空槽却被突然插入的 8K Prefill 冻住其他用户 <code>376 ms</code>。<strong>Chunked Prefill</strong> 把长输入切成 2048 token 一块穿插进去，把卡顿压回 <code>133 ms</code>；代价是后块注意力要回看全部历史 KV，配对数暴涨 <code>30.9×</code>。</p>
        </div>
      </div>

      {/* Lab A: Batch Weight Amortization */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 批处理权重复用摊薄（Qwen3-8B BF16 · D_w = 14.10 GiB）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${ctx === 2048 ? 'active' : ''}`} onClick={() => setCtx(2048)}>
            短对话 2K (b_KV = 51)
          </button>
          <button type="button" className={`seg-btn ${ctx === 8192 ? 'active' : ''}`} onClick={() => setCtx(8192)}>
            长上下文 8K (b_KV = 13)
          </button>
          {[1, 16, 64].map((b) => (
            <button key={b} type="button" className={`seg-btn ${batch === b ? 'active' : ''}`} onClick={() => setBatch(b)}>
              {`b = ${b}`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`批大小 batch：${batch} 条并发（KV 反超权重拐点 b_KV = ${am.bKv}）`}</span>
          <input type="range" min="1" max="64" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 10 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${(am.weightPerTokGiB / am.totalPerTokGiB) * 100}%`, background: '#d4735e' }} />
            <div style={{ width: `${(am.kvPerTokGiB / am.totalPerTokGiB) * 100}%`, background: '#7ab3f8' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#d4735e' }}>{`■ 分摊权重 ${am.weightPerTokGiB.toFixed(2)} GiB`}</span>
            <span style={{ color: '#7ab3f8' }}>{`■ 本请求 KV ${am.kvPerTokGiB.toFixed(3)} GiB`}</span>
            <span style={{ color: '#f2efe9' }}>{`合计 ${am.totalPerTokGiB.toFixed(2)} GiB/tok`}</span>
          </div>
        </div>
      </div>

      {/* Lab B: Scheduling Policies & Chunked Attention Pairs */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 三种调度策略对比（4 请求实测拟合） & 分块注意力配对暴涨</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${selectedPolicy === 'static' ? 'active' : ''}`} onClick={() => setSelectedPolicy('static')}>
            Static 固定批 (ITL 26 ms)
          </button>
          <button type="button" className={`seg-btn ${selectedPolicy === 'continuous' ? 'active' : ''}`} onClick={() => setSelectedPolicy('continuous')}>
            Continuous 连续批 (376 ms!)
          </button>
          <button type="button" className={`seg-btn ${selectedPolicy === 'chunked' ? 'active' : ''}`} onClick={() => setSelectedPolicy('chunked')}>
            Chunked 2048 分块 (133 ms)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 12 }}>
          <svg viewBox="0 0 740 210" width="100%" role="img" aria-label={`多请求调度甘特图：${activePolicy.name}`}>
            <defs>
              <pattern id="ch8-gantt-bubble" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="rgba(140,138,133,0.08)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(140,138,133,0.28)" strokeWidth="2" />
              </pattern>
              <pattern id="ch8-gantt-stall" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="rgba(212,115,94,0.12)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(212,115,94,0.34)" strokeWidth="2" />
              </pattern>
              <marker id="ch8-arr-red-s" viewBox="0 0 8 8" refX="2" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M8,1 L1,4 L8,7 Z" fill="#d4735e" />
              </marker>
              <marker id="ch8-arr-red-e" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#d4735e" />
              </marker>
              <marker id="ch8-arr-green-s" viewBox="0 0 8 8" refX="2" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M8,1 L1,4 L8,7 Z" fill="#52d1a0" />
              </marker>
              <marker id="ch8-arr-green-e" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#52d1a0" />
              </marker>
            </defs>

            {/* Header summary + compact legend */}
            <text x={12} y={16} fill={activePolicy.color} fontSize="10" fontFamily="var(--mono)" fontWeight="600">
              {`${activePolicy.name} · 总 ${activePolicy.totalMs} ms · max ITL ${activePolicy.maxItlMs} ms`}
            </text>
            <g fontSize="8.8" fontFamily="var(--mono)" fill="#a19f9a">
              <rect x={436} y={8} width={9} height={9} rx="2" fill="rgba(212,115,94,0.84)" />
              <text x={449} y={15.5}>Prefill</text>
              <rect x={496} y={8} width={9} height={9} rx="2" fill="rgba(234,179,84,0.86)" />
              <text x={509} y={15.5}>分块2048</text>
              <rect x={562} y={8} width={9} height={9} rx="2" fill="rgba(82,209,160,0.82)" />
              <text x={575} y={15.5}>Decode</text>
              <rect x={622} y={8} width={9} height={9} rx="2" fill="url(#ch8-gantt-bubble)" stroke="rgba(140,138,133,0.55)" />
              <text x={635} y={15.5}>空槽/停顿</text>
            </g>

            {/* Vertical grid lines & time ticks */}
            {gTicks.map((ms) => (
              <g key={ms}>
                <line x1={gx(ms)} y1={35} x2={gx(ms)} y2={166} stroke="rgba(255,255,255,0.07)" />
                <line x1={gx(ms)} y1={166} x2={gx(ms)} y2={170} stroke="rgba(255,255,255,0.3)" />
                <text
                  x={gx(ms)}
                  y={182}
                  textAnchor={ms === 900 ? 'end' : 'middle'}
                  fill="#8c8a85"
                  fontSize="9"
                  fontFamily="var(--mono)"
                >
                  {ms === 900 ? '900 ms' : `${ms}`}
                </text>
              </g>
            ))}

            {/* Lane labels and subtle background strips */}
            {lanes.map((ln) => (
              <g key={ln.id}>
                <rect x={gPadL} y={ln.y - 2} width={gPlotW} height={barH + 4} fill="rgba(255,255,255,0.02)" rx="2" />
                <text x={96} y={ln.y + 14.5} textAnchor="end" fill="#c9c6bf" fontSize="9.5" fontFamily="var(--mono)">
                  {ln.label}
                </text>
              </g>
            ))}

            {/* Axis baseline */}
            <line x1={gPadL} y1={166} x2={740 - gPadR} y2={166} stroke="rgba(255,255,255,0.28)" />

            {renderGanttContent()}
          </svg>
        </div>

        <div className="ch4-bar-list">
          {SCHEDULING_POLICIES.map((p) => {
            const active = p.id === selectedPolicy;
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                className="ch4-bar-row"
                onClick={() => setSelectedPolicy(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPolicy(p.id);
                  }
                }}
                style={{
                  cursor: 'pointer',
                  padding: '6px 8px',
                  borderRadius: 6,
                  border: active ? `1px solid ${p.color}` : '1px solid rgba(255,255,255,0.06)',
                  background: active ? 'rgba(255,255,255,0.045)' : 'transparent',
                }}
              >
                <div className="ch4-bar-meta">
                  <strong style={{ color: p.color }}>{`${active ? '▸ ' : ''}${p.name}`}</strong>
                  <span className="mono ch4-bar-sub">{p.note}</span>
                </div>
                <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(p.maxItlMs / 376) * 100}%`, background: p.color }} /></div>
                <div className="ch4-bar-val mono">
                  <span>{`${p.totalMs} ms`}</span>
                  <span style={{ color: p.color }}>{`ITL ${p.maxItlMs}`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`已有历史上下文 h（新块 c=512 固定）：${historyH} tokens`}</span>
          <input type="range" min="0" max="7680" step="512" value={historyH} onChange={(e) => setHistoryH(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">对旧上下文矩形项 c×h</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{cp.rect.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">块内因果三角项</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{cp.tri.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对首块膨胀倍率</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${(cp.total / cp0.total).toFixed(1)}×`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：KV 反超拐点 b_KV 与分块配对数">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="单 Token 读取量与 KV 反超权重拐点"
            tone="#7ab3f8"
            shapeTex={String.raw`2\text{K}\to 51,\ 8\text{K}\to 13`}
            tex={String.raw`\begin{aligned}
d(b,L) &= \frac{D_w}{b} + Lk \\
b_{\mathrm{KV}} &= \left\lceil \frac{D_w}{Lk} \right\rceil
\end{aligned}`}
            summary="批大小每翻倍，分摊权重就减半，而每条请求的私有 KV 纹丝不动；8K 上下文比 2K 长 4 倍，所以只要 13 条并发 KV 就反超了整份权重！"
            liveStrip={
              <span className="mono">
                {`当前 b=${batch}, L=${ctx} → 分摊权重 ${am.weightPerTokGiB.toFixed(2)} + KV ${am.kvPerTokGiB.toFixed(3)} = ${am.totalPerTokGiB.toFixed(2)} GiB/tok（拐点 b_KV=${am.bKv}）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 当前批大小与上下文代入验算" tag="摊薄拐点" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>D_w ÷ b（单 Token 分摊权重）</div>
                  Qwen3-8B BF16 权重体积 <code>D_w = 14.10 GiB</code>（<code>15,136,811,008 B</code>），同批 <code>b</code> 条请求共享这一次读取，故除以 <code>b</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>L × k（每条请求私有 KV）</div>
                  上下文长度 <code>L</code> 乘单字 KV 体积 <code>k = 144 KiB/tok</code>（<code>147,456 B</code>）。每个用户聊天内容不同，不能共享。
                </div>
              </div>
              <p>
                <strong>令两者相等解出拐点 b_KV：</strong>
                当 <code>L = {ctx}</code> 时，单请求 KV = <code>{((ctx * 144 * 1024) / 1024 ** 3).toFixed(3)} GiB</code>；
                因此 <code>b_KV = ⌈14.097 ÷ {((ctx * 144 * 1024) / 1024 ** 3).toFixed(3)}⌉ = {am.bKv}</code>。超过 {am.bKv} 条并发后，KV 读取就取代权重成为显存带宽主瓶颈。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="调度切块控住停顿" to="同样大小的块越往后越贵">
            新块既要做块内因果三角，又要扫遍全部已有历史矩形。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="分块注意力配对总数"
            tone="#52d1a0"
            shapeTex={String.raw`c=512,\ h=7680 \to 30.9\times`}
            tex={String.raw`N_{\mathrm{pair}} = ch + \frac{c(c+1)}{2}`}
            summary="固定 c=512，首块 h=0 只有 131,328 对；8K 末块 h=7680 暴涨到 4,063,488 对（30.9 倍）。"
            liveStrip={
              <span className="mono">
                {`当前 h=${historyH}, c=512 → 矩形 ${cp.rect.toLocaleString()} + 三角 ${cp.tri.toLocaleString()} = ${cp.total.toLocaleString()} 对（${(cp.total / cp0.total).toFixed(1)}× 首块）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：为什么同样切 512 词，末块慢得多？" tag="注意力配对" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>c × h（回看旧历史的矩形项）</div>
                  新进块长 <code>c = 512</code>，每个新词都能看到全部 <code>h</code> 个历史词（不受因果遮罩限制），构成完整的 <code>c × h</code> 矩形。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>c(c+1) ÷ 2（块内因果三角项）</div>
                  新词之间只能看自己及块内更靠前的词（下三角形，含对角线），配对数固定为 <code>512 × 513 ÷ 2 = 131,328</code>。
                </div>
              </div>
              <p>
                <strong>当前代入（c = 512, h = {historyH}）：</strong>
                矩形 <code>512 × {historyH} = {cp.rect.toLocaleString()}</code> + 三角 <code>131,328</code> = <strong>{cp.total.toLocaleString()}</strong> 对，是首块（<code>131,328</code>）的 <strong>{(cp.total / cp0.total).toFixed(1)}×</strong>！这就是为什么动态分块调度不能只按固定 Token 数切分。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
