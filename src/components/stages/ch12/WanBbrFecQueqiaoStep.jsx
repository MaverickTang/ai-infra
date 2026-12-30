import { useState } from 'react';
import {
  QUEQIAO_BENCHMARKS,
  calcWanLossRepair,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function WanBbrFecQueqiaoStep() {
  const [lossPct, setLossPct] = useState(14);
  const w = calcWanLossRepair({ lossPct });

  // Lab A SVG geometry: selective retransmit vs adaptive FEC (viewBox 0 0 740 144)
  const fecL = 128;
  const fecR = 708;
  const fecW = fecR - fecL;
  const maxWanS = 1.5;
  const txWan = (t) => fecL + (Math.min(t, maxWanS) / maxWanS) * fecW;
  const fecS = w.fecMs / 1000;
  const extraRounds = lossPct === 14 ? 5 : 3;
  const retxTailStart = 0.2 + extraRounds * 0.2;
  const savedMs = Math.round((w.retxP99S - fecS) * 1000);

  // Lab B SVG geometry: HTTP/2 HOL vs QUIC (viewBox 0 0 740 140)
  const holL = 128;
  const holR = 706;
  const holW = holR - holL;
  const txHol = (t) => holL + (t / 8) * holW;

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          跨地域广域网遇到 <strong>14% 随机丢包</strong>时，传统 TCP 把它误判为拥塞，速率一路砍到 <strong>0.155 Mbit/s</strong>（比真实可用带宽低 <strong>1,850×</strong>）。换用 <code>BBR</code> 直接测带宽后再补发 <strong>63 个 FEC 修复包（25.7%）</strong>，就能把 p99 重传尾巴从 <code>1.24 s</code> 压回 <strong>241 ms</strong>；而 Queqiao 实测也提醒我们，先把连接保活调优，大头差距其实是实现开销。
        </p>
        <div className="step-lead-meta">
          <span><code>BBR</code>（Bottleneck Bandwidth and Round-trip propagation time，谷歌拥塞控制算法）</span>
          <span><code>FEC</code>（Forward Error Correction，前向纠错冗余包）</span>
          <span><code>HOL / QUIC</code>（Head-of-Line Blocking 队头阻塞 / 基于 UDP 的多路复用协议 HTTP/3）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何丢包会触发传统 TCP“自我阉割”？</strong>
          <p>经典 TCP 默认“<strong>丢包 = 路由器塞车</strong>”，一看到丢包就把发送窗口减半。跨洋链路或无线电里的随机丢包其实根本不堵车，却照样触发 <code>1/√p</code> 断崖降速。更糟的是 HTTP/2 把多条流塞进同一条 TCP 连接，1 个图片包丢失就会卡住排在后面的语音流（队头阻塞 HOL）。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p><code>BBR</code> 不靠丢包猜拥塞，而是直接测真实带宽与最小 RTT；<code>FEC</code> 提前多发 25.7% 校验包，丢几个包也能本地直接还原，免去多轮 200 ms 的重传往返；<code>QUIC (HTTP/3)</code> 把图片和音频拆成独立流，音频 3 秒就先播放（省 4.0 s）。代价是多了校验包流量与接收端解码开销。</p>
        </div>
      </div>

      {/* Lab A: Loss Rate Toggle — Mathis vs BBR Retransmit vs Adaptive FEC */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理规律 · 跨地域链路 Irvine→贵阳（RTT 0.2s · 容量膝点 333 Mbit/s · 354,640 B）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${lossPct === 14 ? 'active' : ''}`} onClick={() => setLossPct(14)}>
            高随机丢包 14% (FEC +25.7%)
          </button>
          <button type="button" className={`seg-btn ${lossPct === 3.6 ? 'active' : ''}`} onClick={() => setLossPct(3.6)}>
            低随机丢包 3.6% (FEC +8.2%)
          </button>
        </div>

        <div className="vlm-kpi-grid" style={{ marginBottom: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Mathis TCP 吞吐上界</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${w.mathisMbps.toFixed(3)} Mb/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">BBR 实测有效吞吐</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${w.bbrEffMbps.toFixed(1)} Mb/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">BBR 相对 Mathis 倍率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${Math.round(w.bbrVsMathis).toLocaleString()}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">99.9% FEC 修复包</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${w.repairPkts} 包 (${w.overheadPct}%)`}</div>
          </div>
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#52d1a0' }}>串行下界预算</strong><span className="mono ch4-bar-sub">RTT 200 + 模型 30 + 发送 8.5</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(w.serialBudgetMs / 1500) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.serialBudgetMs.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#7ab3f8' }}>BBR + 自适应 FEC</strong><span className="mono ch4-bar-sub">{`冗余 ${w.overheadPct}% 免重传`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(w.fecMs / 1500) * 100}%`, background: '#7ab3f8' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.fecMs}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>逐轮选择性重传 p99</strong><span className="mono ch4-bar-sub">{`期望 ${(w.retxAvgS * 1000).toFixed(0)} ms`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (w.retxP99S * 1000 / 1500) * 100)}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.retxP99S.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>传统 TCP Mathis</strong><span className="mono ch4-bar-sub">仅发送（满条已截断）</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>{`${w.mathisTxS.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 144" width="100%" role="img" aria-label="逐轮选择性重传与自适应 FEC 单程恢复时序对比">
            <text x={fecL} y="15" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              {`丢包 ${lossPct}% · RTT = 200 ms`}
            </text>

            {/* Gridlines aligned with RTT = 0.2 s */}
            {[0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4].map((t) => {
              const xx = txWan(t);
              return (
                <g key={t}>
                  <line x1={xx} y1="26" x2={xx} y2="118" stroke={t === 0 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)'} strokeDasharray={t > 0 ? '2 3' : undefined} />
                  <text x={xx} y="133" textAnchor="middle" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">
                    {`${t.toFixed(t === 0 ? 0 : 1)}s`}
                  </text>
                </g>
              );
            })}

            {/* Top Lane: Selective Retransmit */}
            <text x={fecL - 10} y="45" textAnchor="end" fill="#eab354" fontSize="10" fontWeight="600">选择性重传</text>
            <text x={fecL - 10} y="58" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
              {`期望 ${(w.retxAvgS * 1000).toFixed(0)} ms`}
            </text>

            {/* First RTT round */}
            <rect x={txWan(0)} y="33" width={txWan(0.2) - txWan(0) - 2} height="28" rx="4" fill="rgba(122,179,248,0.22)" stroke="#7ab3f8" strokeWidth="1" />
            <text x={(txWan(0) + txWan(0.2)) / 2 - 1} y="50" textAnchor="middle" fill="#c7e0ff" fontSize="8.5" fontFamily="var(--mono)">首轮 200ms</text>

            {/* Retransmit RTT rounds */}
            {Array.from({ length: extraRounds }, (_, i) => {
              const t0 = 0.2 + i * 0.2;
              const isLate = i >= extraRounds - 2;
              const x0 = txWan(t0);
              const bw = txWan(t0 + 0.2) - x0 - 2;
              return (
                <g key={i}>
                  <rect
                    x={x0}
                    y="33"
                    width={bw}
                    height="28"
                    rx="4"
                    fill={isLate ? 'rgba(212,115,94,0.26)' : 'rgba(234,179,84,0.22)'}
                    stroke={isLate ? '#d4735e' : '#eab354'}
                    strokeWidth="1"
                  />
                  <text x={x0 + bw / 2} y="50" textAnchor="middle" fill={isLate ? '#f2a494' : '#f4cf86'} fontSize="8.5" fontFamily="var(--mono)">
                    {`重传#${i + 1}`}
                  </text>
                </g>
              );
            })}

            {/* Final 40ms tail */}
            <rect x={txWan(retxTailStart)} y="33" width={Math.max(4, txWan(w.retxP99S) - txWan(retxTailStart))} height="28" rx="3" fill="#d4735e" opacity="0.85" />
            <text x={txWan(w.retxP99S) + 6} y="50" fill="#f08972" fontSize="9.5" fontWeight="600" fontFamily="var(--mono)">
              {`p99 ${w.retxP99S.toFixed(2)} s`}
            </text>

            {/* Average marker */}
            <line x1={txWan(w.retxAvgS)} y1="27" x2={txWan(w.retxAvgS)} y2="65" stroke="#eab354" strokeWidth="1.2" strokeDasharray="3 2" />
            <text x={txWan(w.retxAvgS)} y="25" textAnchor="middle" fill="#eab354" fontSize="8" fontFamily="var(--mono)">均值</text>

            {/* Bottom Lane: Adaptive FEC */}
            <text x={fecL - 10} y="94" textAnchor="end" fill="#52d1a0" fontSize="10" fontWeight="600">自适应 FEC</text>
            <text x={fecL - 10} y="107" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
              {`+${w.repairPkts} 包 (+${w.overheadPct}%)`}
            </text>

            <rect x={txWan(0)} y="82" width={txWan(0.2) - txWan(0)} height="28" rx="4" fill="rgba(82,209,160,0.24)" stroke="#52d1a0" strokeWidth="1.2" />
            <rect x={txWan(0.2)} y="82" width={Math.max(6, txWan(fecS) - txWan(0.2))} height="28" rx="3" fill="#52d1a0" />
            <text x={(txWan(0) + txWan(0.2)) / 2} y="99" textAnchor="middle" fill="#9ff0ce" fontSize="8.5" fontFamily="var(--mono)">
              {`+FEC ${w.repairPkts}包`}
            </text>

            {/* Saved tail span */}
            <rect
              x={txWan(fecS) + 4}
              y="88"
              width={Math.max(12, txWan(w.retxP99S) - txWan(fecS) - 4)}
              height="16"
              rx="3"
              fill="rgba(82,209,160,0.06)"
              stroke="rgba(82,209,160,0.45)"
              strokeDasharray="4 3"
            />
            <text
              x={txWan(fecS) + 4 + Math.max(12, txWan(w.retxP99S) - txWan(fecS) - 4) / 2}
              y="99"
              textAnchor="middle"
              fill="#52d1a0"
              fontSize="8.8"
              fontFamily="var(--mono)"
            >
              {`省 ${savedMs} ms 尾延迟`}
            </text>
            <text x={txWan(fecS) + 6} y="79" fill="#63d48c" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              {`本地译码完成 ${w.fecMs} ms`}
            </text>
          </svg>
        </div>
      </div>

      {/* Lab B: Queqiao Real Comparison & QUIC HOL */}
      <div className="panel-box">
        <div className="mono panel-kicker">实测与阻塞 · Queqiao 固定 354,640 B 语音交替实测 & 多流队头阻塞 (HOL)</div>
        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>连接条件</th>
                <th>直接路径 p50</th>
                <th>Queqiao p50</th>
                <th>倍率</th>
                <th>归因结论</th>
              </tr>
            </thead>
            <tbody>
              {QUEQIAO_BENCHMARKS.map((q) => (
                <tr key={q.mode}>
                  <td><strong style={{ color: q.color }}>{q.mode}</strong></td>
                  <td className="mono">{`${q.directMs.toFixed(1)} ms`}</td>
                  <td className="mono">{`${q.queqiaoMs.toFixed(1)} ms`}</td>
                  <td className="mono" style={{ color: q.color }}>{q.ratio}</td>
                  <td>{q.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 140" width="100%" role="img" aria-label="HTTP/2 单流队头阻塞与 QUIC 多流独立交付对比">
            <defs>
              <pattern id="ch12-hol-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" fill="rgba(212,115,94,0.16)" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#d4735e" strokeWidth="2.4" strokeOpacity="0.65" />
              </pattern>
            </defs>

            <text x={holL} y="16" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              音频第 3 s 到齐 · 图片第 7 s 到齐 · X 轴 0 → 8 s
            </text>

            {/* Gridlines */}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => {
              const xx = txHol(t);
              const isKey = t === 3 || t === 7;
              return (
                <g key={t}>
                  <line
                    x1={xx}
                    y1="26"
                    x2={xx}
                    y2="118"
                    stroke={t === 3 ? 'rgba(82,209,160,0.42)' : t === 7 ? 'rgba(234,179,84,0.42)' : 'rgba(255,255,255,0.07)'}
                    strokeDasharray={isKey ? '3 3' : undefined}
                  />
                  <text x={xx} y="132" textAnchor="middle" fill={isKey ? '#d8d5ce' : '#8c8a85'} fontSize="9" fontFamily="var(--mono)">
                    {`${t}s`}
                  </text>
                </g>
              );
            })}

            {/* Top Lane: HTTP/2 over TCP */}
            <text x={holL - 10} y="45" textAnchor="end" fill="#d4735e" fontSize="10" fontWeight="600">HTTP/2 (TCP)</text>
            <text x={holL - 10} y="58" textAnchor="end" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">单流整体有序</text>

            <rect x={txHol(0)} y="33" width={txHol(7) - txHol(0)} height="13" rx="3" fill="rgba(234,179,84,0.28)" stroke="#eab354" strokeWidth="0.9" />
            <text x={(txHol(0) + txHol(7)) / 2} y="42.5" textAnchor="middle" fill="#f5d491" fontSize="8.2" fontFamily="var(--mono)">图片流 (7s 到齐)</text>

            <rect x={txHol(0)} y="49" width={txHol(3) - txHol(0)} height="14" rx="3" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="0.9" />
            <text x={(txHol(0) + txHol(3)) / 2} y="59" textAnchor="middle" fill="#c7e0ff" fontSize="8.2" fontFamily="var(--mono)">音频 3s 到齐</text>

            <rect x={txHol(3)} y="49" width={txHol(7) - txHol(3)} height="14" rx="3" fill="url(#ch12-hol-hatch)" stroke="#d4735e" strokeWidth="1.1" />
            <text x={(txHol(3) + txHol(7)) / 2} y="59" textAnchor="middle" fill="#ffd2c8" fontSize="8.5" fontWeight="600" fontFamily="var(--mono)">队头阻塞干等 4 s</text>

            <circle cx={txHol(7)} cy="56" r="4" fill="#d4735e" stroke="#0b0b0c" strokeWidth="1.2" />
            <text x={txHol(7) + 8} y="59" fill="#f08972" fontSize="8.8" fontFamily="var(--mono)">7s 才播</text>

            {/* Bottom Lane: QUIC (HTTP/3) */}
            <text x={holL - 10} y="95" textAnchor="end" fill="#52d1a0" fontSize="10" fontWeight="600">QUIC (HTTP/3)</text>
            <text x={holL - 10} y="108" textAnchor="end" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">多流独立交付</text>

            <rect x={txHol(0)} y="83" width={txHol(7) - txHol(0)} height="13" rx="3" fill="rgba(234,179,84,0.24)" stroke="#eab354" strokeWidth="0.9" />
            <text x={(txHol(0) + txHol(7)) / 2} y="92.5" textAnchor="middle" fill="#f5d491" fontSize="8.2" fontFamily="var(--mono)">图片流独立传 (7s 交付)</text>

            <rect x={txHol(0)} y="99" width={txHol(3) - txHol(0)} height="14" rx="3" fill="rgba(82,209,160,0.28)" stroke="#52d1a0" strokeWidth="1" />
            <text x={(txHol(0) + txHol(3)) / 2} y="109" textAnchor="middle" fill="#b7f5db" fontSize="8.2" fontFamily="var(--mono)">音频 3s 到齐</text>

            <circle cx={txHol(3)} cy="106" r="6" fill="#52d1a0" stroke="#0b0b0c" strokeWidth="1.2" />
            <text x={txHol(3)} y="109.2" textAnchor="middle" fill="#0b0b0c" fontSize="8.5" fontWeight="700">✓</text>

            <rect x={txHol(3) + 10} y="99" width={txHol(7) - txHol(3) - 10} height="14" rx="3" fill="rgba(82,209,160,0.08)" stroke="rgba(82,209,160,0.45)" strokeDasharray="4 3" />
            <text x={(txHol(3) + 10 + txHol(7)) / 2} y="109" textAnchor="middle" fill="#63d48c" fontSize="8.5" fontWeight="600" fontFamily="var(--mono)">3s 立即播放 · 省 4.0 s</text>
          </svg>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：窗口限速与 Mathis 模型">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="在途窗口限速"
            tone="#7ab3f8"
            shapeTex={String.raw`64\text{KB}/0.1\text{s}=5.1\text{ Mb/s}`}
            tex={String.raw`\begin{aligned}
B_{\mathrm{useful}} &\le \min\left(B_{\mathrm{path}},\ \frac{W}{R}\right)
\end{aligned}`}
            summary="即使物理网线有 20 Mbit/s，只要发送窗口只有 64 KB、RTT 100 ms，有效速率就被锁死在 5.1 Mbit/s！"
          >
            <FormulaDetailFold title="符号逐项拆解：W 和 R 分别是什么？" tag="符号拆解" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>W</code>（接收/拥塞窗口）</strong>：发送端在收到 ACK（确认包）前最多允许“悬在路上”未确认的数据量（<code>64 KB = 512 Kbit</code>）。</li>
                <li><strong><code>R</code>（RTT，往返时延）</strong>：数据包跑一个来回的时间（<code>0.1 s</code>）。每轮 RTT 最多送出 <code>W</code>，所以窗口限速 = <code>W / R = 5.1 Mbit/s</code>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            如果路径还伴随随机丢包，传统 TCP 会直接按 Mathis 公式把窗口砍到地板。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="Mathis 丢包吞吐上界"
            tone="#d4735e"
            shapeTex={String.raw`\propto 1/\sqrt{p}`}
            tex={String.raw`\begin{aligned}
B_{\mathrm{TCP}} &\le \frac{\mathrm{MSS}}{R} \cdot \frac{C}{\sqrt{p}}
\end{aligned}`}
            summary="前提是“丢包 = 拥塞”。一旦出现无线误码或跨洋随机丢包，就必须换 BBR 直接测带宽并按丢包率动态配 FEC。"
          >
            <FormulaDetailFold title="符号逐项拆解：MSS、R、p、C 各代表什么？" tag="符号拆解" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>MSS</code>（Maximum Segment Size，最大报文段长度）</strong>：单个 TCP 包里能装的最大载荷字节数（以太网通常约 <code>1,460 B</code>）。</li>
                <li><strong><code>R</code>（RTT，往返时延）</strong>：跨洋本例为 <code>0.2 s</code>，分母越大吞吐越低。</li>
                <li><strong><code>p</code>（随机丢包率）</strong>：每个包丢失的概率（<code>14%</code> 或 <code>3.6%</code>）；分母开平方 <code>√p</code> 惩罚丢包。</li>
                <li><strong><code>C</code>（协议经验常数）</strong>：由确认机制与丢包分布决定的无量纲系数（常取 <code>1.22</code> 或 <code>0.87</code>）。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
