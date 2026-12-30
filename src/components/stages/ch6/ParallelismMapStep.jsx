import { useState } from 'react';
import {
  SIX_PARALLELISMS,
  calcQwen235bTp,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function ParallelismMapStep() {
  const [parId, setParId] = useState('TP');
  const [tp, setTp] = useState(8);
  const [phase, setPhase] = useState('decode');

  const par = SIX_PARALLELISMS.find((p) => p.id === parId) || SIX_PARALLELISMS[1];
  const qwen = calcQwen235bTp(tp);

  const ringLevel = parId === 'DP' || parId === 'PP' ? 'outer' : parId === 'CP' || parId === 'EP' ? 'mid' : 'inner';
  const gpuColors = ['#7ab3f8', '#52d1a0', '#eab354', '#b497f8'];

  // Lab B fixed 0..100 GB scale bar geometry
  const barX0 = 16;
  const barW = 472;
  const scaleMaxGB = 100;
  const gbToPx = (gb) => Math.max(0, Math.min(barW, (gb / scaleMaxGB) * barW));
  const limit80X = barX0 + gbToPx(80);
  const isOverflow = qwen.singleTotalGB > scaleMaxGB;
  const wPx = isOverflow ? barW - 28 : gbToPx(qwen.weightPerCardGB);
  const kvPx = isOverflow ? 0 : gbToPx(qwen.kvPerCardGB);
  const wsPx = isOverflow ? 0 : gbToPx(2.15);

  const kvHeadOwners = tp === 1
    ? ['G0', 'G0', 'G0', 'G0']
    : tp === 2
      ? ['G0', 'G0', 'G1', 'G1']
      : tp === 4
        ? ['G0', 'G1', 'G2', 'G3']
        : ['G0,G4', 'G1,G5', 'G2,G6', 'G3,G7'];

  const commTitles = {
    DP: '推理零通信 / 反向梯度同步',
    TP: 'AllReduce · 每层 2 次',
    SP: 'RS + AG · 流量不变',
    CP: 'Ring KV · 顺时针环传',
    PP: 'P2P 激活 · 相邻单向',
    EP: 'All-to-All · 4 卡交叉派件',
  };

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          Qwen3-235B 权重高达 <strong>470.2 GB</strong>，单张 80 GB 的 H100 差 6 倍都装不下；6 种并行只是按不同维度下刀、像俄罗斯套娃（<strong>Nested BSP</strong>）一样由内向外嵌套，同时要小心 <strong>KV 头复制陷阱</strong>（只有 4 个 KV 头拆给 8 卡时，每卡仍得存 <strong>1/4</strong> 而非 1/8）。
        </p>
        <div className="step-lead-meta">
          <span>
            四大集合通信原语直觉：<strong>AllReduce</strong>（全归约：大家交数求和后每人拿完整总和）· <strong>ReduceScatter</strong>（归约散播：求和后每人只领自己的 <code>1/n</code> 分片）· <strong>AllGather</strong>（全收集：每人亮出分片拼回完整一份）· <strong>All-to-All</strong>（全交换：按目的地分拣派件，MoE 路由专用）。
          </span>
        </div>
      </div>

      {/* Lab A: 6 Parallelisms */}
      <div className="panel-box">
        <div className="mono panel-kicker">切分全景 · 六大并行策略切片图解（Nested BSP 由内向外嵌套）</div>
        <div className="sub-toolbar">
          {SIX_PARALLELISMS.map((p) => (
            <button key={p.id} type="button" className={`seg-btn ${parId === p.id ? 'active' : ''}`} onClick={() => setParId(p.id)}>
              {`${p.id}`}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 226"
            role="img"
            aria-label={`六大并行策略拓扑联动图：当前选中 ${par.name}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <defs>
              <marker id="ch6p-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={par.color} />
              </marker>
              <marker id="ch6p-arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#8c8a85" />
              </marker>
            </defs>

            {/* Panel backgrounds */}
            <rect x="12" y="10" width="214" height="206" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <rect x="242" y="10" width="244" height="206" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <rect x="502" y="10" width="226" height="206" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />

            {/* Left Panel: Nested BSP concentric domains */}
            <text x="119" y="27" textAnchor="middle" fill="#a19f9a" fontSize="10.5" fontFamily="var(--mono)">
              Nested BSP 同心嵌套环
            </text>

            <rect
              x="22" y="38" width="194" height="166" rx="10"
              fill={ringLevel === 'outer' ? `${par.color}1e` : 'rgba(255,255,255,0.02)'}
              stroke={ringLevel === 'outer' ? par.color : 'rgba(255,255,255,0.16)'}
              strokeWidth={ringLevel === 'outer' ? 2.2 : 1}
            />
            <text x="119" y="55" textAnchor="middle" fill={ringLevel === 'outer' ? par.color : '#8c8a85'} fontSize="9.5" fontWeight={ringLevel === 'outer' ? '600' : '400'}>
              外环 DP / PP（跨节点）
            </text>
            <text x="119" y="198" textAnchor="middle" fill={ringLevel === 'outer' ? '#f2efe9' : '#6c6a66'} fontSize="8.2" fontFamily="var(--mono)">
              跨机低频通信 · 域外扩展
            </text>

            <rect
              x="40" y="66" width="158" height="118" rx="9"
              fill={ringLevel === 'mid' ? `${par.color}20` : 'rgba(255,255,255,0.02)'}
              stroke={ringLevel === 'mid' ? par.color : 'rgba(255,255,255,0.16)'}
              strokeWidth={ringLevel === 'mid' ? 2.2 : 1}
            />
            <text x="119" y="83" textAnchor="middle" fill={ringLevel === 'mid' ? par.color : '#8c8a85'} fontSize="9.2" fontWeight={ringLevel === 'mid' ? '600' : '400'}>
              中环 CP / EP（跨机/超节点）
            </text>
            <text x="119" y="177" textAnchor="middle" fill={ringLevel === 'mid' ? '#f2efe9' : '#6c6a66'} fontSize="8" fontFamily="var(--mono)">
              Scale-up 高速互联域
            </text>

            <rect
              x="60" y="96" width="118" height="68" rx="8"
              fill={ringLevel === 'inner' ? `${par.color}26` : 'rgba(255,255,255,0.025)'}
              stroke={ringLevel === 'inner' ? par.color : 'rgba(255,255,255,0.18)'}
              strokeWidth={ringLevel === 'inner' ? 2.2 : 1}
            />
            <text x="119" y="122" textAnchor="middle" fill={ringLevel === 'inner' ? par.color : '#8c8a85'} fontSize="9.5" fontWeight={ringLevel === 'inner' ? '600' : '400'}>
              内环 TP / SP
            </text>
            <text x="119" y="138" textAnchor="middle" fill={ringLevel === 'inner' ? '#f2efe9' : '#6c6a66'} fontSize="8.4" fontFamily="var(--mono)">
              单机 NVLink
            </text>
            <text x="119" y="154" textAnchor="middle" fill={ringLevel === 'inner' ? par.color : '#6c6a66'} fontSize="7.6" fontFamily="var(--mono)">
              {ringLevel === 'inner' ? `当前：${parId}` : '高带宽极低延迟'}
            </text>

            {/* Middle Panel: Tensor / Layer Slicing */}
            <text x="364" y="27" textAnchor="middle" fill="#a19f9a" fontSize="10.5" fontFamily="var(--mono)">
              {`张量/层切分 · ${parId}`}
            </text>

            {parId === 'DP' && (
              <g>
                <text x="292" y="50" textAnchor="middle" fill="#6c6a66" fontSize="8.5" fontFamily="var(--mono)">Batch 行</text>
                <text x="362" y="50" textAnchor="middle" fill="#6c6a66" fontSize="8.5" fontFamily="var(--mono)">独立完整副本</text>
                <text x="444" y="50" textAnchor="middle" fill="#6c6a66" fontSize="8.5" fontFamily="var(--mono)">设备</text>
                {[0, 1, 2, 3].map((i) => (
                  <g key={`dp-row-${i}`}>
                    <rect x="256" y={59 + i * 31} width="72" height="22" rx="3" fill={`${gpuColors[i]}22`} stroke={gpuColors[i]} strokeWidth="1.2" />
                    <text x="292" y={73 + i * 31} textAnchor="middle" fill={gpuColors[i]} fontSize="9" fontFamily="var(--mono)">{`Batch ${i}`}</text>
                    <line x1="329" y1={70 + i * 31} x2="342" y2={70 + i * 31} stroke={gpuColors[i]} strokeWidth="1.2" markerEnd="url(#ch6p-arr)" />
                    <rect x="345" y={59 + i * 31} width="54" height="22" rx="3" fill="#17171a" stroke="rgba(255,255,255,0.22)" />
                    <text x="372" y={73 + i * 31} textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">完整 W</text>
                    <rect x="410" y={59 + i * 31} width="60" height="22" rx="3" fill="rgba(99,212,140,0.14)" stroke="#63d48c" strokeWidth="1" />
                    <text x="440" y={73 + i * 31} textAnchor="middle" fill="#63d48c" fontSize="9" fontFamily="var(--mono)">{`GPU${i}`}</text>
                  </g>
                ))}
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">每卡存完整模型 · 数据切 4 份并行跑</text>
              </g>
            )}

            {parId === 'TP' && (
              <g>
                <rect x="292" y="42" width="144" height="18" rx="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" />
                <text x="364" y="54" textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="var(--mono)">输入 X [M×K] 广播</text>
                <text x="364" y="75" textAnchor="middle" fill="#d4735e" fontSize="8.5" fontFamily="var(--mono)">权重 W [K×N] 竖切 4 块</text>
                {[0, 1, 2, 3].map((i) => {
                  const rx = 266 + i * 51;
                  return (
                    <g key={`tp-col-${i}`}>
                      <line x1={rx + 21} y1="60" x2={rx + 21} y2="81" stroke="#8c8a85" strokeWidth="1" markerEnd="url(#ch6p-arr-muted)" />
                      <rect x={rx} y="83" width="42" height="58" rx="3" fill={`${par.color}22`} stroke={par.color} strokeWidth="1.3" />
                      <text x={rx + 21} y="109" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">{`W${i}`}</text>
                      <text x={rx + 21} y="128" textAnchor="middle" fill={par.color} fontSize="8" fontFamily="var(--mono)">{`G${i}`}</text>
                      <line x1={rx + 21} y1="142" x2="364" y2="163" stroke={par.color} strokeWidth="1.3" markerEnd="url(#ch6p-arr)" />
                    </g>
                  );
                })}
                <circle cx="364" cy="173" r="11" fill={`${par.color}2b`} stroke={par.color} strokeWidth="1.5" />
                <text x="364" y="177" textAnchor="middle" fill="#f2efe9" fontSize="11" fontWeight="700">Σ</text>
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">各卡算部分和 → 归约合并出完整 Y</text>
              </g>
            )}

            {parId === 'SP' && (
              <g>
                <text x="364" y="50" textAnchor="middle" fill="#eab354" fontSize="8.8" fontFamily="var(--mono)">序列长 S 按段切 4 份（每份 S/4）</text>
                {[0, 1, 2, 3].map((i) => {
                  const rx = 258 + i * 54;
                  return (
                    <g key={`sp-seg-${i}`}>
                      <rect x={rx} y="62" width="48" height="32" rx="3" fill={`${gpuColors[i]}24`} stroke={gpuColors[i]} strokeWidth="1.2" />
                      <text x={rx + 24} y="82" textAnchor="middle" fill={gpuColors[i]} fontSize="9.2" fontFamily="var(--mono)">{`S/4`}</text>
                      <line x1={rx + 24} y1="95" x2={rx + 24} y2="112" stroke={par.color} strokeWidth="1.2" markerEnd="url(#ch6p-arr)" />
                      <rect x={rx} y="114" width="48" height="46" rx="3" fill={`${par.color}1e`} stroke={par.color} strokeWidth="1.2" />
                      <text x={rx + 24} y="132" textAnchor="middle" fill="#f2efe9" fontSize="8.4" fontFamily="var(--mono)">LN</text>
                      <text x={rx + 24} y="147" textAnchor="middle" fill="#a19f9a" fontSize="7.6">残差</text>
                      <text x={rx + 24} y="175" textAnchor="middle" fill={gpuColors[i]} fontSize="8.5" fontFamily="var(--mono)">{`GPU${i}`}</text>
                    </g>
                  );
                })}
                <line x1="258" y1="185" x2="470" y2="185" stroke="rgba(255,255,255,0.16)" strokeDasharray="3 3" />
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">非矩阵激活各存 1/4 · 省下 75% 显存</text>
              </g>
            )}

            {parId === 'CP' && (
              <g>
                <text x="364" y="50" textAnchor="middle" fill="#7ab3f8" fontSize="8.8" fontFamily="var(--mono)">超长上下文 S 切块 · 环状传 KV</text>
                {[0, 1, 2, 3].map((i) => {
                  const rx = 258 + i * 54;
                  return (
                    <g key={`cp-blk-${i}`}>
                      <rect x={rx} y="66" width="46" height="46" rx="4" fill={`${gpuColors[i]}24`} stroke={gpuColors[i]} strokeWidth="1.3" />
                      <text x={rx + 23} y="87" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontWeight="600" fontFamily="var(--mono)">{`Q${i}`}</text>
                      <text x={rx + 23} y="102" textAnchor="middle" fill={gpuColors[i]} fontSize="8" fontFamily="var(--mono)">{`KV${i}`}</text>
                      <text x={rx + 23} y="128" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">{`G${i}`}</text>
                    </g>
                  );
                })}
                <line x1="305" y1="89" x2="311" y2="89" stroke={par.color} strokeWidth="1.4" markerEnd="url(#ch6p-arr)" />
                <line x1="359" y1="89" x2="365" y2="89" stroke={par.color} strokeWidth="1.4" markerEnd="url(#ch6p-arr)" />
                <line x1="413" y1="89" x2="419" y2="89" stroke={par.color} strokeWidth="1.4" markerEnd="url(#ch6p-arr)" />
                <path d="M 443 136 Q 443 166 364 166 Q 281 166 281 136" fill="none" stroke={par.color} strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#ch6p-arr)" />
                <rect x="330" y="156" width="68" height="19" rx="9" fill="#0f0f11" stroke={par.color} strokeWidth="1" />
                <text x="364" y="169" textAnchor="middle" fill={par.color} fontSize="8.2" fontFamily="var(--mono)">Ring KV 传递</text>
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">Q 留在本地 · KV 块顺时针接力算完</text>
              </g>
            )}

            {parId === 'PP' && (
              <g>
                <text x="364" y="50" textAnchor="middle" fill="#b497f8" fontSize="8.8" fontFamily="var(--mono)">模型 L 层纵向切 4 段串行接力</text>
                {[0, 1, 2, 3].map((i) => {
                  const rx = 258 + i * 55;
                  const ry = 66 + i * 16;
                  return (
                    <g key={`pp-stg-${i}`}>
                      <rect x={rx} y={ry} width="45" height="54" rx="4" fill={`${par.color}24`} stroke={par.color} strokeWidth="1.3" />
                      <text x={rx + 22.5} y={ry + 24} textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="600" fontFamily="var(--mono)">{`L${i}`}</text>
                      <text x={rx + 22.5} y={ry + 42} textAnchor="middle" fill={par.color} fontSize="8.2" fontFamily="var(--mono)">{`G${i}`}</text>
                      {i < 3 && (
                        <path
                          d={`M ${rx + 46} ${ry + 28} L ${rx + 54} ${ry + 42}`}
                          fill="none"
                          stroke={par.color}
                          strokeWidth="1.6"
                          markerEnd="url(#ch6p-arr)"
                        />
                      )}
                    </g>
                  );
                })}
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">只传相邻层激活 · 通信最省但有气泡</text>
              </g>
            )}

            {parId === 'EP' && (
              <g>
                <rect x="319" y="38" width="90" height="19" rx="9" fill={`${par.color}20`} stroke={par.color} strokeWidth="1.2" />
                <text x="364" y="51" textAnchor="middle" fill="#f2efe9" fontSize="8.6" fontFamily="var(--mono)">Router 路由分拣</text>
                {[0, 1, 2, 3].map((p) => {
                  const qx = 258 + p * 54;
                  return (
                    <g key={`ep-part-${p}`}>
                      <line x1="364" y1="58" x2={qx + 23} y2="83" stroke={gpuColors[p]} strokeWidth="1.2" markerEnd="url(#ch6p-arr)" />
                      <rect x={qx - 2} y="84" width="50" height="78" rx="4" fill={`${gpuColors[p]}12`} stroke={gpuColors[p]} strokeWidth="1.1" />
                      {Array.from({ length: 32 }).map((_, idx) => {
                        const col = idx % 4;
                        const row = Math.floor(idx / 4);
                        return (
                          <rect
                            key={`ep-${p}-${idx}`}
                            x={qx + 3 + col * 10.5}
                            y={89 + row * 8.5}
                            width="8"
                            height="6"
                            rx="1"
                            fill={idx % 5 === 0 ? gpuColors[p] : 'rgba(255,255,255,0.16)'}
                          />
                        );
                      })}
                      <text x={qx + 23} y="176" textAnchor="middle" fill={gpuColors[p]} fontSize="8.2" fontFamily="var(--mono)">{`G${p}·32个`}</text>
                    </g>
                  );
                })}
                <text x="364" y="200" textAnchor="middle" fill="#a19f9a" fontSize="8.6">128 专家均分 4 卡 · 稀疏权重摊薄</text>
              </g>
            )}

            {/* Right Panel: 4-GPU Collective Primitive */}
            <text x="615" y="27" textAnchor="middle" fill="#a19f9a" fontSize="10" fontFamily="var(--mono)">
              {commTitles[parId]}
            </text>

            {parId === 'TP' && (
              <g>
                {[
                  { x: 545, y: 74, l: 'G0' },
                  { x: 685, y: 74, l: 'G1' },
                  { x: 545, y: 156, l: 'G2' },
                  { x: 685, y: 156, l: 'G3' },
                ].map((g) => (
                  <g key={`tp-comm-${g.l}`}>
                    <line x1={g.x} y1={g.y} x2="615" y2="115" stroke={par.color} strokeWidth="1.6" strokeDasharray="3 2" />
                    <circle cx={g.x} cy={g.y} r="17" fill="#17171a" stroke={par.color} strokeWidth="1.6" />
                    <text x={g.x} y={g.y + 4} textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">{g.l}</text>
                  </g>
                ))}
                <circle cx="615" cy="115" r="20" fill={`${par.color}2b`} stroke={par.color} strokeWidth="2" />
                <text x="615" y="113" textAnchor="middle" fill="#f2efe9" fontSize="10" fontWeight="700">Σ</text>
                <text x="615" y="125" textAnchor="middle" fill={par.color} fontSize="7" fontFamily="var(--mono)">AR</text>
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">汇聚求和 → 广播回全员 (×2/层)</text>
              </g>
            )}

            {parId === 'SP' && (
              <g>
                <text x="580" y="50" textAnchor="middle" fill={par.color} fontSize="8.2" fontFamily="var(--mono)">① RS 归约散播</text>
                <text x="668" y="50" textAnchor="middle" fill="#7ab3f8" fontSize="8.2" fontFamily="var(--mono)">② AG 全收集</text>
                {[0, 1, 2, 3].map((i) => {
                  const gy = 66 + i * 31;
                  return (
                    <g key={`sp-comm-${i}`}>
                      <circle cx="534" cy={gy} r="12" fill="#17171a" stroke={gpuColors[i]} strokeWidth="1.4" />
                      <text x="534" y={gy + 3.5} textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">{`G${i}`}</text>
                      <line x1="547" y1={gy} x2="603" y2={gy} stroke={par.color} strokeWidth="1.3" markerEnd="url(#ch6p-arr)" />
                      <rect x="606" y={gy - 9} width="26" height="18" rx="3" fill={`${par.color}28`} stroke={par.color} strokeWidth="1.1" />
                      <text x="619" y={gy + 3} textAnchor="middle" fill="#f2efe9" fontSize="7.4" fontFamily="var(--mono)">1/4</text>
                      <line x1="634" y1={gy} x2="674" y2={gy} stroke="#7ab3f8" strokeWidth="1.3" markerEnd="url(#ch6p-arr)" />
                      <rect x="678" y={gy - 9} width="36" height="18" rx="3" fill="rgba(122,179,248,0.18)" stroke="#7ab3f8" strokeWidth="1.1" />
                      <text x="696" y={gy + 3} textAnchor="middle" fill="#f2efe9" fontSize="7.4" fontFamily="var(--mono)">完整</text>
                    </g>
                  );
                })}
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">RS + AG 字节数严格等于 AllReduce</text>
              </g>
            )}

            {parId === 'EP' && (
              <g>
                <text x="540" y="50" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">源卡</text>
                <text x="690" y="50" textAnchor="middle" fill="#8c8a85" fontSize="8.2" fontFamily="var(--mono)">目标专家</text>
                {[0, 1, 2, 3].map((i) => (
                  [0, 1, 2, 3].map((j) => (
                    <path
                      key={`a2a-${i}-${j}`}
                      d={`M 556 ${66 + i * 31} C 600 ${66 + i * 31}, 630 ${66 + j * 31}, 674 ${66 + j * 31}`}
                      fill="none"
                      stroke={gpuColors[j]}
                      strokeWidth={i === j ? 1.5 : 1}
                      strokeOpacity={i === j ? 0.85 : 0.45}
                    />
                  ))
                ))}
                {[0, 1, 2, 3].map((i) => (
                  <g key={`ep-nodes-${i}`}>
                    <circle cx="540" cy={66 + i * 31} r="12" fill="#17171a" stroke={gpuColors[i]} strokeWidth="1.4" />
                    <text x="540" y={69.5 + i * 31} textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">{`G${i}`}</text>
                    <circle cx="690" cy={66 + i * 31} r="12" fill={`${gpuColors[i]}24`} stroke={gpuColors[i]} strokeWidth="1.4" />
                    <text x="690" y={69.5 + i * 31} textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">{`E${i}`}</text>
                  </g>
                ))}
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">4×4 交叉派件，算完再回收</text>
              </g>
            )}

            {parId === 'CP' && (
              <g>
                <circle cx="615" cy="112" r="50" fill="none" stroke={`${par.color}55`} strokeWidth="1.6" strokeDasharray="4 3" />
                {[
                  { x: 615, y: 62, l: 'G0', kv: 'KV0' },
                  { x: 665, y: 112, l: 'G1', kv: 'KV1' },
                  { x: 615, y: 162, l: 'G2', kv: 'KV2' },
                  { x: 565, y: 112, l: 'G3', kv: 'KV3' },
                ].map((g) => (
                  <g key={`cp-ring-${g.l}`}>
                    <circle cx={g.x} cy={g.y} r="16" fill="#17171a" stroke={par.color} strokeWidth="1.6" />
                    <text x={g.x} y={g.y + 4} textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="var(--mono)">{g.l}</text>
                  </g>
                ))}
                <path d="M 633 65 A 50 50 0 0 1 662 94" fill="none" stroke={par.color} strokeWidth="2.1" markerEnd="url(#ch6p-arr)" />
                <path d="M 662 130 A 50 50 0 0 1 633 159" fill="none" stroke={par.color} strokeWidth="2.1" markerEnd="url(#ch6p-arr)" />
                <path d="M 597 159 A 50 50 0 0 1 568 130" fill="none" stroke={par.color} strokeWidth="2.1" markerEnd="url(#ch6p-arr)" />
                <path d="M 568 94 A 50 50 0 0 1 597 65" fill="none" stroke={par.color} strokeWidth="2.1" markerEnd="url(#ch6p-arr)" />
                <text x="615" y="116" textAnchor="middle" fill={par.color} fontSize="8.8" fontFamily="var(--mono)">KV 环传</text>
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">顺时针传递 KV · 与计算重叠</text>
              </g>
            )}

            {parId === 'PP' && (
              <g>
                {[0, 1, 2, 3].map((i) => {
                  const gx = 533 + i * 54;
                  return (
                    <g key={`pp-comm-${i}`}>
                      <circle cx={gx} cy="108" r="15" fill="#17171a" stroke={par.color} strokeWidth="1.6" />
                      <text x={gx} y="112" textAnchor="middle" fill="#f2efe9" fontSize="9.2" fontFamily="var(--mono)">{`G${i}`}</text>
                      {i < 3 && (
                        <line x1={gx + 16} y1="108" x2={gx + 36} y2="108" stroke={par.color} strokeWidth="2.1" markerEnd="url(#ch6p-arr)" />
                      )}
                    </g>
                  );
                })}
                <rect x="562" y="138" width="106" height="22" rx="11" fill={`${par.color}1a`} stroke={`${par.color}66`} />
                <text x="615" y="152" textAnchor="middle" fill={par.color} fontSize="8.4" fontFamily="var(--mono)">P2P 单向激活流</text>
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">G0→G1→G2→G3 仅发给下一站</text>
              </g>
            )}

            {parId === 'DP' && (
              <g>
                {[0, 1, 2, 3].map((i) => {
                  const gx = 533 + i * 54;
                  return (
                    <g key={`dp-comm-${i}`}>
                      <circle cx={gx} cy="86" r="16" fill="#17171a" stroke={gpuColors[i]} strokeWidth="1.5" />
                      <text x={gx} y="90" textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="var(--mono)">{`G${i}`}</text>
                      <rect x={gx - 20} y="110" width="40" height="17" rx="8" fill="rgba(99,212,140,0.14)" stroke="#63d48c" strokeWidth="0.9" />
                      <text x={gx} y="122" textAnchor="middle" fill="#63d48c" fontSize="7.4" fontFamily="var(--mono)">独立</text>
                    </g>
                  );
                })}
                <line x1="533" y1="154" x2="695" y2="154" stroke="#63d48c" strokeWidth="1.4" strokeDasharray="4 3" />
                <rect x="556" y="145" width="118" height="19" rx="9" fill="#0f0f11" stroke="rgba(99,212,140,0.5)" />
                <text x="615" y="158" textAnchor="middle" fill="#63d48c" fontSize="8" fontFamily="var(--mono)">训练反向才同步梯度</text>
                <text x="615" y="198" textAnchor="middle" fill="#a19f9a" fontSize="8.3">推理完全零通信 · 单卡坏隔离</text>
              </g>
            )}
          </svg>
        </div>

        <div className="three-pass-strip">
          <div className="pass-box" style={{ borderColor: par.color }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: par.color }}>策略与切分维度</span>
            <strong>{par.name}</strong>
            <span className="pass-sub">{par.slice}</span>
          </div>
          <div className="pass-box">
            <span className="mono" style={{ fontSize: '0.72rem', color: '#eab354' }}>核心集合通信原语</span>
            <strong style={{ fontSize: '0.84rem' }}>{par.comm}</strong>
            <span className="pass-sub">{par.ring}</span>
          </div>
          <div className="pass-box">
            <span className="mono" style={{ fontSize: '0.72rem', color: '#52d1a0' }}>工程定位</span>
            <span className="pass-sub" style={{ fontSize: '0.8rem', color: 'var(--ink)' }}>{par.note}</span>
          </div>
        </div>
      </div>

      {/* Lab B: Qwen3-235B TP8 & KV Head Replication */}
      <div className="panel-box">
        <div className="mono panel-kicker">容量与极性 · Qwen3-235B-A22B（470.2 GB）装进 H100 80 GB & 极性反转</div>
        <div className="sub-toolbar">
          {[1, 2, 4, 8].map((v) => (
            <button key={v} type="button" className={`seg-btn ${tp === v ? 'active' : ''}`} onClick={() => setTp(v)}>
              {`TP = ${v} 卡`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${phase === 'decode' ? 'active' : ''}`} onClick={() => setPhase('decode')}>
            Decode (m=1)
          </button>
          <button type="button" className={`seg-btn ${phase === 'prefill' ? 'active' : ''}`} onClick={() => setPhase('prefill')}>
            Prefill (m=8192)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginBottom: 10 }}>
          <svg
            viewBox="0 0 740 108"
            role="img"
            aria-label={`TP=${tp} 单卡 HBM 占用与 KV 头复制示意图`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            <defs>
              <pattern id="ch6p-oom-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#d4735e" strokeWidth="3" strokeOpacity="0.65" />
              </pattern>
            </defs>

            <rect x="6" y="4" width="516" height="100" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <text x="16" y="21" fill="#a19f9a" fontSize="9.8" fontFamily="var(--mono)">
              单卡 HBM 显存堆叠（固定 0–100 GB 比例尺）
            </text>
            <text x="510" y="21" textAnchor="end" fill={qwen.fitsH100 ? '#63d48c' : '#d4735e'} fontSize="9.8" fontWeight="600" fontFamily="var(--mono)">
              {`${qwen.singleTotalGB.toFixed(2)} GB ${qwen.fitsH100 ? '≤ 80 GB ✓' : '> 80 GB OOM'}`}
            </text>

            {/* Stacked memory bar */}
            <rect x={barX0} y="32" width={barW} height="28" rx="3" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.14)" />
            <rect x={barX0} y="32" width={wPx} height="28" rx="2" fill={isOverflow ? '#d4735e55' : '#7ab3f8'} />
            {!isOverflow && kvPx > 0 && (
              <rect x={barX0 + wPx} y="32" width={Math.max(2, kvPx)} height="28" fill={qwen.kvReplicated ? '#eab354' : '#52d1a0'} />
            )}
            {!isOverflow && wsPx > 0 && (
              <rect x={barX0 + wPx + Math.max(2, kvPx)} y="32" width={wsPx} height="28" fill="#b497f8" />
            )}
            {isOverflow && (
              <g>
                <rect x={barX0 + barW - 28} y="32" width="28" height="28" fill="url(#ch6p-oom-hatch)" stroke="#d4735e" strokeWidth="1" />
                <text x={barX0 + 190} y="50" textAnchor="middle" fill="#f2efe9" fontSize="10.2" fontWeight="600" fontFamily="var(--mono)">
                  {`截断 · ${qwen.singleTotalGB.toFixed(1)} GB (超标 ${(qwen.singleTotalGB - 80).toFixed(1)} GB)`}
                </text>
              </g>
            )}

            {/* 80 GB red line */}
            <line x1={limit80X} y1="26" x2={limit80X} y2="66" stroke="#d4735e" strokeWidth="2" strokeDasharray="4 2" />
            <text x={limit80X} y="76" textAnchor="middle" fill="#d4735e" fontSize="8.6" fontWeight="600" fontFamily="var(--mono)">
              80 GB 红线
            </text>
            <text x={barX0} y="76" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">0</text>
            <text x={barX0 + gbToPx(40)} y="76" textAnchor="middle" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">40 GB</text>
            <text x={barX0 + barW} y="76" textAnchor="end" fill="#6c6a66" fontSize="8" fontFamily="var(--mono)">100 GB</text>

            {/* Compact legend */}
            <rect x="16" y="88" width="9" height="8" rx="1" fill="#7ab3f8" />
            <text x="29" y="95" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">{`权重 ${qwen.weightPerCardGB.toFixed(1)} GB`}</text>
            <rect x="150" y="88" width="9" height="8" rx="1" fill={qwen.kvReplicated ? '#eab354' : '#52d1a0'} />
            <text x="163" y="95" fill={qwen.kvReplicated ? '#eab354' : '#a19f9a'} fontSize="8.4" fontFamily="var(--mono)">{`8K KV ${qwen.kvPerCardGB.toFixed(3)} GB`}</text>
            <rect x="304" y="88" width="9" height="8" rx="1" fill="#b497f8" />
            <text x="317" y="95" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">工作区 2.15 GB</text>

            {/* Right panel: 4 KV Heads mapping */}
            <rect x="534" y="4" width="200" height="100" rx="6" fill="#0f0f11" stroke="rgba(255,255,255,0.09)" />
            <text x="634" y="21" textAnchor="middle" fill="#a19f9a" fontSize="9.6" fontFamily="var(--mono)">
              {`4 个 KV 头 → TP=${tp} 映射`}
            </text>
            {[0, 1, 2, 3].map((h) => {
              const hx = 546 + h * 45;
              const isDup = qwen.kvReplicated;
              return (
                <g key={`kv-head-${h}`}>
                  <rect
                    x={hx} y="31" width="40" height="30" rx="4"
                    fill={isDup ? 'rgba(234,179,84,0.18)' : 'rgba(82,209,160,0.16)'}
                    stroke={isDup ? '#eab354' : '#52d1a0'}
                    strokeWidth="1.3"
                  />
                  <text x={hx + 20} y="49" textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontWeight="600" fontFamily="var(--mono)">{`H${h}`}</text>
                  <text x={hx + 20} y="75" textAnchor="middle" fill={isDup ? '#eab354' : '#a19f9a'} fontSize="7.8" fontFamily="var(--mono)">
                    {kvHeadOwners[h]}
                  </text>
                </g>
              );
            })}
            <text x="634" y="94" textAnchor="middle" fill={qwen.kvReplicated ? '#eab354' : '#52d1a0'} fontSize="8.3" fontFamily="var(--mono)">
              {qwen.kvReplicated ? '触发复制：2 卡共享同一 KV 头!' : `每卡独享 ${qwen.kvHeadsPerCard} 个完整 KV 头`}
            </text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡分摊权重</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${qwen.weightPerCardGB.toFixed(2)} GB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡 8K KV（{qwen.kvHeadsPerCard} 头）</div>
            <div className="vlm-kpi-val" style={{ color: qwen.kvReplicated ? '#eab354' : '#52d1a0' }}>
              {`${qwen.kvPerCardGB.toFixed(3)} GB${qwen.kvReplicated ? ' (复制!)' : ''}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡总占（上限 80 GB）</div>
            <div className="vlm-kpi-val" style={{ color: qwen.fitsH100 ? '#63d48c' : '#d4735e' }}>
              {`${qwen.singleTotalGB.toFixed(2)} GB ${qwen.fitsH100 ? '✓ 装下' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最多 8K 并发会话</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${qwen.maxSessions8K} 路`}</div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: !qwen.fitsH100 ? '#d4735e' : phase === 'decode' ? '#d4735e' : '#52d1a0' }}>
            {`${!qwen.fitsH100 ? `⚠ TP=${tp} 单卡 ${qwen.singleTotalGB.toFixed(1)} GB 已爆显存 (OOM)！ · ` : ''}${phase === 'decode' ? '单步 Decode (m=1)：' : '8K 序列 Prefill (m=8192)：'}`}
          </strong>
          <span>
            {phase === 'decode'
              ? `只激活 8 个专家（288 MiB），按 TP=${tp} 分摊单卡 HBM 读取约 ${(90.1 * (8 / tp)).toFixed(1)} μs vs 算力 ${(0.31 * (8 / tp)).toFixed(2)} μs → MFU 仅 0.34%（99.6% 时间干等读权重）${!qwen.fitsH100 ? '，且实际无法装进 80 GB H100！' : '！'}`
              : `8192 个 Token 几乎激活全部 128 个专家（4.5 GiB），按 TP=${tp} 分摊读取约 ${(1.44 * (8 / tp)).toFixed(2)} ms vs 计算 ${(2.50 * (8 / tp)).toFixed(2)} ms，翻转为算力受限${!qwen.fitsH100 ? '（但当前单卡显存已 OOM，须升至 TP=8！）' : '！'}`}
          </span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步核心恒等式"
        title="展开逐步数学式解析：AllReduce ≡ ReduceScatter + AllGather"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="SP 序列并行不增流量的黄金恒等式"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{通信量完全相等}`}
            tex={String.raw`\begin{aligned}
\mathrm{AllReduce}(M) &\equiv \mathrm{ReduceScatter}(M) \\
&\quad + \mathrm{AllGather}(M)
\end{aligned}`}
            summary="AllReduce 本来就是先 ReduceScatter（求和后各拿 1/n 分片）再 AllGather（拼成完整 M）。SP 顺手在中间 1/n 分片状态把 LayerNorm 和残差做完，通信字节一分不多花，却把非矩阵激活显存砍到 1/n！"
            liveStrip={
              <span className="mono">
                {`当前 TP=${tp}（${qwen.kvHeadsPerCard} KV 头/卡${qwen.kvReplicated ? ' · 触发复制' : ''}）→ 权重 ${qwen.weightPerCardGB.toFixed(2)} GB/卡，单卡总占 ${qwen.singleTotalGB.toFixed(2)} GB`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解与算子含义：为什么等式两边字节数完全一样？" tag="符号 + 恒等" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>M（完整激活张量体积）</div>
                  单层输出中待同步的激活数据总量。在 TP（Tensor Parallelism，张量并行）里，每张卡手里都有一份与 <code>M</code> 同形状的部分和，必须相加归约。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>RS(M) 与 AG(M)</div>
                  <code>ReduceScatter</code> 把 <code>M</code> 均切成 <code>n</code> 份，每卡求和后只收自己那 <code>M/n</code> 分片（发 <code>(n−1)/n × M</code>）；<code>AllGather</code> 再把各自分片广播拼回完整 <code>M</code>（同样发 <code>(n−1)/n × M</code>）。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>≡（等价拆分）与 +（串行两步）</div>
                  这里 <code>+</code> 表示先后执行两个阶段：总通信量恰好为 <code>2(n−1)/n × M</code>，与传统 Ring <code>AllReduce</code> 一模一样，一字节不多花！
                </div>
              </div>
              <p>
                <strong>代入当前 Qwen3-235B 算例（TP={tp}）：</strong>
                {tp === 1
                  ? '单卡无需通信，完整权重 470.20 GB 远超 80 GB 显存红线。'
                  : `分片因子 n=${tp}，单张卡只负责 1/${tp} 序列长度的 LayerNorm/Dropout/残差激活，非矩阵激活显存直接降至原来的 1/${tp}；通信系数为 2×(${tp}−1)/${tp} = ${((2 * (tp - 1)) / tp).toFixed(3)}M，与直接调 AllReduce 严格相等。`}
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清怎么把模型拆上 8 张卡"
            to="下一步算清跨卡通信的真实代价"
          >
            为什么加到 16 张卡跨机跑，延迟反而会恶化？
          </FormulaBridge>
        </div>
      </MathDeepDive>
    </div>
  );
}
