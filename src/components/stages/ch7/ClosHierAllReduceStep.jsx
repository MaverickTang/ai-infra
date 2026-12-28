import { useState } from 'react';
import {
  ALLREDUCE_16GPU_SCHEMES,
  calcClosScale,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function ClosHierAllReduceStep() {
  const [radix, setRadix] = useState(64);
  const [oversub, setOversub] = useState(1);
  const [railAligned, setRailAligned] = useState(true);
  const [sharpOn, setSharpOn] = useState(false);

  const clos = calcClosScale({ radix, portGBs: 50, oversub });

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          走出单机柜后，平面大环会卡死在 1 条 50 GB/s 跨机边上（<code>7.57 ms</code>）。用<strong>多轨拓扑</strong>把同号网卡直接对齐、再配<strong>分层 AllReduce</strong> 先机内归约后 8 轨并发跨机，耗时骤降 <strong>5.83×</strong> 至 <strong>1.30 ms</strong>；开启 <strong>SHARP</strong> 还能在交换机路上顺手做加法，把跨机时间再砍一半。
        </p>
        <div className="step-lead-meta">
          <span>
            术语与符号速查：<code>V_C</code> = 跨越网络切口（割集）必须传输的总数据量，<code>B_C</code> = 该切口上所有链路的总带宽之和 · <strong>SHARP</strong>（Scalable Hierarchical Aggregation and Reduction Protocol，可扩展分层聚合并归约协议：交换机内置加法器，数据一上一下直接完成归约）· <strong>FuseLink</strong>（单卡忙时借用机内 NVLink 另一侧的闲置网卡协同发包）。
          </span>
        </div>
      </div>

      {/* Lab A: Clos Scale & Rail Alignment */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · Clos 胖树无阻塞规模 & 多轨对齐 vs 错位</div>
        <div className="sub-toolbar">
          {[32, 64, 128].map((k) => (
            <button key={k} type="button" className={`seg-btn ${radix === k ? 'active' : ''}`} onClick={() => setRadix(k)}>
              {`交换机基数 k = ${k}`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${oversub === 1 ? 'active' : ''}`} onClick={() => setOversub(1)}>
            1:1 无阻塞
          </button>
          <button type="button" className={`seg-btn ${oversub === 3 ? 'active' : ''}`} onClick={() => setOversub(3)}>
            3:1 超售 (省交换机)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">两层 Leaf-Spine 端点数</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{clos.n2Tier.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">三层胖树端点数 (k³/4)</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{clos.n3Tier.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡跨柜有效带宽</div>
            <div className="vlm-kpi-val" style={{ color: oversub > 1 ? '#d4735e' : '#63d48c' }}>
              {`${clos.effPerGpuGBs.toFixed(1)} GB/s`}
            </div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${railAligned ? 'active' : ''}`} onClick={() => setRailAligned(true)}>
            同轨对齐 (i ↔ i+8)
          </button>
          <button type="button" className={`seg-btn ${!railAligned ? 'active' : ''}`} onClick={() => setRailAligned(false)}>
            错位配对 (i ↔ i+9)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg
            viewBox="0 0 740 242"
            width="100%"
            role="img"
            aria-label="两层 Leaf-Spine Rail-Optimized 多轨拓扑与流量路径对比"
          >
            <defs>
              <marker id="ch7-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#63d48c" />
              </marker>
              <marker id="ch7-arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#52d1a0" />
              </marker>
              <marker id="ch7-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4735e" />
              </marker>
              <marker id="ch7-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f09b78" />
              </marker>
            </defs>

            {/* Top status pill */}
            <rect
              x={railAligned ? 210 : 178}
              y="6"
              width={railAligned ? 320 : 384}
              height="24"
              rx="12"
              fill={railAligned ? 'rgba(99,212,140,0.14)' : 'rgba(212,115,94,0.18)'}
              stroke={railAligned ? '#63d48c' : '#d4735e'}
              strokeWidth="1.2"
            />
            <text
              x="370"
              y="22"
              textAnchor="middle"
              fill={railAligned ? '#63d48c' : '#f09b78'}
              fontSize="10.5"
              fontWeight="600"
              fontFamily="var(--mono)"
            >
              {railAligned
                ? 'Spine 流量 = 0 MiB（同叶一跳直达）'
                : `Spine 泛洪 192 MiB（吃满 ${oversub}:1 上行割集！）`}
            </text>

            {/* Base Leaf <-> Spine 4 uplink cross-links */}
            <line x1="215" y1="118" x2="215" y2="82" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="269" y1="118" x2="471" y2="82" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="471" y1="118" x2="269" y2="82" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="525" y1="118" x2="525" y2="82" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" strokeDasharray="4 4" />

            {/* Base GPU <-> Leaf Rail-Optimized links */}
            <line x1="154" y1="194" x2="215" y2="156" stroke="rgba(122,179,248,0.28)" strokeWidth="1.4" />
            <line x1="476" y1="194" x2="269" y2="156" stroke="rgba(122,179,248,0.28)" strokeWidth="1.4" />
            <line x1="264" y1="194" x2="471" y2="156" stroke="rgba(180,151,248,0.28)" strokeWidth="1.4" />
            <line x1="586" y1="194" x2="525" y2="156" stroke="rgba(180,151,248,0.28)" strokeWidth="1.4" />

            {/* Highlighted active traffic paths */}
            {railAligned ? (
              <g>
                {/* Rail 0: GPU 0 -> Leaf 0 -> GPU 8 */}
                <path
                  d="M 154 194 L 215 156"
                  fill="none"
                  stroke="#63d48c"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-green)"
                />
                <path
                  d="M 269 156 L 476 194"
                  fill="none"
                  stroke="#63d48c"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-green)"
                />
                {/* Rail 1: GPU 1 -> Leaf 1 -> GPU 9 */}
                <path
                  d="M 264 194 L 471 156"
                  fill="none"
                  stroke="#52d1a0"
                  strokeWidth="2.8"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-teal)"
                />
                <path
                  d="M 525 156 L 586 194"
                  fill="none"
                  stroke="#52d1a0"
                  strokeWidth="2.8"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-teal)"
                />
                {/* Side legend */}
                <text x="14" y="132" fill="#63d48c" fontSize="9.2" fontFamily="var(--mono)">实线：0→Leaf 0→8</text>
                <text x="14" y="148" fill="#52d1a0" fontSize="9.2" fontFamily="var(--mono)">虚线：1→Leaf 1→9</text>
                <text x="724" y="100" textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">Spine 上行空载</text>
                <text x="724" y="114" textAnchor="end" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">0 MiB 穿过核心层</text>
              </g>
            ) : (
              <g>
                {/* Path 1: GPU 0 -> Leaf 0 -> Spine 0 -> Leaf 1 -> GPU 9 */}
                <path
                  d="M 154 194 L 215 156"
                  fill="none"
                  stroke="#d4735e"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-red)"
                />
                <path
                  d="M 215 118 L 215 82"
                  fill="none"
                  stroke="#d4735e"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-red)"
                />
                <path
                  d="M 269 82 L 471 118"
                  fill="none"
                  stroke="#d4735e"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-red)"
                />
                <path
                  d="M 525 156 L 586 194"
                  fill="none"
                  stroke="#d4735e"
                  strokeWidth="2.8"
                  markerEnd="url(#ch7-arrow-red)"
                />
                {/* Path 2: GPU 1 -> Leaf 1 -> Spine 1 -> Leaf 0 -> GPU 8 */}
                <path
                  d="M 264 194 L 471 156"
                  fill="none"
                  stroke="#f09b78"
                  strokeWidth="2.5"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-amber)"
                />
                <path
                  d="M 525 118 L 525 82"
                  fill="none"
                  stroke="#f09b78"
                  strokeWidth="2.5"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-amber)"
                />
                <path
                  d="M 471 82 L 269 118"
                  fill="none"
                  stroke="#f09b78"
                  strokeWidth="2.5"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-amber)"
                />
                <path
                  d="M 269 156 L 476 194"
                  fill="none"
                  stroke="#f09b78"
                  strokeWidth="2.5"
                  strokeDasharray="6 3"
                  markerEnd="url(#ch7-arrow-amber)"
                />
                {/* Side legend */}
                <text x="14" y="64" fill="#d4735e" fontSize="9.2" fontFamily="var(--mono)">红实线：0→L0→S0→L1→9</text>
                <text x="14" y="80" fill="#f09b78" fontSize="9.2" fontFamily="var(--mono)">橙虚线：1→L1→S1→L0→8</text>
                <text x="726" y="64" textAnchor="end" fill="#d4735e" fontSize="9.2" fontFamily="var(--mono)">跨 Spine 绕行 2 跳</text>
                <text x="726" y="80" textAnchor="end" fill="#eab354" fontSize="9" fontFamily="var(--mono)">{`割集受限 ${oversub}:1`}</text>
              </g>
            )}

            {/* Spine Switches */}
            {[
              { id: 's0', x: 160, label: 'Spine 0' },
              { id: 's1', x: 416, label: 'Spine 1' },
            ].map((sp) => (
              <g key={sp.id}>
                <rect
                  x={sp.x}
                  y="44"
                  width="164"
                  height="38"
                  rx="6"
                  fill={railAligned ? 'rgba(122,179,248,0.08)' : 'rgba(212,115,94,0.22)'}
                  stroke={railAligned ? 'rgba(122,179,248,0.4)' : '#d4735e'}
                  strokeWidth={railAligned ? '1.2' : '1.8'}
                />
                <text x={sp.x + 82} y="60" textAnchor="middle" fill={railAligned ? '#d8d5cf' : '#ffd8ce'} fontSize="11" fontWeight="600" fontFamily="var(--mono)">
                  {sp.label}
                </text>
                <text x={sp.x + 82} y="75" textAnchor="middle" fill={railAligned ? '#8c8a85' : '#f09b78'} fontSize="9.2" fontFamily="var(--mono)">
                  {railAligned ? `超售比 ${oversub}:1 · 空载` : `超售比 ${oversub}:1 · 满载`}
                </text>
              </g>
            ))}

            {/* Oversubscription badge between spines */}
            <rect
              x="338"
              y="51"
              width="64"
              height="24"
              rx="5"
              fill={oversub > 1 ? 'rgba(234,179,84,0.16)' : 'rgba(99,212,140,0.12)'}
              stroke={oversub > 1 ? '#eab354' : 'rgba(99,212,140,0.55)'}
              strokeWidth="1"
            />
            <text
              x="370"
              y="66.5"
              textAnchor="middle"
              fill={oversub > 1 ? '#eab354' : '#63d48c'}
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--mono)"
            >
              {`${oversub}:1`}
            </text>

            {/* Leaf Switches */}
            {[
              { id: 'l0', x: 160, title: 'Leaf 0 · Rail 0', sub: '直连 GPU 0 / GPU 8', tone: '#7ab3f8' },
              { id: 'l1', x: 416, title: 'Leaf 1 · Rail 1', sub: '直连 GPU 1 / GPU 9', tone: '#b497f8' },
            ].map((lf) => (
              <g key={lf.id}>
                <rect
                  x={lf.x}
                  y="118"
                  width="164"
                  height="38"
                  rx="6"
                  fill={railAligned ? 'rgba(82,209,160,0.12)' : 'rgba(255,255,255,0.04)'}
                  stroke={railAligned ? '#52d1a0' : lf.tone}
                  strokeWidth="1.4"
                />
                <text x={lf.x + 82} y="134" textAnchor="middle" fill="#f2efe9" fontSize="10.5" fontWeight="600" fontFamily="var(--mono)">
                  {lf.title}
                </text>
                <text x={lf.x + 82} y="149" textAnchor="middle" fill="#a19f9a" fontSize="9" fontFamily="var(--mono)">
                  {lf.sub}
                </text>
              </g>
            ))}

            {/* Server Nodes & GPUs */}
            <rect x="36" y="186" width="292" height="48" rx="7" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
            <text x="48" y="213" fill="#a19f9a" fontSize="10" fontWeight="600" fontFamily="var(--mono)">Node A</text>

            <rect x="108" y="194" width="92" height="32" rx="5" fill="rgba(122,179,248,0.14)" stroke="#7ab3f8" strokeWidth="1.2" />
            <text x="154" y="208" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">GPU 0</text>
            <text x="154" y="220" textAnchor="middle" fill="#7ab3f8" fontSize="8.5" fontFamily="var(--mono)">Rail 0</text>

            <rect x="218" y="194" width="92" height="32" rx="5" fill="rgba(180,151,248,0.14)" stroke="#b497f8" strokeWidth="1.2" />
            <text x="264" y="208" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">GPU 1</text>
            <text x="264" y="220" textAnchor="middle" fill="#b497f8" fontSize="8.5" fontFamily="var(--mono)">Rail 1</text>

            <text x="370" y="213" textAnchor="middle" fill={railAligned ? '#63d48c' : '#d4735e'} fontSize="9.5" fontFamily="var(--mono)">
              {railAligned ? 'i ↔ i+8' : 'i ↔ i+9'}
            </text>

            <rect x="412" y="186" width="292" height="48" rx="7" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
            <text x="692" y="213" textAnchor="end" fill="#a19f9a" fontSize="10" fontWeight="600" fontFamily="var(--mono)">Node B</text>

            <rect x="430" y="194" width="92" height="32" rx="5" fill="rgba(122,179,248,0.14)" stroke="#7ab3f8" strokeWidth="1.2" />
            <text x="476" y="208" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">GPU 8</text>
            <text x="476" y="220" textAnchor="middle" fill="#7ab3f8" fontSize="8.5" fontFamily="var(--mono)">Rail 0</text>

            <rect x="540" y="194" width="92" height="32" rx="5" fill="rgba(180,151,248,0.14)" stroke="#b497f8" strokeWidth="1.2" />
            <text x="586" y="208" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">GPU 9</text>
            <text x="586" y="220" textAnchor="middle" fill="#b497f8" fontSize="8.5" fontFamily="var(--mono)">Rail 1</text>
          </svg>
        </div>
        <div className="lens-explain">
          <strong style={{ color: railAligned ? '#63d48c' : '#d4735e' }}>
            {railAligned ? '同轨对齐：灌进 Spine 脊交换机 = 0 MiB' : '错位配对：灌进 Spine 脊交换机 = 192 MiB (100%!)'}
          </strong>
          <span>
            {railAligned
              ? '（同号网卡都在同一台叶交换机上，直接一跳横向转发，不挤核心层。）'
              : '（卡 0 在 Leaf_0、卡 9 在 Leaf_1，全部流量被迫绕道 Spine 吃满割集带宽！）'}
          </span>
        </div>
      </div>

      {/* Lab B: 16-GPU 192 MiB AllReduce Showdown */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 2×8 卡 H100 (192 MiB) AllReduce 对决 & 32 机 SHARP 开关</div>
        <div className="ch4-bar-list">
          {ALLREDUCE_16GPU_SCHEMES.map((s) => (
            <div key={s.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: s.color }}>{s.name}</strong>
                <span className="mono ch4-bar-sub">{s.detail}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(s.ms / 15.7) * 100}%`, background: s.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: s.color }}>{`${s.ms.toFixed(2)} ms`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${!sharpOn ? 'active' : ''}`} onClick={() => setSharpOn(false)}>
            32 机普通环 (62 步)
          </button>
          <button type="button" className={`seg-btn ${sharpOn ? 'active' : ''}`} onClick={() => setSharpOn(true)}>
            32 机开启 SHARP 在网归约
          </button>
        </div>
        <div className="lens-explain">
          <strong style={{ color: sharpOn ? '#63d48c' : '#eab354' }}>
            {sharpOn ? '跨机阶段耗时：0.504 ms（砍半！）' : '跨机阶段耗时：1.027 ms（传 46.5 MiB）'}
          </strong>
          <span>
            {' · 另附 FuseLink 借网技巧：单卡忙时经 NVLink 借旁边 2 张闲置网卡，跨机带宽 50 → 150 GB/s（3×）。'}
          </span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Clos 胖树规模与割集下界"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="无阻塞 Clos 胖树端点数"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{k=64 → 65,536 卡}`}
            tex={String.raw`\begin{aligned}
N_{2\text{-tier}} &= \frac{k^2}{2}, \quad N_{3\text{-tier}} = \frac{k^3}{4}
\end{aligned}`}
            summary="单台交换机端口数 k 决定整座机房的天花板：k=64 时两层能接 2,048 卡，加上 Pod 汇聚层直接跃升到 6.5 万卡无阻塞互联！"
            liveStrip={
              <span className="mono">
                {`当前 k=${radix}：两层 ${clos.n2Tier.toLocaleString()} 卡 · 三层 ${clos.n3Tier.toLocaleString()} 卡（交换机基数越大规模呈三次方增长）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：为什么两层是 k²/2、三层变成 k³/4？" tag="胖树规模" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>k（单台交换机端口基数）</div>
                  每台交换机共有 <code>k</code> 个高速端口；为保持 1:1 无阻塞对分带宽，叶交换机（Leaf）通常一半端口（<code>k/2</code>）朝下接网卡，一半（<code>k/2</code>）朝上接脊交换机（Spine）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>k²/2 与 k³/4 的乘法来源</div>
                  两层有 <code>k</code> 台 Leaf，每台接 <code>k/2</code> 卡 → <code>k²/2</code>；三层胖树分 <code>k</code> 个 Pod，每 Pod 有 <code>k/2</code> 台 Leaf × <code>k/2</code> 卡 → <code>k³/4</code>。
                </div>
              </div>
              <p>
                <strong>当前代入（k = {radix}）：</strong>
                两层 Leaf-Spine = <code>{radix}² ÷ 2 = {clos.n2Tier.toLocaleString()}</code> 端点；三层 Fat-Tree = <code>{radix}³ ÷ 4 = {clos.n3Tier.toLocaleString()}</code> 端点。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清理论端口数"
            to="算清超售比切口的时间下界"
          >
            任何算法都跨不过网络切口的总带宽。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="割集时间下界公式"
            tone="#d4735e"
            shapeTex={String.raw`3:1 \text{ 超售 → 16.7 GB/s}`}
            tex={String.raw`\begin{aligned}
T \ge T_{\mathcal{C}} &= \frac{V_{\mathcal{C}}}{B_{\mathcal{C}}}
\end{aligned}`}
            summary="48 个下行接 16 个上行（3:1 超售）时，全流量跨机柜每卡平均带宽直接从 50 GB/s 打三三折到 16.7 GB/s。"
            liveStrip={
              <span className="mono">
                {`当前超售比 ${oversub}:1 → 单卡跨柜有效带宽 ${clos.effPerGpuGBs.toFixed(1)} GB/s（物理端口 50 GB/s）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：什么是割集（Cut）与超售折损？" tag="信息下界" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>V_C（必须穿过切口的数据量）</div>
                  在拓扑图上画一刀把集群分成左右两半（如“机柜内”与“机柜外”），凡是起点在一侧、终点在另一侧的总字节数就是 <code>V_C</code>。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>B_C（切口总带宽）与 ÷</div>
                  这把刀切断的所有链路带宽总和就是 <code>B_C</code>。无论多聪明的路由算法，数据流过切口的耗时都不可能小于 <code>V_C ÷ B_C</code>。
                </div>
              </div>
              <p>
                <strong>当前代入（超售 {oversub}:1）：</strong>
                {oversub === 1
                  ? '1:1 无阻塞时上下行带宽相等，每张卡跨机柜仍享满速 50.0 GB/s。'
                  : `当 48 个下行端口共享 16 个上行端口（3:1 超售）时，跨机柜切口总带宽只剩 1/3，每卡分到 50 ÷ 3 = ${clos.effPerGpuGBs.toFixed(1)} GB/s；若全流量跨机柜，通信时间至少拉长 3 倍。`}
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
