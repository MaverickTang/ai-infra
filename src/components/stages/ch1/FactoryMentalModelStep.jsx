import { useState } from 'react';
import { GPUS, MODELS, calcTimeBounds, gbToGib } from '../../../data/ch1Benchmarks.js';

const FIVE_Q_LENS = [
  {
    id: 'what',
    label: '搬什么',
    target: 'hbm',
    text: '推理时主要搬两样东西：只读不改的「模型权重 W」和越聊越长的「历史草稿本 KV 缓存」。',
  },
  {
    id: 'howMuch',
    label: '搬多少',
    target: 'belt',
    text: '总字节数 R = 参数个数 × 每个数字占几字节（BF16=2B、8-bit≈1B、4-bit≈0.5B）。',
  },
  {
    id: 'howMany',
    label: '搬几次',
    target: 'belt',
    text: '读题（Prefill）只需搬 1 遍权重就能同时处理整篇文章；逐字答（Decode）每蹦 1 个新字都要重搬 1 遍！',
  },
  {
    id: 'where',
    label: '经过哪里',
    target: 'core',
    text: 'HBM 显存大仓库 → 显存带宽传送带（β）→ 芯片里超快但极小的小案板（SRAM）→ 计算车间（Π）。',
  },
  {
    id: 'whoWaits',
    label: '谁在等',
    target: 'core',
    text: '逐字答时传送带忙到冒烟，计算车间 99% 时间在干等数据——这就是所谓的“卡在带宽（Memory-Bound）”。',
  },
];

const PRECISION_ROWS = [
  { name: 'FP32（单精度）', bytes: 4, use: '训练时做精确累加与主权重', barPct: 100, color: '#b497f8' },
  { name: 'BF16 / FP16（半精度）', bytes: 2, use: '目前大模型默认推理/训练格式', barPct: 50, color: '#7ab3f8' },
  { name: 'FP8 / INT8（8 位量化）', bytes: 1, use: '体积砍半、搬运快一倍', barPct: 25, color: '#eab354' },
  { name: 'FP4 / INT4（4 位量化）', bytes: 0.5, use: '极限瘦身（约为 BF16 的 1/4）', barPct: 12.5, color: '#52d1a0' },
];

export default function FactoryMentalModelStep() {
  const [mode, setMode] = useState('decode'); // 'prefill' | 'decode'
  const [lensId, setLensId] = useState('whoWaits');
  const [unitGB, setUnitGB] = useState(80);

  const isPrefill = mode === 'prefill';
  const batch = isPrefill ? 512 : 1;
  const tb = calcTimeBounds({
    params: MODELS.llama70b.approxParams,
    bytesPerParam: 1,
    weightReadGB: 70,
    batch,
    bwGBs: GPUS.h100.bwGBs,
    piTflops: GPUS.h100.piTflops,
    overlap: true,
  });
  const busyWidth = Math.max(4, Math.min(104, Math.round((tb.mfuPct / 100) * 104)));
  const activeLens = FIVE_Q_LENS.find((l) => l.id === lensId) || FIVE_Q_LENS[0];
  const lensBadgeMap = {
    what: `W = 70 GB (只读)`,
    howMuch: `R_W = ${tb.totalReadGB.toFixed(0)} GB`,
    howMany: `B = ${batch} → ${(tb.totalReadGB / batch).toFixed(batch > 1 ? 2 : 0)} GB/词`,
    where: `β = 3,350 GB/s`,
    whoWaits: tb.bottleneck === 'memory'
      ? `等搬运 ${tb.tMemMs.toFixed(1)} vs 算 ${tb.tCompMs.toFixed(1)} ms`
      : `算力满 ${tb.tCompMs.toFixed(1)} vs 搬 ${tb.tMemMs.toFixed(1)} ms`,
  };
  const lensMetric = lensBadgeMap[activeLens.id] || '';
  const gibVal = gbToGib(unitGB);
  const diffPct = (((unitGB - gibVal) / unitGB) * 100).toFixed(1);

  return (
    <div className="stage-stack">
      {/* Phase Toggle */}
      <div className="sub-toolbar">
        <button
          type="button"
          className={`seg-btn ${!isPrefill ? 'active' : ''}`}
          onClick={() => setMode('decode')}
        >
          逐字作答 · Decode（每次 1 个 Token）
        </button>
        <button
          type="button"
          className={`seg-btn ${isPrefill ? 'active' : ''}`}
          onClick={() => setMode('prefill')}
        >
          一口气读题 · Prefill（一次 512 个 Token）
        </button>
      </div>

      {/* Main Factory SVG Diagram */}
      <div className="panel-box">
        <div className="svg-wrap wide-scroll">
          <svg viewBox="0 0 820 220" width="100%" role="img" aria-label="GPU 仓库传送带与加工车间类比图">
            {/* Warehouse: HBM */}
            <rect
              x="16"
              y="34"
              width="196"
              height="148"
              fill={activeLens.target === 'hbm' ? 'rgba(122,179,248,0.16)' : '#121216'}
              stroke={activeLens.target === 'hbm' ? '#7ab3f8' : 'rgba(255,255,255,0.22)'}
              strokeWidth={activeLens.target === 'hbm' ? 2 : 1.2}
            />
            <text x="114" y="60" textAnchor="middle" fill="#7ab3f8" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
              大仓库 · HBM 显存
            </text>
            <text x="114" y="80" textAnchor="middle" fill="#f2efe9" fontSize="13.5" fontWeight="500">
              容量 M_cap（如 80 GB）
            </text>
            {/* Weight crates */}
            <rect x="34" y="96" width="160" height="32" fill="rgba(234,179,84,0.15)" stroke="rgba(234,179,84,0.5)" />
            <text x="114" y="116" textAnchor="middle" fill="#eab354" fontSize="11.5">
              模型权重 W（70 GB 只读）
            </text>
            <rect x="34" y="136" width="160" height="30" fill="rgba(79,209,197,0.13)" stroke="rgba(79,209,197,0.46)" />
            <text x="114" y="155" textAnchor="middle" fill="#4fd1c5" fontSize="11">
              历史 KV 草稿本（随聊天变大）
            </text>

            {/* Conveyor Belt: Bandwidth β */}
            <rect
              x="236"
              y="72"
              width="250"
              height="74"
              fill={activeLens.target === 'belt' ? 'rgba(212,115,94,0.14)' : '#0f0f12'}
              stroke={activeLens.target === 'belt' ? '#d4735e' : 'rgba(255,255,255,0.18)'}
              strokeWidth={activeLens.target === 'belt' ? 2 : 1.2}
            />
            <text x="361" y="92" textAnchor="middle" fill={isPrefill ? '#52d1a0' : '#d4735e'} fontSize="11" fontFamily="var(--mono)" fontWeight="600">
              {isPrefill ? '传送带 β · 顺畅供货' : '传送带 β · 堵满冒烟（瓶颈！）'}
            </text>
            {/* Cargo blocks along conveyor */}
            {[0, 1, 2, 3, 4].map((idx) => (
              <rect
                key={idx}
                x={252 + idx * 45}
                y={104}
                width={36}
                height={24}
                fill={isPrefill ? 'rgba(82,209,160,0.22)' : 'rgba(212,115,94,0.34)'}
                stroke={isPrefill ? '#52d1a0' : '#d4735e'}
                className={isPrefill ? 'belt-block slow' : 'belt-block fast'}
              />
            ))}
            <text x="361" y="166" textAnchor="middle" fill="#a19f9a" fontSize="11">
              {isPrefill ? '搬 1 遍权重 → 同时喂 512 个词' : '搬 1 遍 70 GB → 只为了算 1 个新词！'}
            </text>
            <polygon points="486,102 504,109 486,116" fill={isPrefill ? '#52d1a0' : '#d4735e'} />

            {/* Workshop: Compute Core Π + Tiny SRAM */}
            <rect
              x="510"
              y="34"
              width="294"
              height="148"
              fill={activeLens.target === 'core' ? 'rgba(234,179,84,0.12)' : '#121216'}
              stroke={activeLens.target === 'core' ? '#eab354' : 'rgba(255,255,255,0.22)'}
              strokeWidth={activeLens.target === 'core' ? 2 : 1.2}
            />
            <text x="657" y="60" textAnchor="middle" fill="#eab354" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
              加工车间 · Tensor Core 算力 Π
            </text>
            <text x="657" y="80" textAnchor="middle" fill="#f2efe9" fontSize="13.5" fontWeight="500">
              {isPrefill ? '火力全开 · 大矩阵并行乘法' : '99% 时间在干等传送带送货'}
            </text>

            {/* Small Workbench SRAM */}
            <rect x="530" y="96" width="108" height="68" fill="#17171c" stroke="rgba(180,151,248,0.5)" />
            <text x="584" y="120" textAnchor="middle" fill="#b497f8" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
              小案板 SRAM
            </text>
            <text x="584" y="138" textAnchor="middle" fill="#a19f9a" fontSize="10">
              极快但很小
            </text>
            <text x="584" y="153" textAnchor="middle" fill="#8c8a85" fontSize="9.5">
              （百 KB 级）
            </text>

            {/* Core Busy Meter */}
            <rect x="652" y="96" width="132" height="68" fill="#0c0c0e" stroke="rgba(255,255,255,0.14)" />
            <text x="718" y="114" textAnchor="middle" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">
              {`算力忙碌度 ${tb.mfuPct.toFixed(1)}%`}
            </text>
            <rect x="666" y="122" width="104" height="14" fill="rgba(255,255,255,0.08)" />
            <rect
              x="666"
              y="122"
              width={busyWidth}
              height="14"
              fill={tb.bottleneck === 'compute' ? '#52d1a0' : '#d4735e'}
            />
            <text x="718" y="153" textAnchor="middle" fill={tb.bottleneck === 'compute' ? '#52d1a0' : '#d4735e'} fontSize="11" fontFamily="var(--mono)" fontWeight="700">
              {tb.bottleneck === 'compute' ? 'Compute-Bound' : 'Memory-Bound'}
            </text>

            {/* Live Five-Q Lens Badge inside SVG */}
            <rect x="236" y="34" width="250" height="24" rx="2" fill="rgba(11,11,12,0.92)" stroke="rgba(234,179,84,0.5)" strokeWidth="1" />
            <text x="361" y="50" textAnchor="middle" fill="#eab354" fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
              {`${activeLens.label}：${lensMetric}`}
            </text>

            {/* Bottom caption */}
            <text x="410" y="206" textAnchor="middle" fill="#8c8a85" fontSize="11">
              {isPrefill
                ? `Prefill (B=512)：算 ${tb.tCompMs.toFixed(1)} ms vs 搬 ${tb.tMemMs.toFixed(1)} ms · 吞吐 ${Math.round(tb.systemTps).toLocaleString()} tok/s（决定 TTFT）`
                : `Decode (B=1)：搬 ${tb.tMemMs.toFixed(2)} ms vs 算 ${tb.tCompMs.toFixed(2)} ms · 吞吐 ${tb.systemTps.toFixed(1)} tok/s（决定 TPOT）`}
            </text>
          </svg>
        </div>

        {/* Five Questions Lens */}
        <div className="lens-row">
          <span className="mono lens-tag">五问法则透镜：</span>
          {FIVE_Q_LENS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`seg-btn ${lensId === l.id ? 'active' : ''}`}
              onClick={() => setLensId(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="lens-explain">
          <strong style={{ color: 'var(--accent)' }}>{`「${activeLens.label}」：`}</strong>
          <span>{activeLens.text}</span>
        </div>
      </div>

      {/* Bottom 2-column foundation cards: Precision bytes + GB vs GiB */}
      <div className="stage-grid-2">
        <div className="panel-box">
          <div className="mono panel-kicker">前置积木 A · 一个数字占几字节？</div>
          <p className="panel-desc-sm">
            模型里的权重就是几百亿个小数。每个小数用几位来存，直接决定仓库要装多重：
          </p>
          <div className="prec-list">
            {PRECISION_ROWS.map((row) => (
              <div key={row.name} className="prec-item">
                <div className="prec-top">
                  <strong>{row.name}</strong>
                  <span className="mono" style={{ color: row.color }}>{`${row.bytes} B/数`}</span>
                </div>
                <div className="vlm-bar-track" style={{ height: 8 }}>
                  <div className="vlm-bar-fill" style={{ width: `${row.barPct}%`, background: row.color }} />
                </div>
                <div className="prec-sub">{row.use}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-box">
          <div className="mono panel-kicker">前置积木 B · 别踩 GB 与 GiB 的换算坑</div>
          <p className="panel-desc-sm">
            显卡包装盒上的 <strong>GB</strong> 按 <strong>1000</strong> 进位；系统分显存的 <strong>GiB</strong> 按 <strong>1024</strong> 进位。先统一换算成 Bytes 再除，才不会差出 7%！
          </p>
          <div className="sub-toolbar" style={{ marginTop: 12, marginBottom: 8 }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>典型容量：</span>
            {[8, 24, 80, 141, 256].map((gb) => (
              <button
                key={gb}
                type="button"
                className={`seg-btn ${unitGB === gb ? 'active' : ''}`}
                onClick={() => setUnitGB(gb)}
              >
                {`${gb} GB`}
              </button>
            ))}
          </div>
          <div className="unit-conv-grid">
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">十进制 GB (10⁹ B)</div>
              <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${unitGB.toFixed(2)} GB`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">二进制 GiB (1024³ B)</div>
              <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${gibVal.toFixed(2)} GiB`}</div>
            </div>
          </div>
          <div className="unit-conv-note mono">
            {`例如：${unitGB} GB = ${(unitGB * 1e9).toExponential(3)} B ≈ ${gibVal.toFixed(2)} GiB（数字看起来小了 ${diffPct}%）`}
          </div>
        </div>
      </div>
    </div>
  );
}
