import { useState } from 'react';
import {
  LOCAL_DEVICE_TIERS,
  PHONE_RAM_TABLE,
  calcAudioDrain,
  calcImageRetouch,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function EndToEndAndDeviceStep() {
  const [upMbps, setUpMbps] = useState(20);
  const [bufMs, setBufMs] = useState(60);

  const img = calcImageRetouch({ upMbps });
  const aud = calcAudioDrain({ bufMs });

  // Audio buffer water-tank & linear drain chart geometry (viewBox 0 0 740 124)
  const tankX = 104;
  const tankY = 26;
  const tankW = 60;
  const tankH = 70;
  const maxBufMs = 240;
  const maxDrainS = 0.5;
  const waterFrac = Math.min(1, Math.max(0.04, bufMs / maxBufMs));
  const waterH = waterFrac * (tankH - 4);
  const waterY = tankY + tankH - waterH;

  const chL = 326;
  const chR = 710;
  const chT = 26;
  const chB = 96;
  const chW = chR - chL;
  const chH = chB - chT;
  const drainX = chL + (Math.min(aud.drainS, maxDrainS) / maxDrainS) * chW;
  const startY = chB - (bufMs / maxBufMs) * chH;
  const labelRight = aud.drainS <= 0.31;
  const drainLabelX = labelRight ? drainX + 10 : Math.min(chR - 2, drainX);
  const drainLabelY = labelRight ? 74 : 42;
  const drainAnchor = labelRight ? 'start' : 'end';
  const netDeficitKbps = Math.max(0, aud.playKbps - aud.recvKbps);

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          从用户按回车那一刻算起，模型只占很小一角：30 MB 原图走 <code>20 Mbit/s</code> 上行要传 <strong>12.0 秒（94%）</strong>，把模型提速 10 倍总耗时也几乎纹丝不动；先把图无损压缩减半就能砍到 <strong>6.95 s</strong>（直到上行超过 <code>800 Mbit/s</code> 压缩才反拖后腿）。而切回端侧手机时，<code>84.8 GB/s</code> 内存带宽决定本地 BF16 最多 <strong>5.2 tok/s</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>RTT</code>（Round-Trip Time，网络往返传播时延）</span>
          <span><code>NPU</code>（Neural Processing Unit，神经网络处理器）/ <code>LPDDR5X</code>（手机低功耗双倍速率内存）</span>
          <span><code>1 MB = 8 Mbit</code>（注意字节与比特换算差 8 倍！）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为何把模型加速 10× 用户毫无感知？</strong>
          <p>端到端耗时是一条串行流水线：<code>上传 + RTT + 模型计算 + 下载</code>。30 MB 原图在 <code>20 Mbit/s</code> 窄上行网速下光上传就要 <code>12.0 s</code>（占 <strong>94%</strong>），模型算完才 <code>0.3 s</code>——优化小头完全看不出效果。把视角拉回手机本地，没有网速墙，却立刻撞上 <code>LPDDR5X</code> 内存带宽墙（远低于 HBM）。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>弱网场景先压输入体积（无损减半直接省掉 6 秒上传），但压缩本身要消耗 <code>T_e = 0.15 s</code> 编解码；一旦网速超过拐点 <code>800 Mbit/s</code>，直传反而更快。流式音频同理，如果播放速率大于接收速率，无论初始缓冲做多大，水位最终都会线性跌零断流。</p>
        </div>
      </div>

      {/* Lab A: Image Retouch Uplink Slider & Audio Buffer Drain */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 图片精修（30 MB 原图 / 5 MB 成片 · RTT 0.1s · 模型 0.3s）</div>
        <div className="sub-toolbar">
          {[20, 100, 400, 800, 1000].map((b) => (
            <button key={b} type="button" className={`seg-btn ${upMbps === b ? 'active' : ''}`} onClick={() => setUpMbps(b)}>
              {`${b} Mbit/s`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`上行速率：${upMbps} Mbit/s（上传占 ${img.upSharePct.toFixed(1)}% · 压缩零收益拐点 800 Mbit/s）`}</span>
          <input type="range" min="10" max="1000" step="10" value={upMbps} onChange={(e) => setUpMbps(Number(e.target.value))} />
        </div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>原图直传</strong><span className="mono ch4-bar-sub">{`上传 ${img.upTxS.toFixed(2)}s`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.serialS / 15) * 100)}%`, background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.serialS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>模型提速 10×</strong><span className="mono ch4-bar-sub">计算 0.3→0.03s</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.fastModelS / 15) * 100)}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.fastModelS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#52d1a0' }}>无损压缩减半</strong><span className="mono ch4-bar-sub">{`净省 ${img.saveCompS.toFixed(2)}s`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.compressS / 15) * 100)}%`, background: img.saveCompS >= 0 ? '#52d1a0' : '#8c8a85' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.compressS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 10, marginBottom: 4 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>{`语音初始缓冲（播放 256 / 接收 130 kbit/s）：${bufMs} ms → ${aud.drainS.toFixed(3)} s 断流`}</span>
          {[40, 60, 120, 240].map((v) => (
            <button key={v} type="button" className={`seg-btn ${bufMs === v ? 'active' : ''}`} onClick={() => setBufMs(v)}>
              {`${v} ms`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 124" width="100%" role="img" aria-label="实时音频缓冲水位线性耗尽示意图">
            <defs>
              <linearGradient id="ch12-tank-water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7ab3f8" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#3c6fb8" stopOpacity="0.68" />
              </linearGradient>
              <linearGradient id="ch12-drain-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#eab354" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#d4735e" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            {/* Left side: Buffer water tank */}
            <text x={tankX + tankW / 2} y="16" textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              {`初始缓冲 ${bufMs} ms`}
            </text>

            {/* Inflow pipe & label */}
            <line x1="78" y1="46" x2={tankX - 4} y2="46" stroke="#7ab3f8" strokeWidth="2.4" />
            <polygon points={`${tankX - 2},46 ${tankX - 9},42 ${tankX - 9},50`} fill="#7ab3f8" />
            <text x="43" y="49" textAnchor="middle" fill="#7ab3f8" fontSize="9.5" fontFamily="var(--mono)">
              {`入 ${aud.recvKbps} kb/s`}
            </text>

            {/* Tank frame and water */}
            <rect x={tankX} y={tankY} width={tankW} height={tankH} rx="4" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.4" />
            <rect x={tankX + 2} y={waterY - 1} width={tankW - 4} height={waterH} rx="2" fill="url(#ch12-tank-water)" />
            <line x1={tankX + 2} y1={waterY - 1} x2={tankX + tankW - 2} y2={waterY - 1} stroke="#a8d0ff" strokeWidth="1.4" />
            <line x1={tankX - 3} y1={tankY + 4} x2={tankX} y2={tankY + 4} stroke="rgba(255,255,255,0.35)" />
            <line x1={tankX - 3} y1={tankY + tankH / 2} x2={tankX} y2={tankY + tankH / 2} stroke="rgba(255,255,255,0.28)" />
            <text x={tankX + tankW / 2} y={tankY + tankH / 2 + 3} textAnchor="middle" fill="#e8e6e1" fontSize="9" fontFamily="var(--mono)">
              {`${Math.round((bufMs / maxBufMs) * 100)}%`}
            </text>

            {/* Outflow pipe & label */}
            <line x1={tankX + tankW + 1} y1="81" x2={tankX + tankW + 22} y2="81" stroke="#d4735e" strokeWidth="2.8" />
            <polygon points={`${tankX + tankW + 26},81 ${tankX + tankW + 19},77 ${tankX + tankW + 19},85`} fill="#d4735e" />
            <text x={tankX + tankW + 62} y="84" textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">
              {`出 ${aud.playKbps} kb/s`}
            </text>

            {/* Net deficit pill */}
            <rect x={tankX - 16} y="102" width="92" height="17" rx="4" fill="rgba(212,115,94,0.14)" stroke="rgba(212,115,94,0.45)" />
            <text x={tankX + tankW / 2} y="114" textAnchor="middle" fill="#e88974" fontSize="9.5" fontFamily="var(--mono)">
              {`净亏 ${netDeficitKbps} kb/s`}
            </text>

            {/* Divider */}
            <line x1="274" y1="14" x2="274" y2="112" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />

            {/* Right side: Linear drain countdown chart */}
            <text x={chL} y="16" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              水位线性耗尽倒计时（X 轴 0 → 0.50 s）
            </text>

            {[0, 120, 240].map((v) => {
              const yy = chB - (v / maxBufMs) * chH;
              return (
                <g key={v}>
                  <line x1={chL} y1={yy} x2={chR} y2={yy} stroke={v === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.08)'} />
                  <text x={chL - 7} y={yy + 3} textAnchor="end" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">
                    {`${v}`}
                  </text>
                </g>
              );
            })}
            <text x={chL - 31} y={chT + chH / 2 + 3} textAnchor="middle" fill="#6f6d68" fontSize="8.5" fontFamily="var(--mono)">
              ms
            </text>

            {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((t) => {
              const xx = chL + (t / maxDrainS) * chW;
              return (
                <g key={t}>
                  <line x1={xx} y1={chB} x2={xx} y2={chB + 4} stroke="rgba(255,255,255,0.28)" />
                  <text x={xx} y={chB + 15} textAnchor="middle" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">
                    {`${t.toFixed(t === 0 ? 0 : 1)}s`}
                  </text>
                </g>
              );
            })}

            {/* Area & drain line */}
            <polygon points={`${chL},${chB} ${chL},${startY} ${drainX},${chB}`} fill="url(#ch12-drain-area)" />
            <line x1={chL} y1={startY} x2={drainX} y2={chB} stroke="#eab354" strokeWidth="2.4" />
            <line x1={drainX} y1={chB} x2={chR} y2={chB} stroke="#d4735e" strokeWidth="2" strokeDasharray="4 3" />

            {/* Start dot & Drain zero dot */}
            <circle cx={chL} cy={startY} r="3.5" fill="#7ab3f8" stroke="#0b0b0c" strokeWidth="1.2" />
            {!labelRight ? (
              <line x1={drainX} y1={drainLabelY + 6} x2={drainX} y2={chB - 5} stroke="#d4735e" strokeWidth="1.1" strokeDasharray="2.5 2.5" opacity="0.75" />
            ) : null}
            <circle cx={drainX} cy={chB} r="5" fill="#d4735e" stroke="#0b0b0c" strokeWidth="1.5" />
            <text x={drainLabelX} y={drainLabelY} textAnchor={drainAnchor} fill="#f08972" fontSize="10" fontWeight="600" fontFamily="var(--mono)">
              {`${aud.drainS.toFixed(3)} s 必然断流!`}
            </text>
          </svg>
        </div>
      </div>

      {/* Lab B: 3-Tier Local Device Decode Bounds */}
      <div className="panel-box">
        <div className="mono panel-kicker">硬件下界 · 三档本地设备 Qwen3-8B 单请求 8K decode 读取下界（16.345 GB）</div>
        <div className="ch4-bar-list">
          {LOCAL_DEVICE_TIERS.map((d) => (
            <div key={d.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: d.color }}>{d.name}</strong>
                <span className="mono ch4-bar-sub">{`${d.bwGBs} GB/s · ${d.stepMs} ms/tok · ${d.note}`}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.max(4, (d.maxTps / 115) * 100)}%`, background: d.color }} /></div>
              <div className="ch4-bar-val mono"><span style={{ color: d.color }}>{`${d.maxTps.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>t/s</span></div>
            </div>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>手机内存</th>
                <th>扣 4G 系统与 4.61G q4_0 权重后</th>
                <th>可容纳的 8K 请求 / 上下文</th>
              </tr>
            </thead>
            <tbody>
              {PHONE_RAM_TABLE.map((r) => (
                <tr key={r.ram}>
                  <td className="mono"><strong>{r.ram}</strong></td>
                  <td className="mono" style={{ color: r.ok ? '#63d48c' : '#d4735e' }}>{r.remain}</td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：串行交互耗时与压缩收益阈值">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="端到端串行完成时间"
            tone="#7ab3f8"
            shapeTex={String.raw`12.8\text{ s}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{serial}} &= \frac{S_u}{B_u} + R + T_c + \frac{S_d}{B_d}
\end{aligned}`}
            summary="文件大小 ÷ 网速 = 发送时间；距离决定往返传播 R；只有远端省下的计算时间大于新增上传+传播+下载，上云才划算。"
          >
            <FormulaDetailFold title="符号逐项拆解：四个符号分别卡哪一段延迟？" tag="全链路拆解" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>S_u / B_u</code> 与 <code>S_d / B_d</code></strong>：上行/下行文件体积除以对应有效带宽（计算时务必把 MB 乘 <code>8</code> 换算成 Mbit）。</li>
                <li><strong><code>R</code>（往返传播时延 RTT）</strong>：信号在光纤与路由器之间跑一个来回的物理下限，哪怕带宽无限大也省不掉。</li>
                <li><strong><code>T_c</code></strong>：远端模型真正用于推理计算的时间；只有本地算与云端算之差盖过 <code>S_u/B_u + R + S_d/B_d</code>，上云才划算。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            既然上传字节才是最大元凶，下面判断压缩或把视觉编码搬到端侧到底是帮倒忙还是真提速。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="输入压缩净节省时间"
            tone="#52d1a0"
            shapeTex={String.raw`B^* = 800\text{ Mbit/s}`}
            tex={String.raw`\Delta T = \frac{S_u - S'_u}{B_u} - T_e`}
            summary="压缩减半省 120 Mbit 传输、花 0.15 s 编解码——当上行速率刚好等于 120 / 0.15 = 800 Mbit/s 时收益归零。"
          >
            <FormulaDetailFold title="符号逐项拆解：零收益拐点 B* 怎么快速心算？" tag="拐点公式" tone="#52d1a0" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>(S_u − S′_u) / B_u</code></strong>：压缩前后的体积差（<code>120 Mbit</code>）除以当前上行带宽 <code>B_u</code>，是省下来的传输秒数。</li>
                <li><strong><code>− T_e</code></strong>：减去本地压缩与云端解压耗掉的额外计算时间（<code>0.15 s</code>）。</li>
                <li><strong>令 <code>ΔT = 0</code></strong>：反解得临界带宽 <code>B* = 120 / 0.15 = 800 Mbit/s</code>——高于此网速直传原图反而更快。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
