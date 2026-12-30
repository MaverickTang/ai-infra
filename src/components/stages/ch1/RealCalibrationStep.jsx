import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  BROKEN_ASSUMPTIONS,
  GPUS,
  GPU_ORDER,
  QWEN8B_REAL_MEASUREMENTS,
} from '../../../data/ch1Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch1FormulaLadder from './Ch1FormulaLadder.jsx';

export default function RealCalibrationStep({ onJumpChapter }) {
  const [stripLog, setStripLog] = useState(false);
  const [stripCpu, setStripCpu] = useState(false);

  const activeIdx = stripCpu ? 2 : stripLog ? 1 : 0;
  const activeStage = QWEN8B_REAL_MEASUREMENTS.onionStages[activeIdx];
  const lb = QWEN8B_REAL_MEASUREMENTS.lowerBoundMs;

  return (
    <div className="stage-stack">
      <Ch1FormulaLadder activeStage={6} />

      <div className="step-lead step-lead-compact" style={{ '--lead-tone': '#63d48c' }}>
        <div className="step-lead-meta">
          <span><code>MFU</code>= Model FLOPs Utilization（模型算力利用率 = 有效计算 ÷ 峰值算力）</span>
          <span><code>MBU</code>= Memory Bandwidth Utilization（显存带宽利用率 = 有效读写 ÷ 峰值带宽）</span>
          <span><code>TPOT</code>= Time Per Output Token（逐字生成间隔延迟）</span>
        </div>
      </div>

      {/* Onion Diagnostic Lab */}
      <div className="panel-box">
        <div className="mono panel-kicker">真实破案现场 · Qwen3-8B (BF16, S=2048, B=1) @ RTX PRO 6000</div>
        <p className="panel-desc-sm">
          按公式算出来的物理读取下界只有 <strong>8.62 ms</strong>，可最初直接跑 vLLM eager 模式竟然高达 <strong>26.53 ms</strong>（慢了 3 倍！）。点下面两个开关，一层层剥开“多余的慢”：
        </p>

        <div className="sub-toolbar">
          <button
            type="button"
            className={`seg-btn ${stripLog ? 'active' : ''}`}
            onClick={() => {
              const next = !stripLog;
              setStripLog(next);
              if (!next) setStripCpu(false);
            }}
          >
            {stripLog ? '✓ 已关掉逐步日志' : '① 关掉逐步打印日志'}
          </button>
          <button
            type="button"
            className={`seg-btn ${stripCpu ? 'active' : ''}`}
            onClick={() => {
              const next = !stripCpu;
              setStripCpu(next);
              if (next) setStripLog(true);
            }}
          >
            {stripCpu ? '✓ 已剥离 CPU 发射调度' : '② 剥离 CPU 调度（纯 GPU）'}
          </button>
        </div>

        {/* Comparison Bars */}
        <div className="race-bars">
          <div className="race-row">
            <span className="mono race-label">当前实测耗时</span>
            <div className="race-track">
              <div
                className="race-fill"
                style={{ width: `${(activeStage.tpotMs / 28) * 100}%`, background: activeStage.tone }}
              />
            </div>
            <span className="mono race-val" style={{ color: activeStage.tone }}>{`${activeStage.tpotMs.toFixed(2)} ms`}</span>
          </div>
          <div className="race-row">
            <span className="mono race-label">物理读取下界</span>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${(lb / 28) * 100}%`, background: '#7ab3f8' }} />
            </div>
            <span className="mono race-val" style={{ color: '#7ab3f8' }}>{`${lb.toFixed(2)} ms`}</span>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">带宽利用率 MBU</div>
            <div className="vlm-kpi-val" style={{ color: activeStage.tone }}>{`${activeStage.mbuPct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">距离物理极限差距</div>
            <div className="vlm-kpi-val">{`${(activeStage.tpotMs / lb).toFixed(2)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">仍多出的耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#a19f9a' }}>{`+${(activeStage.tpotMs - lb).toFixed(2)} ms`}</div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: activeStage.tone }}>{activeStage.label}：</strong>
          <span>{activeStage.deltaNote}</span>
        </div>

        {/* Two-step troubleshooting rule */}
        <div className="vlm-note-grid">
          <div className="vlm-note-card">
            <div className="vlm-note-card-title">排查第 1 步 · 先问公式漏算了什么？</div>
            <p style={{ margin: 0 }}>
              我们刚才只算了主要权重（15.14 GB）和旧 KV（0.302 GB），漏掉了 RMSNorm、RoPE、SwiGLU 和词表采样等小开销。它们能解释纯 GPU 里多出的 <code>~2 ms</code>，但绝解释不了那 <code>18 ms</code>！
            </p>
          </div>
          <div className="vlm-note-card">
            <div className="vlm-note-card-title">排查第 2 步 · 再查系统软件拖了多少后腿？</div>
            <p style={{ margin: 0 }}>
              36 层里几百个小算子靠 Python 一条条发射，再加上逐层打印日志阻塞 CPU——<strong>关日志 + 剥离发射开销直接救回 15.83 ms</strong>，近 2/3 的“慢”其实是软件开销！
            </p>
          </div>
        </div>
      </div>

      {/* Real Batch Scaling Table */}
      <div className="panel-box">
        <div className="mono panel-kicker">实测批处理缩放表 · Qwen3-8B @ RTX PRO 6000（S=2048）</div>
        <div className="attn-matrix-scroll">
          <table className="vlm-compare-table">
            <thead>
              <tr>
                <th>并发请求数 B</th>
                <th>实测整批吞吐</th>
                <th>吞吐加速比</th>
                <th>单请求间隔 TPOT</th>
                <th>TPOT 变慢倍数</th>
              </tr>
            </thead>
            <tbody>
              {QWEN8B_REAL_MEASUREMENTS.batchTable.map((row) => (
                <tr key={row.b} className={row.b === 64 ? 'is-focus' : ''}>
                  <td className="mono">{`B = ${row.b}`}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{`${row.throughput.toFixed(2)} tok/s`}</td>
                  <td className="mono">{`${row.speedup.toFixed(2)}×`}</td>
                  <td className="mono">{`${row.tpotMs.toFixed(2)} ms`}</td>
                  <td className="mono" style={{ color: row.tpotRatio > 1.2 ? '#eab354' : '#a19f9a' }}>
                    {`${row.tpotRatio.toFixed(2)}×`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel-desc-sm" style={{ marginTop: 8 }}>
          看 <code>B=64</code>：吞吐狂飙了 <strong>31.22×</strong>，但单用户等待也从 <code>26.53 ms</code> 涨到了 <code>40.48 ms</code>——正是因为 64 个用户各自的 KV 缓存读取量叠加起来不可忽视了！
        </p>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 校准公式"
        title="展开数学式解析：MFU 与 MBU 为什么是「理想下界 ÷ 实测耗时」？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="物理极限校准公式：MFU 与 MBU"
            tone="#63d48c"
            shapeTex={String.raw`\le 100\%`}
            tex={String.raw`\begin{aligned}
\mathrm{MFU} &= \frac{F}{\Pi \times T_{\mathrm{actual}}} \\
\mathrm{MBU} &= \frac{R}{\beta \times T_{\mathrm{actual}}}
\end{aligned}`}
            summary="分母 Π × T_actual 是“假设显卡 100% 满负荷跑这段真实时间，本该干完的活”；拿分子“实际干完的有效活 F（或有效搬运 R）”除以它，就得到你真正发挥出了几成硬件功力！"
            liveStrip={<span className="mono">{`当前：MBU = (15.442 ÷ 1792 s⁻¹) ÷ ${(activeStage.tpotMs / 1000).toFixed(5)} s = 8.62 ÷ ${activeStage.tpotMs.toFixed(2)} = ${activeStage.mbuPct.toFixed(1)}%`}</span>}
          >
            <FormulaDetailFold title="每个符号含义 + 为什么它等价于「理论下界 ÷ 实测耗时」？" tag="符号含义" tone="#63d48c">
              <p>
                把 <code>R ÷ (β × T_actual)</code> 拆成 <code>(R ÷ β) ÷ T_actual</code>，分子恰好就是我们前面算出来的<strong>理论搬运下界 8.62 ms</strong>！所以只要实测耗时 <code>T_actual</code> 越小、越贴近 <code>8.62 ms</code>，MBU 就越接近 100%。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Hardcore Ledger Default Open */}
      <MathDeepDive
        defaultOpen
        badge="硬核基准账本"
        title="4 款主流 GPU 规格表 + Qwen3-8B 全账 + 哪些旧假设失效了"
      >
        <div className="mono panel-kicker" style={{ marginTop: 0 }}>1. 四款代表性 NVIDIA GPU 规格速查（十进制 GB / TB/s，BF16 稠密峰值）</div>
        <div className="attn-matrix-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table">
            <thead>
              <tr>
                <th>型号（架构）</th>
                <th>显存容量 M_cap</th>
                <th>显存带宽 β</th>
                <th>BF16 峰值 Π</th>
                <th>读 1 GB 最少耗时</th>
                <th>平衡比 Π / β</th>
              </tr>
            </thead>
            <tbody>
              {GPU_ORDER.map((id) => {
                const g = GPUS[id];
                const read1Gb = (1 / g.bwGBs) * 1000;
                const bal = (g.piTflops * 1000) / g.bwGBs;
                return (
                  <tr key={id} className={id === 'h100' ? 'is-focus' : ''}>
                    <td><strong>{g.name}</strong> <span style={{ color: 'var(--ink-subtle)', fontSize: '0.72rem' }}>({g.arch})</span></td>
                    <td className="mono">{`${g.capGB} GB`}</td>
                    <td className="mono">{`${(g.bwGBs / 1000).toFixed(3)} TB/s`}</td>
                    <td className="mono">{`${g.piTflops.toFixed(1)} TFLOP/s`}</td>
                    <td className="mono">{`${read1Gb.toFixed(2)} ms`}</td>
                    <td className="mono" style={{ color: g.tone }}>{`${bal.toFixed(1)} FLOPs/B`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mono panel-kicker">2. Qwen3-8B 基准数字速查（BF16, B=1, S=2048 @ RTX PRO 6000）</div>
        <div className="attn-matrix-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table">
            <thead>
              <tr>
                <th>模型需求项</th>
                <th>精确数值</th>
                <th>对应物理下界</th>
              </tr>
            </thead>
            <tbody>
              {QWEN8B_REAL_MEASUREMENTS.summaryRows.map((row) => (
                <tr key={row.item}>
                  <td>{row.item}</td>
                  <td className="mono" style={{ color: '#f2efe9' }}>{row.value}</td>
                  <td className="mono" style={{ color: '#a19f9a' }}>{row.bound}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mono panel-kicker">3. 全书剧透：旧假设一失效，就逼出了第 2～12 章</div>
        <div className="assumption-grid">
          {BROKEN_ASSUMPTIONS.map((item) => (
            <button
              key={item.old}
              type="button"
              className="assumption-card"
              onClick={() => onJumpChapter?.(item.targetCh)}
            >
              <span className="assumption-old">{`✗ ${item.old}`}</span>
              <span className="assumption-arrow mono">
                {item.targetLabel} <ArrowRight size={11} />
              </span>
            </button>
          ))}
        </div>
      </MathDeepDive>
    </div>
  );
}
