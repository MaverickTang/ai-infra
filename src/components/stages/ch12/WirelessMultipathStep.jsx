import { useState } from 'react';
import {
  calcDualFailProb,
  calcMultipathSplit,
  calcWifiAirtime,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function WirelessMultipathStep() {
  const [halfAck, setHalfAck] = useState(false);
  const [hasCommon, setHasCommon] = useState(true);
  const [commonFailQ, setCommonFailQ] = useState(0.02);

  const wifi = calcWifiAirtime({ halfAck });
  const wifiHalf = calcWifiAirtime({ halfAck: true });
  const mp = calcMultipathSplit({ sizeMB: 30, b1Mbps: 20, b2Mbps: 10, commonMbps: 24 });
  const fail = calcDualFailProb({ q: commonFailQ, p1: 0.1, p2: 0.05 });

  // Lab A SVG: proportional 2-packet OFDM exchange (0 -> 872 us)
  const ofdmL = 148;
  const ofdmW = 556;
  const ofdmMaxUs = 872;
  const sxUs = (u) => ofdmL + (u / ofdmMaxUs) * ofdmW;
  const swUs = (u) => (u / ofdmMaxUs) * ofdmW;

  // Lab B SVG: Dual-path shared bottleneck & common endpoint failure domain
  const hasFail = commonFailQ > 0;
  const nodeStroke = hasFail ? '#d4735e' : 'rgba(255,255,255,0.28)';
  const nodeFill = hasFail ? 'rgba(212,115,94,0.12)' : 'rgba(255,255,255,0.04)';

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          最后几米无线接入藏着三个容易算漏的约束：OFDM 每次交换自带 <strong>94 μs 固定空口开销</strong>，把 ACK 数量减半就能省出 <strong>2.06 秒</strong>；双网分流一旦汇入 <code>24 Mbit/s</code> 共同出口就加不到 30；而共同端点故障 <code>q = 2%</code> 会直接抹平双网备份（总失败率从 <code>0.50%</code> 跳到 <strong>2.49%</strong>）。
        </p>
        <div className="step-lead-meta">
          <span><code>OFDM</code>（Orthogonal Frequency-Division Multiplexing，正交频分复用）</span>
          <span><code>ACK</code>（Acknowledgement，无线确认小帧）</span>
          <span><code>Failure Domain</code>（故障域：两条路径共用的单点节点或出口）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#b497f8' }}>底层原理：为何无线速率标得高，实测却跑不满？</strong>
          <p>Wi-Fi 是所有设备轮流抢占的共享空口：每发一个数据包，都要先付 <code>94 μs</code> 退避与前导固定开销，收包方还要回一个 <code>134 μs</code> 低速 ACK 确认帧。大量小包交互会把宝贵的空口时间切成碎片；更坑的是所谓“双网冗余”，只要两端共接同一台路由器或云端网关，单点故障 <code>q</code> 就会同时掐断两条路。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>空口端通过<strong>帧聚合与延迟/合并 ACK</strong>（每 2 包确认一次直接省 <code>2.06 s</code>）摊薄固定开销；多路径分流按各自带宽比例切分才能同时抵达；高可用设计必须先排查物理<strong>共同故障域</strong>——不消灭 <code>q</code>，加再多备份网卡也压不破 <code>1 − q</code> 的可用性天花板。</p>
        </div>
      </div>

      {/* Lab A: Wireless OFDM Airtime */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理规律 · 共享空口 OFDM54/6 交换开销（30,800 次数据交换）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!halfAck ? 'active' : ''}`} onClick={() => setHalfAck(false)}>
            每包即刻 ACK (13.43 s)
          </button>
          <button type="button" className={`seg-btn ${halfAck ? 'active' : ''}`} onClick={() => setHalfAck(true)}>
            ACK 数量减半 (省 2.06 s)
          </button>
        </div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>累计空口占用</strong><span className="mono ch4-bar-sub">{halfAck ? '每 2 包合并确认' : '数据 302μs + ACK 134μs'}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(wifi.totalS / 14) * 100}%`, background: halfAck ? '#52d1a0' : '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${wifi.totalS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 126" width="100%" role="img" aria-label="OFDM 94 微秒固定空口开销与 ACK 减半帧结构对比">
            <text x={ofdmL} y="15" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              2 个数据包等比例空口时轴（0 → 872 μs · Data 302 μs 含 94 μs 固定开销 · ACK 134 μs）
            </text>

            {/* Top Row: Immediate ACK per packet (2 * (302 + 134) = 872 us) */}
            <g opacity={!halfAck ? 1 : 0.45}>
              <text x={ofdmL - 10} y="38" textAnchor="end" fill="#eab354" fontSize="9.8" fontWeight="600">每包即刻 ACK</text>
              <text x={ofdmL - 10} y="51" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                {`872 μs/2包 · ${wifi.fullS.toFixed(2)} s`}
              </text>

              {/* Packet 1 */}
              <rect x={sxUs(0)} y="27" width={swUs(94) - 1} height="28" rx="3" fill="rgba(212,115,94,0.34)" stroke="#d4735e" strokeWidth="1" />
              <text x={sxUs(47)} y="39" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">固定</text>
              <text x={sxUs(47)} y="50" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">94μs</text>

              <rect x={sxUs(94)} y="27" width={swUs(208) - 1} height="28" rx="3" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="1" />
              <text x={sxUs(198)} y="44" textAnchor="middle" fill="#d0e5ff" fontSize="8.6" fontFamily="var(--mono)">Data 载荷 208 μs</text>

              <rect x={sxUs(302)} y="27" width={swUs(134) - 1} height="28" rx="3" fill="rgba(234,179,84,0.3)" stroke="#eab354" strokeWidth="1" />
              <text x={sxUs(369)} y="44" textAnchor="middle" fill="#f7da9e" fontSize="8.5" fontFamily="var(--mono)">ACK 134 μs</text>

              {/* Packet 2 */}
              <rect x={sxUs(436)} y="27" width={swUs(94) - 1} height="28" rx="3" fill="rgba(212,115,94,0.34)" stroke="#d4735e" strokeWidth="1" />
              <text x={sxUs(483)} y="39" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">固定</text>
              <text x={sxUs(483)} y="50" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">94μs</text>

              <rect x={sxUs(530)} y="27" width={swUs(208) - 1} height="28" rx="3" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="1" />
              <text x={sxUs(634)} y="44" textAnchor="middle" fill="#d0e5ff" fontSize="8.6" fontFamily="var(--mono)">Data 载荷 208 μs</text>

              <rect x={sxUs(738)} y="27" width={swUs(134)} height="28" rx="3" fill="rgba(234,179,84,0.3)" stroke="#eab354" strokeWidth="1" />
              <text x={sxUs(805)} y="44" textAnchor="middle" fill="#f7da9e" fontSize="8.5" fontFamily="var(--mono)">ACK 134 μs</text>
            </g>

            {/* Bottom Row: Half ACK (2 * 302 + 134 = 738 us, saves 134 us) */}
            <g opacity={halfAck ? 1 : 0.5}>
              <text x={ofdmL - 10} y="82" textAnchor="end" fill="#52d1a0" fontSize="9.8" fontWeight="600">ACK 减半合并</text>
              <text x={ofdmL - 10} y="95" textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                {`738 μs/2包 · ${wifiHalf.totalS.toFixed(2)} s`}
              </text>

              {/* Packet 1 (no immediate ACK) */}
              <rect x={sxUs(0)} y="71" width={swUs(94) - 1} height="28" rx="3" fill="rgba(212,115,94,0.34)" stroke="#d4735e" strokeWidth="1" />
              <text x={sxUs(47)} y="83" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">固定</text>
              <text x={sxUs(47)} y="94" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">94μs</text>

              <rect x={sxUs(94)} y="71" width={swUs(208) - 1} height="28" rx="3" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="1" />
              <text x={sxUs(198)} y="88" textAnchor="middle" fill="#d0e5ff" fontSize="8.6" fontFamily="var(--mono)">Data #1 · 208 μs</text>

              {/* Packet 2 */}
              <rect x={sxUs(302)} y="71" width={swUs(94) - 1} height="28" rx="3" fill="rgba(212,115,94,0.34)" stroke="#d4735e" strokeWidth="1" />
              <text x={sxUs(349)} y="83" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">固定</text>
              <text x={sxUs(349)} y="94" textAnchor="middle" fill="#ffd2c8" fontSize="8" fontFamily="var(--mono)">94μs</text>

              <rect x={sxUs(396)} y="71" width={swUs(208) - 1} height="28" rx="3" fill="rgba(122,179,248,0.28)" stroke="#7ab3f8" strokeWidth="1" />
              <text x={sxUs(500)} y="88" textAnchor="middle" fill="#d0e5ff" fontSize="8.6" fontFamily="var(--mono)">Data #2 · 208 μs</text>

              <rect x={sxUs(604)} y="71" width={swUs(134) - 1} height="28" rx="3" fill="rgba(82,209,160,0.28)" stroke="#52d1a0" strokeWidth="1.1" />
              <text x={sxUs(671)} y="83" textAnchor="middle" fill="#b7f5db" fontSize="8" fontFamily="var(--mono)">合并 ACK</text>
              <text x={sxUs(671)} y="94" textAnchor="middle" fill="#b7f5db" fontSize="8" fontFamily="var(--mono)">134 μs</text>

              {/* Saved 134 us block */}
              <rect x={sxUs(738)} y="71" width={swUs(134)} height="28" rx="3" fill="rgba(82,209,160,0.08)" stroke="#52d1a0" strokeWidth="1.2" strokeDasharray="4 3" />
              <text x={sxUs(805)} y="83" textAnchor="middle" fill="#63d48c" fontSize="8.2" fontWeight="600" fontFamily="var(--mono)">省 134 μs</text>
              <text x={sxUs(805)} y="94" textAnchor="middle" fill="#52d1a0" fontSize="7.8" fontFamily="var(--mono)">{`共省 ${wifiHalf.savedS.toFixed(2)} s`}</text>
            </g>

            {/* Footer axis ticks */}
            {[0, 302, 436, 738, 872].map((u) => (
              <g key={u}>
                <line x1={sxUs(u)} y1="103" x2={sxUs(u)} y2="108" stroke="rgba(255,255,255,0.28)" />
                <text x={sxUs(u)} y="119" textAnchor="middle" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                  {`${u}μs`}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Lab B: Dual-Path Split & Failure Domain */}
      <div className="panel-box">
        <div className="mono panel-kicker">拓扑瓶颈 · 双路径分流（20 + 10 Mbit/s 传 30 MB） & 共同端点故障率</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!hasCommon ? 'active' : ''}`} onClick={() => setHasCommon(false)}>
            完全独立双路 (8.0 s)
          </button>
          <button type="button" className={`seg-btn ${hasCommon ? 'active' : ''}`} onClick={() => setHasCommon(true)}>
            汇入 24 Mb/s 共同出口 (10.0 s)
          </button>
          <button type="button" className={`seg-btn ${commonFailQ === 0 ? 'active' : ''}`} onClick={() => setCommonFailQ(0)}>
            无共同故障 (q = 0%)
          </button>
          <button type="button" className={`seg-btn ${commonFailQ === 0.02 ? 'active' : ''}`} onClick={() => setCommonFailQ(0.02)}>
            共同端点 q = 2%
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最优分流比例 (快/慢)</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${mp.b1MB.toFixed(0)} / ${mp.b2MB.toFixed(0)} MB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">完成耗时（单快路 12s）</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${(hasCommon ? mp.withCommonS : mp.indepS).toFixed(1)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">仅双链路同断概率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${fail.linksOnlyPct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">计入共同端点总失败率</div>
            <div className="vlm-kpi-val" style={{ color: fail.pFailPct > 1 ? '#d4735e' : '#63d48c' }}>{`${fail.pFailPct.toFixed(2)}%`}</div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 156" width="100%" role="img" aria-label="双路径共享瓶颈与共同端点故障域拓扑图">
            <defs>
              <linearGradient id="ch12-bottleneck-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#eab354" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#d4735e" stopOpacity="0.34" />
              </linearGradient>
            </defs>

            {/* Left Common Node: Terminal */}
            <rect x="20" y="46" width="100" height="54" rx="8" fill={nodeFill} stroke={nodeStroke} strokeWidth={hasFail ? 1.8 : 1.2} />
            <text x="70" y="69" textAnchor="middle" fill="#e8e6e1" fontSize="10.5" fontWeight="600">终端设备</text>
            <text x="70" y="85" textAnchor="middle" fill={hasFail ? '#f08972' : '#8c8a85'} fontSize="8.8" fontFamily="var(--mono)">
              {hasFail ? `⚠ q = ${(commonFailQ * 100).toFixed(0)}%` : '待发 30 MB'}
            </text>

            {/* Upper Path: Path 1 (20 Mb/s, 20 MB) */}
            <path d="M120,62 C152,62 152,38 180,38 L352,38" fill="none" stroke="#7ab3f8" strokeWidth="4.2" strokeLinecap="round" opacity="0.82" />
            <rect x="182" y="23" width="168" height="30" rx="5" fill="#13161b" stroke="#7ab3f8" strokeWidth="1.1" />
            <text x="266" y="36" textAnchor="middle" fill="#b8d6fc" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              {`Path 1 · 20 Mb/s · ${mp.b1MB.toFixed(0)} MB`}
            </text>
            <text x="266" y="48" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">
              8.0 s · 单路故障 p1 = 10%
            </text>

            {/* Lower Path: Path 2 (10 Mb/s, 10 MB) */}
            <path d="M120,84 C152,84 152,108 180,108 L352,108" fill="none" stroke="#52d1a0" strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
            <rect x="182" y="93" width="168" height="30" rx="5" fill="#111615" stroke="#52d1a0" strokeWidth="1.1" />
            <text x="266" y="106" textAnchor="middle" fill="#a8eed0" fontSize="9.2" fontWeight="600" fontFamily="var(--mono)">
              {`Path 2 · 10 Mb/s · ${mp.b2MB.toFixed(0)} MB`}
            </text>
            <text x="266" y="118" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">
              8.0 s · 单路故障 p2 = 5%
            </text>

            {/* Right half: either shared bottleneck or independent paths */}
            {hasCommon ? (
              <g>
                <path d="M352,38 C382,38 386,73 414,73" fill="none" stroke="#7ab3f8" strokeWidth="3.6" opacity="0.82" />
                <path d="M352,108 C382,108 386,73 414,73" fill="none" stroke="#52d1a0" strokeWidth="2.2" opacity="0.82" />
                <circle cx="414" cy="73" r="6" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />

                <rect x="424" y="55" width="154" height="36" rx="6" fill="url(#ch12-bottleneck-grad)" stroke="#eab354" strokeWidth="1.4" />
                <text x="501" y="70" textAnchor="middle" fill="#ffe2a3" fontSize="9.4" fontWeight="600" fontFamily="var(--mono)">
                  共同出口 24 Mb/s
                </text>
                <text x="501" y="83" textAnchor="middle" fill="#f0a894" fontSize="8.4" fontFamily="var(--mono)">
                  {`拖慢 ${mp.indepS.toFixed(1)}s → ${mp.withCommonS.toFixed(1)}s`}
                </text>

                <line x1="578" y1="73" x2="602" y2="73" stroke="#d4735e" strokeWidth="3.6" />
                <polygon points="605,73 597,68 597,78" fill="#d4735e" />
              </g>
            ) : (
              <g>
                <path d="M352,38 C460,38 500,62 602,62" fill="none" stroke="#7ab3f8" strokeWidth="3.6" strokeDasharray="6 3" opacity="0.82" />
                <path d="M352,108 C460,108 500,84 602,84" fill="none" stroke="#52d1a0" strokeWidth="2.2" strokeDasharray="6 3" opacity="0.82" />
                <rect x="422" y="58" width="148" height="30" rx="5" fill="rgba(82,209,160,0.1)" stroke="rgba(82,209,160,0.5)" strokeDasharray="4 3" />
                <text x="496" y="71" textAnchor="middle" fill="#8ae8c2" fontSize="9.1" fontWeight="600" fontFamily="var(--mono)">
                  无共享出口 · 独立直达
                </text>
                <text x="496" y="83" textAnchor="middle" fill="#63d48c" fontSize="8.3" fontFamily="var(--mono)">
                  {`合计 30 Mb/s · ${mp.indepS.toFixed(1)} s`}
                </text>
              </g>
            )}

            {/* Right Common Node: Cloud Endpoint */}
            <rect x="606" y="46" width="114" height="54" rx="8" fill={nodeFill} stroke={nodeStroke} strokeWidth={hasFail ? 1.8 : 1.2} />
            <text x="663" y="69" textAnchor="middle" fill="#e8e6e1" fontSize="10.5" fontWeight="600">云端入口</text>
            <text x="663" y="85" textAnchor="middle" fill={hasFail ? '#f08972' : '#63d48c'} fontSize="8.9" fontWeight="600" fontFamily="var(--mono)">
              {`总失败 ${fail.pFailPct.toFixed(2)}%`}
            </text>

            {/* Bottom Warning / Status Bar */}
            <rect
              x="20"
              y="131"
              width="700"
              height="19"
              rx="4"
              fill={hasFail ? 'rgba(212,115,94,0.13)' : 'rgba(82,209,160,0.09)'}
              stroke={hasFail ? 'rgba(212,115,94,0.42)' : 'rgba(82,209,160,0.35)'}
            />
            <text
              x="370"
              y="144"
              textAnchor="middle"
              fill={hasFail ? '#f2a494' : '#8ae8c2'}
              fontSize="9.2"
              fontFamily="var(--mono)"
            >
              {hasFail
                ? `单点故障 q = ${(commonFailQ * 100).toFixed(0)}% → 总失败率 ${fail.pFailPct.toFixed(2)}%（双链路同断仅 ${fail.linksOnlyPct.toFixed(2)}%，共同端点抹平双网备份）`
                : `无共同端点单点故障（q = 0%）→ 仅双链路同断时失败，总失败率 ${fail.pFailPct.toFixed(2)}%`}
            </text>
          </svg>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：双路分流与共同故障域">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="双路径最优分流"
            tone="#7ab3f8"
            shapeTex={String.raw`x = B_1 / (B_1 + B_2)`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{split}} &= \max\left(\frac{xS}{B_1},\ \frac{(1-x)S}{B_2}\right)
\end{aligned}`}
            summary="让两路同时传完最省时（20 MB / 10 MB 各 8 秒），但若有共同出口则必须再取 max(8s, S/B_common)！"
          >
            <FormulaDetailFold title="符号逐项拆解：为何两条路必须按带宽比例切分？" tag="负载均衡" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>xS / B_1</code> 与 <code>(1 − x)S / B_2</code></strong>：总数据量 <code>S = 30 MB</code> 按比例 <code>x</code> 和 <code>1 − x</code> 分给两条路，各自除以带宽得传输时间。</li>
                <li><strong><code>max(·)</code> 与最优切分</strong>：总耗时由慢路决定；令两路相等解出 <code>x = B_1 / (B_1 + B_2) = 2/3</code>（即 <code>20 MB / 10 MB</code> 各跑 <code>8.0 s</code>）。</li>
                <li><strong>共同瓶颈</strong>：若双路下游汇进 <code>24 Mbit/s</code> 共同出口，必须再与 <code>S / B_common = 10.0 s</code> 取最大值。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            如果为了高可用改用双路复制，还必须把单点故障的共同端点加进概率式里。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="复制备份的总体失败率"
            tone="#d4735e"
            shapeTex={String.raw`2.49\%`}
            tex={String.raw`p_{\mathrm{fail}} = q + (1 - q)p_1 p_2`}
            summary="哪怕两条无线接入永不出错（p1=p2=0），只要共同端点故障率 q=2%，整体可用性还是卡死在 98%！"
          >
            <FormulaDetailFold title="符号逐项拆解：q 为何是双网备份的硬天花板？" tag="故障域" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>q</code>（共同端点故障率）</strong>：两端共用的路由器、基站或机房入口挂掉的概率——只要它挂（<code>2%</code>），双路瞬间同时断链。</li>
                <li><strong><code>(1 − q) · p_1 · p_2</code></strong>：只有共同端点正常（<code>98%</code>）时，才需要两条独立链路 <code>p_1 = 10%</code>、<code>p_2 = 5%</code> <strong>同时</strong>断掉才会失败（<code>0.98 × 0.005 = 0.49%</code>）。</li>
                <li><strong>两者相加</strong>：<code>2.00% + 0.49% = 2.49%</code>，比独立双路（<code>0.50%</code>）恶化近 5 倍！</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
