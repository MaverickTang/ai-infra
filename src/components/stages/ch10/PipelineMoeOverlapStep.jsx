import { useState } from 'react';
import {
  PP_SCHEDULES_M8,
  calcMoeCapacity,
  calcPipelineBubble,
  calcUnequalAttention,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

const SCHED_NOTES = {
  gpipe: '峰值 2,448 MiB · 337 ms',
  '1f1b': '峰值 921 MiB · 347 ms',
  interleaved: '峰值 1,329 MiB · 298 ms',
  zbh1: '峰值 1,226 MiB · 283 ms 最快',
  dualpipe: '峰值 1,612 MiB · 306 ms · 需两份参数',
};

const SCHED_SHORT = {
  gpipe: 'GPipe',
  '1f1b': '1F1B',
  interleaved: '交错 v=2',
  zbh1: 'ZB-H1',
  dualpipe: 'DualPipe',
};

function buildPipelineTimeline(schedId) {
  const P = 4;
  const M = 8;
  const F = 10;
  const B = 20;
  const blocks = Array.from({ length: P }, () => []);
  let finish = 0;

  if (schedId === 'gpipe') {
    const COMM = 1;
    const fStart = Array.from({ length: P }, () => Array(M).fill(0));
    const bStart = Array.from({ length: P }, () => Array(M).fill(0));
    const free = Array(P).fill(0);
    for (let m = 0; m < M; m += 1) {
      for (let s = 0; s < P; s += 1) {
        const dep = s === 0 ? 0 : fStart[s - 1][m] + F + COMM;
        fStart[s][m] = Math.max(free[s], dep);
        free[s] = fStart[s][m] + F;
        blocks[s].push({ type: 'F', label: `F${m}`, st: fStart[s][m], end: free[s] });
      }
    }
    for (let m = 0; m < M; m += 1) {
      for (let s = P - 1; s >= 0; s -= 1) {
        const dep = s === P - 1 ? fStart[s][m] + F : bStart[s + 1][m] + B + COMM;
        bStart[s][m] = Math.max(free[s], dep);
        free[s] = bStart[s][m] + B;
        blocks[s].push({ type: 'B', label: `B${m}`, st: bStart[s][m], end: free[s] });
      }
    }
    finish = Math.max(...free) + 1;
  } else if (schedId === '1f1b') {
    const COMM = 1;
    const orders = Array.from({ length: P }, (_, s) => {
      const arr = [];
      const warm = P - s - 1;
      let fi = 0;
      let bi = 0;
      for (let i = 0; i < warm && fi < M; i += 1) arr.push({ type: 'F', m: fi++ });
      while (fi < M || bi < M) {
        if (fi < M) arr.push({ type: 'F', m: fi++ });
        if (bi < M) arr.push({ type: 'B', m: bi++ });
      }
      return arr;
    });
    const fDone = Array.from({ length: P }, () => Array(M).fill(-1));
    const bDone = Array.from({ length: P }, () => Array(M).fill(-1));
    const ptr = Array(P).fill(0);
    const free = Array(P).fill(0);
    while (ptr.some((v, s) => v < orders[s].length)) {
      let progressed = false;
      for (let s = 0; s < P; s += 1) {
        if (ptr[s] >= orders[s].length) continue;
        const op = orders[s][ptr[s]];
        let dep = null;
        if (op.type === 'F') {
          if (s === 0) dep = 0;
          else if (fDone[s - 1][op.m] >= 0) dep = fDone[s - 1][op.m] + COMM;
        } else if (s === P - 1) {
          if (fDone[s][op.m] >= 0) dep = fDone[s][op.m];
        } else if (bDone[s + 1][op.m] >= 0) {
          dep = bDone[s + 1][op.m] + COMM;
        }
        if (dep !== null) {
          const st = Math.max(free[s], dep);
          const dur = op.type === 'F' ? F : B;
          free[s] = st + dur;
          if (op.type === 'F') fDone[s][op.m] = free[s];
          else bDone[s][op.m] = free[s];
          blocks[s].push({ type: op.type, label: `${op.type}${op.m}`, st, end: free[s] });
          ptr[s] += 1;
          progressed = true;
        }
      }
      if (!progressed) break;
    }
    finish = Math.max(...free) + 1;
  } else if (schedId === 'interleaved') {
    const V = 2;
    const S = P * V;
    const fDur = 5;
    const bDur = 10;
    const COMM = 2;
    const fDone = Array.from({ length: S }, () => Array(M).fill(-1));
    const bDone = Array.from({ length: S }, () => Array(M).fill(-1));
    const free = Array(P).fill(0);
    const fNext = Array(S).fill(0);
    const bNext = Array(S).fill(0);
    while (bNext.some((x) => x < M)) {
      let best = null;
      for (let vs = 0; vs < S; vs += 1) {
        const g = vs % P;
        const fi = fNext[vs];
        const bi = bNext[vs];
        if (fi < M && (vs === 0 || fDone[vs - 1][fi] >= 0)) {
          const dep = vs === 0 ? 0 : fDone[vs - 1][fi] + COMM;
          const st = Math.max(free[g], dep);
          const pri = vs < P ? 0 : 1;
          if (!best || st < best.st || (st === best.st && pri < best.pri)) {
            best = { g, vs, type: 'F', m: fi, st, dur: fDur, pri };
          }
        }
        if (bi < M && fDone[vs][bi] >= 0 && (vs === S - 1 || bDone[vs + 1][bi] >= 0)) {
          const dep = vs === S - 1 ? fDone[vs][bi] : bDone[vs + 1][bi] + COMM;
          const st = Math.max(free[g], dep);
          const pri = vs >= P ? 2 : 3;
          if (!best || st < best.st || (st === best.st && pri < best.pri)) {
            best = { g, vs, type: 'B', m: bi, st, dur: bDur, pri };
          }
        }
      }
      if (!best) break;
      free[best.g] = best.st + best.dur;
      const vTag = best.vs >= P ? '′' : '';
      blocks[best.g].push({
        type: best.type,
        label: `${best.type}${vTag}`,
        alt: best.vs >= P,
        st: best.st,
        end: free[best.g],
      });
      if (best.type === 'F') {
        fDone[best.vs][best.m] = free[best.g];
        fNext[best.vs] += 1;
      } else {
        bDone[best.vs][best.m] = free[best.g];
        bNext[best.vs] += 1;
      }
    }
    finish = Math.max(...free) + 1;
  } else if (schedId === 'zbh1') {
    const BX = 10;
    const W = 10;
    const COMM = 1;
    const CAP = 5;
    const fDone = Array.from({ length: P }, () => Array(M).fill(-1));
    const bxDone = Array.from({ length: P }, () => Array(M).fill(-1));
    const free = Array(P).fill(0);
    const fIdx = Array(P).fill(0);
    const bxIdx = Array(P).fill(0);
    const wIdx = Array(P).fill(0);
    while (wIdx.some((x) => x < M)) {
      let best = null;
      for (let s = 0; s < P; s += 1) {
        const fi = fIdx[s];
        const bi = bxIdx[s];
        const wi = wIdx[s];
        const inFlight = fi - bi;
        if (bi < M && fDone[s][bi] >= 0 && (s === P - 1 || bxDone[s + 1][bi] >= 0)) {
          const dep = s === P - 1 ? fDone[s][bi] : bxDone[s + 1][bi] + COMM;
          const st = Math.max(free[s], dep);
          if (!best || st < best.st) best = { s, type: 'B', label: 'Bx', m: bi, st, dur: BX, pri: 0 };
        }
        if (fi < M && inFlight < CAP && (s === 0 || fDone[s - 1][fi] >= 0)) {
          const dep = s === 0 ? 0 : fDone[s - 1][fi] + COMM;
          const st = Math.max(free[s], dep);
          if (!best || st < best.st || (st === best.st && 1 < best.pri)) {
            best = { s, type: 'F', label: `F${fi}`, m: fi, st, dur: F, pri: 1 };
          }
        }
        if (wi < M && bxDone[s][wi] >= 0) {
          const st = Math.max(free[s], bxDone[s][wi]);
          if (!best || st < best.st || (st === best.st && 2 < best.pri)) {
            best = { s, type: 'W', label: 'W', m: wi, st, dur: W, pri: 2 };
          }
        }
      }
      if (!best) break;
      free[best.s] = best.st + best.dur;
      blocks[best.s].push({ type: best.type, label: best.label, st: best.st, end: free[best.s] });
      if (best.type === 'F') {
        fDone[best.s][best.m] = free[best.s];
        fIdx[best.s] += 1;
      } else if (best.type === 'B') {
        bxDone[best.s][best.m] = free[best.s];
        bxIdx[best.s] += 1;
      } else {
        wIdx[best.s] += 1;
      }
    }
    finish = Math.max(...free) + 1;
  } else {
    // dualpipe: mirrored left->right and right->left waves
    const half = M / 2;
    const COMM = 1;
    const CAP = 3;
    const fDone = [
      Array.from({ length: P }, () => Array(half).fill(-1)),
      Array.from({ length: P }, () => Array(half).fill(-1)),
    ];
    const bDone = [
      Array.from({ length: P }, () => Array(half).fill(-1)),
      Array.from({ length: P }, () => Array(half).fill(-1)),
    ];
    const fNext = [Array(P).fill(0), Array(P).fill(0)];
    const bNext = [Array(P).fill(0), Array(P).fill(0)];
    const free = Array(P).fill(0);
    while ([0, 1].some((w) => bNext[w].some((x) => x < half))) {
      let best = null;
      for (let w = 0; w < 2; w += 1) {
        for (let g = 0; g < P; g += 1) {
          const fi = fNext[w][g];
          const bi = bNext[w][g];
          const prevG = w === 0 ? g - 1 : g + 1;
          const nextG = w === 0 ? g + 1 : g - 1;
          const isFirst = prevG < 0 || prevG >= P;
          const isLast = nextG < 0 || nextG >= P;
          const inFlight = fi - bi;
          if (bi < half && fDone[w][g][bi] >= 0 && (isLast || bDone[w][nextG][bi] >= 0)) {
            const dep = isLast ? fDone[w][g][bi] : bDone[w][nextG][bi] + COMM;
            const st = Math.max(free[g], dep);
            const pri = bi * 10;
            if (!best || st < best.st || (st === best.st && pri < best.pri)) {
              best = { w, g, type: 'B', m: bi, st, dur: B, pri };
            }
          }
          if (fi < half && inFlight < CAP && (isFirst || fDone[w][prevG][fi] >= 0)) {
            const dep = isFirst ? 0 : fDone[w][prevG][fi] + COMM;
            const st = Math.max(free[g], dep);
            const pri = fi * 10 + 1;
            if (!best || st < best.st || (st === best.st && pri < best.pri)) {
              best = { w, g, type: 'F', m: fi, st, dur: F, pri };
            }
          }
        }
      }
      if (!best) break;
      free[best.g] = best.st + best.dur;
      const arrow = best.w === 0 ? '→' : '←';
      blocks[best.g].push({
        type: best.type,
        label: `${best.type}${arrow}`,
        alt: best.w === 1,
        st: best.st,
        end: free[best.g],
      });
      if (best.type === 'F') {
        fDone[best.w][best.g][best.m] = free[best.g];
        fNext[best.w][best.g] += 1;
      } else {
        bDone[best.w][best.g][best.m] = free[best.g];
        bNext[best.w][best.g] += 1;
      }
    }
    finish = Math.max(...free) + 1;
  }

  const bubbles = blocks.map((row) => {
    const sorted = [...row].sort((a, b) => a.st - b.st);
    const gaps = [];
    let cur = 0;
    for (const blk of sorted) {
      if (blk.st - cur >= 4) gaps.push({ st: cur, end: blk.st });
      cur = Math.max(cur, blk.end);
    }
    if (finish - cur >= 4) gaps.push({ st: cur, end: finish });
    return gaps;
  });

  return { blocks, bubbles, finish };
}

export default function PipelineMoeOverlapStep() {
  const [selectedSched, setSelectedSched] = useState('1f1b');
  const [mBatch, setMBatch] = useState(8);
  const [vSeg, setVSeg] = useState(1);
  const [capFactor, setCapFactor] = useState(1.25);
  const [s1, setS1] = useState(7168);

  const activeSched = PP_SCHEDULES_M8.find((sc) => sc.id === selectedSched) || PP_SCHEDULES_M8[1];
  const tl = buildPipelineTimeline(selectedSched);
  const pp = calcPipelineBubble({ p: 4, m: mBatch, v: vSeg });
  const moe = calcMoeCapacity({ c: capFactor });
  const attn = calcUnequalAttention({ s1, total: 8192 });

  const padL = 66;
  const padR = 18;
  const tMax = 360;
  const TW = 740 - padL - padR;
  const tx = (t) => padL + (t / tMax) * TW;
  const tw = (dt) => (dt / tMax) * TW;

  const handleSelectSched = (id) => {
    setSelectedSched(id);
    if (id === '1f1b') setVSeg(1);
    else if (id === 'interleaved') setVSeg(2);
  };

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#eab354' }}>
        <p>
          显存塞下之后，真正拖慢训练效率的是三种“看不见的空转”：流水线前后两端空跑气泡（<code>1F1B</code> 并没有提速，它换来的是激活峰值砍掉 <strong>62%</strong>）、MoE 容量因子设太小丢 token 或设太大补零（<strong>33.3%</strong>）、以及把长短序列硬拼在一起触发的因果注意力平方级膨胀（<code>7168+1024</code> 比等长多算 <strong>+56.2%</strong>）。
        </p>
        <div className="step-lead-meta">
          <span><code>1F1B</code>（One Forward One Backward，一前一后交错调度）</span>
          <span><code>ZB-H1</code>（Zero Bubble H1，拆分 dX/dW 填平流水气泡）</span>
          <span><code>PP / A2A</code>（Pipeline Parallelism 流水线并行 / All-to-All 全互换通信）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#eab354' }}>底层原理：三种“显卡看起来在忙、其实在空转”</strong>
          <p><strong>流水线气泡</strong>是前后段等待数据依赖导致的空闲；<strong>MoE 容量浪费</strong>是因为每个专家必须分配固定矩阵宽度，超过 <code>cap</code> 的 token 被丢掉、不够的就填零白算；<strong>长短序列膨胀</strong>则来自因果掩码 <code>s(s+1)/2</code> 的平方曲线——一长一短混拼，总计算量远高于两条中等长度。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>破局机制与工程代价</strong>
          <p><code>1F1B</code> 靠尽早完成反向来释放激活，把显存峰值砍掉 62%；<code>ZB-H1</code> 进一步把反向拆成对输入的梯度 <code>B</code>（必须立刻回传）和对权重的梯度 <code>W</code>（可延后塞进气泡），成为 4 阶段最快调度。代价是控制复杂度上升，以及交错式 <code>v=2</code> 会让跨阶段消息数翻倍。</p>
        </div>
      </div>

      {/* Lab A: 5 Pipeline Schedules Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 4 阶段 8 微批五种流水线调度对照（前向 10 / 反向 20 / 传输 1 / 更新 1 ms）</div>

        <div className="sub-toolbar">
          {PP_SCHEDULES_M8.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={`seg-btn ${selectedSched === sc.id ? 'active' : ''}`}
              onClick={() => handleSelectSched(sc.id)}
            >
              {SCHED_SHORT[sc.id]}
            </button>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 198" width="100%" role="img" aria-label="4阶段8微批流水线时空图交互浏览器">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <text x="12" y="18" fill={activeSched.color} fontWeight="700">
                {`${SCHED_SHORT[selectedSched]} · ${SCHED_NOTES[selectedSched]}`}
              </text>
              <rect x="484" y="10" width="10" height="9" rx="2" fill="#7ab3f8" fillOpacity="0.85" />
              <text x="498" y="18" fill="#a19f9a">F 前向</text>
              <rect x="546" y="10" width="10" height="9" rx="2" fill="#eab354" fillOpacity="0.85" />
              <text x="560" y="18" fill="#a19f9a">B 反向</text>
              <rect x="608" y="10" width="10" height="9" rx="2" fill="#b497f8" fillOpacity="0.85" />
              <text x="622" y="18" fill="#a19f9a">W dW</text>
              <rect x="664" y="10" width="10" height="9" rx="2" fill="rgba(212,115,94,0.12)" stroke="#d4735e" strokeDasharray="2 2" strokeWidth="1" />
              <text x="678" y="18" fill="#d4735e">Bubble</text>
            </g>

            {[0, 50, 100, 150, 200, 250, 300, 350].map((tick) => (
              <g key={tick}>
                <line x1={tx(tick)} y1="34" x2={tx(tick)} y2="170" stroke="rgba(255,255,255,0.06)" />
                <text x={tx(tick)} y="185" textAnchor="middle" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">
                  {`${tick}ms`}
                </text>
              </g>
            ))}

            {[0, 1, 2, 3].map((s) => {
              const ry = 38 + s * 33;
              const rh = 25;
              return (
                <g key={s}>
                  <text x="12" y={ry + 16} fill="#d2d0cb" fontSize="9.8" fontFamily="var(--mono)" fontWeight="600">
                    {`Stage ${s}`}
                  </text>
                  <rect x={padL} y={ry} width={TW} height={rh} rx="4" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.06)" />

                  {tl.bubbles[s].map((gap) => {
                    const gx = tx(gap.st);
                    const gw = tw(gap.end - gap.st);
                    return (
                      <g key={`${s}-gap-${gap.st}`}>
                        <rect
                          x={gx + 0.5}
                          y={ry + 2}
                          width={Math.max(1, gw - 1)}
                          height={rh - 4}
                          rx="3"
                          fill="rgba(212,115,94,0.08)"
                          stroke="rgba(212,115,94,0.45)"
                          strokeDasharray="3 2"
                          strokeWidth="0.9"
                        />
                        {gw >= 42 && (
                          <text x={gx + gw / 2} y={ry + 15.5} textAnchor="middle" fill="#d4735e" fontSize="8" fontFamily="var(--mono)">
                            Bubble
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {tl.blocks[s].map((blk) => {
                    const bx = tx(blk.st);
                    const bw = tw(blk.end - blk.st);
                    const fill =
                      blk.type === 'F'
                        ? blk.alt ? '#4d8dd9' : '#7ab3f8'
                        : blk.type === 'W'
                          ? '#b497f8'
                          : blk.alt ? '#c98e36' : '#eab354';
                    return (
                      <g key={`${s}-${blk.type}-${blk.st}`}>
                        <rect
                          x={bx + 0.5}
                          y={ry + 2}
                          width={Math.max(1.5, bw - 1)}
                          height={rh - 4}
                          rx="3"
                          fill={fill}
                          fillOpacity="0.88"
                          stroke="#0b0b0c"
                          strokeWidth="0.6"
                        />
                        {bw >= 15 && (
                          <text
                            x={bx + bw / 2}
                            y={ry + 15.5}
                            textAnchor="middle"
                            fill="#0b0b0c"
                            fontSize={bw >= 24 ? '8.5' : '7.4'}
                            fontFamily="var(--mono)"
                            fontWeight="700"
                          >
                            {blk.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            <line
              x1={tx(activeSched.finishMs)}
              y1="30"
              x2={tx(activeSched.finishMs)}
              y2="172"
              stroke={activeSched.color}
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
            <text
              x={tx(activeSched.finishMs)}
              y="32"
              textAnchor={activeSched.finishMs > 325 ? 'end' : 'middle'}
              fill={activeSched.color}
              fontSize="8.8"
              fontFamily="var(--mono)"
              fontWeight="700"
            >
              {`账本 ${activeSched.finishMs}ms`}
            </text>
            <line x1={padL} y1="170" x2={padL + TW} y2="170" stroke="rgba(255,255,255,0.16)" />
            <text x={padL + TW / 2} y="196" textAnchor="middle" fill="#777570" fontSize="8.4" fontFamily="var(--mono)">
              点击上方按钮或下方任意行切换调度时空图（按真实前后向依赖无重叠模拟）
            </text>
          </svg>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          {PP_SCHEDULES_M8.map((sc) => {
            const isSel = sc.id === selectedSched;
            return (
              <div
                key={sc.id}
                role="button"
                tabIndex={0}
                className="ch4-bar-row"
                aria-pressed={isSel}
                onClick={() => handleSelectSched(sc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectSched(sc.id);
                  }
                }}
                style={{
                  cursor: 'pointer',
                  padding: '5px 8px',
                  borderRadius: 6,
                  background: isSel ? 'rgba(255,255,255,0.06)' : 'transparent',
                  border: `1px solid ${isSel ? sc.color : 'transparent'}`,
                  transition: 'background 0.15s, border-color 0.15s',
                }}
              >
                <div className="ch4-bar-meta">
                  <strong style={{ color: sc.color }}>{`${isSel ? '▸ ' : ''}${sc.name}`}</strong>
                  <span className="mono ch4-bar-sub">{`${sc.method} · 峰值 ${sc.peakMiB}M`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(sc.finishMs / 350) * 100}%`, background: sc.color }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: sc.color }}>{`${sc.finishMs}`}</span>
                  <span style={{ color: 'var(--ink-subtle)' }}>ms</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${vSeg === 1 ? 'active' : ''}`} onClick={() => setVSeg(1)}>
            标准 1F1B (v=1)
          </button>
          <button type="button" className={`seg-btn ${vSeg === 2 ? 'active' : ''}`} onClick={() => setVSeg(2)}>
            交错式 1F1B (v=2)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`micro-batch 数 m = ${mBatch}（p=4 阶段）→ 理想利用率 ${pp.utilPct.toFixed(1)}% · 气泡占整步 ${pp.bubbleSharePct.toFixed(1)}%`}</span>
          <input type="range" min="4" max="24" step="2" value={mBatch} onChange={(e) => setMBatch(Number(e.target.value))} />
        </div>
      </div>

      {/* Lab B: MoE Capacity Factor & Unequal Sequence Area */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · MoE 容量因子 c（丢弃 vs 补零） & 不等长因果注意力三角形膨胀</div>
        <div className="sub-toolbar">
          {[1.0, 1.25, 1.5, 2.0].map((c) => (
            <button key={c} type="button" className={`seg-btn ${capFactor === c ? 'active' : ''}`} onClick={() => setCapFactor(c)}>
              {`c = ${c}`}
            </button>
          ))}
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每专家容量上限</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${moe.cap} 行`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">丢弃 Dispatch 占比</div>
            <div className="vlm-kpi-val" style={{ color: moe.dropPct > 0 ? '#d4735e' : '#63d48c' }}>{`${moe.dropPct.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">补零行占执行量</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${moe.padPct.toFixed(1)}%`}</div>
          </div>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`两条序列切分（总长 8192 token）：${attn.s1} + ${attn.s2} → 注意力配对膨胀 +${attn.extraPct.toFixed(1)}%`}</span>
          <input type="range" min="4096" max="7680" step="512" value={s1} onChange={(e) => setS1(Number(e.target.value))} />
        </div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>等长对照 (4096+4096)</strong>
              <span className="mono ch4-bar-sub">16,781,312 对</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(attn.eqPairs / 33558528) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span>16.8M</span><span style={{ color: 'var(--ink-subtle)' }}>对</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>{`当前 (${attn.s1}+${attn.s2})`}</strong>
              <span className="mono ch4-bar-sub">{`${attn.pairs.toLocaleString()} 对`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (attn.pairs / 33558528) * 100)}%`, background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>{`+${attn.extraPct.toFixed(1)}%`}</span><span style={{ color: 'var(--ink-subtle)' }}>暴涨</span></div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：流水气泡占比与容量因子规则">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="流水线气泡占比与利用率"
            tone="#7ab3f8"
            shapeTex={String.raw`72.7\%\ (p=4,m=8)`}
            tex={String.raw`\begin{aligned}
u &= \frac{m}{m + (p-1)/v} \\
\mathrm{Bubble} &= \frac{p-1}{vm + p - 1}
\end{aligned}`}
            summary="m 越大气泡自然越薄；交错式把每卡切成 v 段等效放大 m，代价是前向跨界消息从 24 飙升到 56 次；HSDP 若能直接取消 PP，气泡瞬间归零！"
          >
            <FormulaDetailFold title="符号逐项拆解：为何交错式 v=2 能把气泡压小一半？" tag="调度直觉" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>p, m, v</code></strong>：<code>p</code> 是物理流水线阶段数，<code>m</code> 是每大步切出的微批（micro-batch）数量，<code>v</code> 是每张卡同时托管的虚拟段数。</li>
                <li><strong><code>(p − 1) / v</code></strong>：气泡总时长与“阶段间隔 <code>p−1</code>”成正比；把每卡拆成 <code>v</code> 段轮转后，等效把微批数放大成 <code>vm</code>，分母变大，气泡占比随之砍半。</li>
                <li><strong>工程代价</strong>：跨阶段激活传输次数也乘以 <code>v</code>（<code>24 → 56</code> 次）；如果跨机链路偏慢，新增传输延迟会反过来吞掉省下的气泡。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            除了时间轴上的流水气泡，MoE 路由不均和序列长短不一还会逼出两种浪费：丢弃/补零与二次方膨胀。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="MoE 容量因子与因果三角形面积"
            tone="#eab354"
            shapeTex={String.raw`s(s+1)/2`}
            tex={String.raw`\begin{aligned}
\mathrm{cap} &= \left\lfloor c \cdot \frac{Tk}{E} \right\rfloor \\
P(s_1, s_2) &= \frac{s_1(s_1+1)}{2} + \frac{s_2(s_2+1)}{2}
\end{aligned}`}
            summary="路由越不均，零丢弃所需的 c 越大；把长短序列打包后还需按长度分组，否则单条长序列三角形会拖累整张卡！"
          >
            <FormulaDetailFold title="符号与运算拆解：容量上限与平方膨胀怎么算？" tag="算例对照" tone="#eab354" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>Tk / E</code></strong>：总 token 数 <code>T</code> 乘以每个 token 选中的专家数 <code>k</code>，再除以专家总数 <code>E</code>，得到理想完全均衡时每个专家应接的行数。</li>
                <li><strong><code>⌊c · Tk/E⌋</code></strong>：乘以弹性系数 <code>c</code> 后向下取整得到硬容量上限 <code>cap</code>——超过的 token 直接丢弃（损精度），未填满的空位只能补零（白耗算力）。</li>
                <li><strong><code>s(s+1)/2</code></strong>：因果掩码只计算下三角配对；因为是平方项，把总长 <code>8192</code> 拆成 <code>7168+1024</code> 比等长 <code>4096+4096</code> 多出 <strong><code>+56.2%</code></strong> 配对数。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
