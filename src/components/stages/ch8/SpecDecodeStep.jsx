import { useState } from 'react';
import {
  calcSpeculativeDecode,
  getDsparkTable,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function SpecDecodeStep() {
  const [acceptProb, setAcceptProb] = useState(0.75);
  const [draftMs, setDraftMs] = useState(0.1);
  const [pA, setPA] = useState(0.7);
  const [qA, setQA] = useState(0.4);

  const spec = calcSpeculativeDecode({ acceptProb, draftMs, verifyMs: 26.26 });
  const dspark = getDsparkTable();
  const bestK = dspark.reduce((best, r) => (r.ratePerMs > best.ratePerMs ? r : best), dspark[0]);

  // Lab A timeline comparison geometry
  const plainMs = spec.eN * 26.26;
  const specTotalMs = draftMs + 26.26;
  const specSlower = specTotalMs >= plainMs;
  const tMaxMs = Math.max(plainMs, specTotalMs, 40) * 1.12;
  const tPadL = 112;
  const tPadR = 92;
  const tPlotW = 740 - tPadL - tPadR;
  const tx = (ms) => tPadL + (ms / tMaxMs) * tPlotW;
  const fullPlainRounds = Math.floor(spec.eN);
  const remPlainFrac = spec.eN - fullPlainRounds;
  const plainSegs = Array.from({ length: fullPlainRounds }, (_, i) => ({
    idx: i,
    start: i * 26.26,
    end: (i + 1) * 26.26,
  }));
  if (remPlainFrac > 0.02) {
    plainSegs.push({
      idx: fullPlainRounds,
      start: fullPlainRounds * 26.26,
      end: plainMs,
      partial: true,
    });
  }
  const slotProbs = [1, acceptProb, acceptProb ** 2, acceptProb ** 3, acceptProb ** 4];
  const tTickStep = tMaxMs > 120 ? 40 : tMaxMs > 60 ? 20 : 10;
  const tTicks = [];
  for (let v = 0; v <= Math.floor(tMaxMs); v += tTickStep) tTicks.push(v);

  // Lab A2 lossless accept/reject + residual resampling math
  const pB = 1 - pA;
  const qB = 1 - qA;
  const alphaA = Math.min(1, pA / qA);
  const alphaB = Math.min(1, pB / qB);
  const acceptMassA = qA * alphaA;
  const acceptMassB = qB * alphaB;
  const rejMassA = Math.max(0, qA - acceptMassA);
  const rejMassB = Math.max(0, qB - acceptMassB);
  const resA = Math.max(0, pA - qA);
  const resB = Math.max(0, pB - qB);
  const pRej = resA + resB;
  const rA = pRej > 1e-9 ? resA / pRej : 0;
  const rB = pRej > 1e-9 ? resB / pRej : 0;
  const outA = acceptMassA + pRej * rA;
  const outB = acceptMassB + pRej * rB;
  const errMax = Math.max(Math.abs(outA - pA), Math.abs(outB - pB));

  // Lab A2 grouped bar chart geometry (y: 0..1)
  const bPadL = 52;
  const bPadT = 36;
  const bPadB = 38;
  const bH = 176 - bPadT - bPadB;
  const by = (val) => bPadT + bH - val * bH;
  const symGroups = [
    {
      key: 'A',
      title: '符号 A',
      baseX: 122,
      q: qA,
      p: pA,
      acc: acceptMassA,
      rej: rejMassA,
      res: resA,
      out: outA,
    },
    {
      key: 'B',
      title: '符号 B',
      baseX: 438,
      q: qB,
      p: pB,
      acc: acceptMassB,
      rej: rejMassB,
      res: resB,
      out: outB,
    },
  ];

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={4} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          显存够了，但逐字吐 255 轮 Decode 仍要 <code>6.97 s</code>（卡在每轮读 15 GB 权重）。<strong>推测解码</strong>先用小模型/草稿头连猜几个词，再让大模型并行一次验证（多算 4 行几乎不多花时间），并按 <code>min(1, p/q)</code> 与正差额重采样保证<strong>输出分布严格无损</strong>；不过草稿也不是越长越赚，连乘衰减会让验证长度停在最优峰值 <strong>k = 4</strong>。
        </p>
      </div>

      {/* Lab A: Speculative Decoding Acceptance & Query Budget */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 4 草稿 Token 几何级数与查询开销拐点（基准 Decode = 26.26 ms）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${acceptProb === 0.25 ? 'active' : ''}`} onClick={() => setAcceptProb(0.25)}>
            低接受草稿 AAAA (a=0.25)
          </button>
          <button type="button" className={`seg-btn ${acceptProb === 0.75 ? 'active' : ''}`} onClick={() => setAcceptProb(0.75)}>
            高接受草稿 BBBB (a=0.75)
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`单位置接受率 a：${acceptProb.toFixed(2)}`}</span>
            <input type="range" min="0.1" max="0.95" step="0.05" value={acceptProb} onChange={(e) => setAcceptProb(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`每轮草稿生成耗时：${draftMs.toFixed(1)} ms（盈亏上限 ${spec.maxDraftMs.toFixed(1)} ms）`}</span>
            <input type="range" min="0.1" max="60" step="0.1" value={draftMs} onChange={(e) => setDraftMs(Number(e.target.value))} />
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 112" width="100%" role="img" aria-label="普通 Decode 与推测解码耗时对比时间轴">
            <text x={12} y={15} fill="#c9c6bf" fontSize="9.3" fontFamily="var(--mono)">
              {`产出同样 E[N]=${spec.eN.toFixed(2)} 个 Token 的耗时对比`}
            </text>
            <text x={726} y={15} textAnchor="end" fill={specSlower ? '#d4735e' : '#52d1a0'} fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
              {specSlower
                ? '草稿太慢，反比普通 Decode 慢!'
                : `快 ${spec.speedup.toFixed(2)}× · 省 ${(plainMs - specTotalMs).toFixed(1)} ms`}
            </text>

            {/* Plain Decode track */}
            <text x={104} y={39} textAnchor="end" fill="#7ab3f8" fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
              普通 Decode
            </text>
            <text x={104} y={50} textAnchor="end" fill="#8c8a85" fontSize="8" fontFamily="var(--mono)">
              串行读权重
            </text>
            <rect x={tPadL} y={26} width={tPlotW} height={24} rx="3" fill="rgba(255,255,255,0.025)" />
            {plainSegs.map((seg) => {
              const sx = tx(seg.start);
              const sw = Math.max(2, tx(seg.end) - sx - 1.5);
              return (
                <rect
                  key={seg.idx}
                  x={sx}
                  y={27}
                  width={sw}
                  height={22}
                  rx="2"
                  fill={seg.partial ? 'rgba(122,179,248,0.45)' : 'rgba(122,179,248,0.78)'}
                  stroke="#7ab3f8"
                  strokeWidth="0.9"
                >
                  <title>{`第 ${seg.idx + 1} 轮 Decode (${(seg.end - seg.start).toFixed(1)} ms)`}</title>
                </rect>
              );
            })}
            <text x={tx(plainMs) + 7} y={42} fill="#7ab3f8" fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
              {`${plainMs.toFixed(1)} ms`}
            </text>

            {/* Speculative Decode track */}
            <text x={104} y={73} textAnchor="end" fill={specSlower ? '#d4735e' : '#b497f8'} fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
              推测解码 1 轮
            </text>
            <text x={104} y={84} textAnchor="end" fill="#8c8a85" fontSize="8" fontFamily="var(--mono)">
              草稿 + 并行验
            </text>
            <rect x={tPadL} y={60} width={tPlotW} height={24} rx="3" fill="rgba(255,255,255,0.025)" />
            {draftMs > 0.05 ? (
              <rect
                x={tx(0)}
                y={61}
                width={Math.max(3, tx(draftMs) - tx(0))}
                height={22}
                rx="2"
                fill={specSlower ? 'rgba(212,115,94,0.86)' : 'rgba(234,179,84,0.86)'}
                stroke={specSlower ? '#d4735e' : '#eab354'}
                strokeWidth="0.9"
              >
                <title>{`草稿生成耗时 ${draftMs.toFixed(1)} ms`}</title>
              </rect>
            ) : null}
            {tx(draftMs) - tx(0) >= 48 ? (
              <text x={(tx(0) + tx(draftMs)) / 2} y={75.5} textAnchor="middle" fill="#0b0b0c" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                {`草稿 ${draftMs.toFixed(1)}ms`}
              </text>
            ) : null}

            {/* Verify block with 5 probability-shaded token slots */}
            <g>
              {(() => {
                const vx = tx(draftMs);
                const vw = Math.max(8, tx(specTotalMs) - vx);
                const slotW = vw / 5;
                return (
                  <g>
                    <rect
                      x={vx}
                      y={61}
                      width={vw}
                      height={22}
                      rx="2"
                      fill="rgba(180,151,248,0.18)"
                      stroke={specSlower ? '#d4735e' : '#b497f8'}
                      strokeWidth="1"
                    />
                    {slotProbs.map((prob, sIdx) => (
                      <rect
                        key={`slot-${sIdx}`}
                        x={vx + sIdx * slotW + 1}
                        y={63}
                        width={Math.max(1, slotW - 2)}
                        height={18}
                        rx="1.5"
                        fill={specSlower ? '#d4735e' : '#b497f8'}
                        opacity={0.22 + 0.72 * prob}
                      >
                        <title>{`第 ${sIdx + 1} 词留存概率 ${prob.toFixed(2)}`}</title>
                      </rect>
                    ))}
                    {vw >= 120 ? (
                      <text x={vx + vw / 2} y={75.5} textAnchor="middle" fill="#0b0b0c" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                        并行验 4+1 词 (26.3 ms)
                      </text>
                    ) : null}
                  </g>
                );
              })()}
            </g>
            <text x={tx(specTotalMs) + 7} y={76} fill={specSlower ? '#d4735e' : '#b497f8'} fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
              {`${specTotalMs.toFixed(1)} ms`}
            </text>

            {/* Bottom axis */}
            <line x1={tPadL} y1={91} x2={740 - tPadR} y2={91} stroke="rgba(255,255,255,0.24)" />
            {tTicks.map((tv) => (
              <g key={tv}>
                <line x1={tx(tv)} y1={91} x2={tx(tv)} y2={95} stroke="rgba(255,255,255,0.28)" />
                <text x={tx(tv)} y={106} textAnchor="middle" fill="#8c8a85" fontSize="8.5" fontFamily="var(--mono)">
                  {tv === 0 ? '0' : `${tv} ms`}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每轮平均输出数 E[N]</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${spec.eN.toFixed(2)} tok`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">均摊每 Token 耗时</div>
            <div className="vlm-kpi-val" style={{ color: spec.msPerTok < 26.26 ? '#63d48c' : '#d4735e' }}>
              {`${spec.msPerTok.toFixed(2)} ms/tok`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对普通 Decode 提速</div>
            <div className="vlm-kpi-val" style={{ color: spec.speedup > 1 ? '#63d48c' : '#d4735e' }}>
              {`${spec.speedup.toFixed(2)}×`}
            </div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#7ab3f8' }}>串行 vs DFlash 并行草稿反转：</strong>
          <span>DFlash 前向 1 次仅 <code>3.57 ms</code>（串行 4 次要 <code>14.28 ms</code>），同样输出 3 个词时并行 <strong>9.9 ms/tok</strong> 完胜串行 <code>13.5 ms/tok</code>；但若并行接受率掉到只吐 2 个词，<code>14.9 ms/tok</code> 反输给串行！</span>
        </div>
      </div>

      {/* Lab A2: 2-Symbol Lossless Accept/Reject + Residual Resampling Calculator */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A2 · 2 符号无损接受/拒绝 + [p−q]_+ 重采样计算器</div>
        <div className="sub-toolbar">
          <button
            type="button"
            className={`seg-btn ${Math.abs(pA - 0.7) < 1e-3 && Math.abs(qA - 0.4) < 1e-3 ? 'active' : ''}`}
            onClick={() => { setPA(0.7); setQA(0.4); }}
          >
            草稿偏保守 q(A)=0.40 vs p(A)=0.70
          </button>
          <button
            type="button"
            className={`seg-btn ${Math.abs(pA - 0.7) < 1e-3 && Math.abs(qA - 0.7) < 1e-3 ? 'active' : ''}`}
            onClick={() => { setPA(0.7); setQA(0.7); }}
          >
            完美对齐 p=q=0.70
          </button>
          <button
            type="button"
            className={`seg-btn ${Math.abs(pA - 0.3) < 1e-3 && Math.abs(qA - 0.85) < 1e-3 ? 'active' : ''}`}
            onClick={() => { setPA(0.3); setQA(0.85); }}
          >
            草稿猜反 q(A)=0.85 vs p(A)=0.30
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`目标大模型 p(A)：${pA.toFixed(2)}（p(B)=${pB.toFixed(2)}）`}</span>
            <input type="range" min="0.05" max="0.95" step="0.05" value={pA} onChange={(e) => setPA(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`草稿模型 q(A)：${qA.toFixed(2)}（q(B)=${qB.toFixed(2)}）`}</span>
            <input type="range" min="0.05" max="0.95" step="0.05" value={qA} onChange={(e) => setQA(Number(e.target.value))} />
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 176" width="100%" role="img" aria-label="2 符号无损接受拒绝与残差重采样概率柱状图">
            {/* Legend strip */}
            <g fontSize="8.8" fontFamily="var(--mono)" fill="#a19f9a">
              <rect x={14} y={7} width={9} height={9} rx="2" fill="#526c8a" />
              <text x={27} y={14.5}>草稿 q(x)</text>
              <rect x={92} y={7} width={9} height={9} rx="2" fill="rgba(212,115,94,0.65)" stroke="#d4735e" />
              <text x={105} y={14.5}>被拒掉</text>
              <rect x={158} y={7} width={9} height={9} rx="2" fill="#52d1a0" />
              <text x={171} y={14.5}>直接接受 min(p,q)</text>
              <rect x={286} y={7} width={9} height={9} rx="2" fill="#eab354" />
              <text x={299} y={14.5}>残差补齐 [p−q]_+</text>
              <rect x={412} y={7} width={9} height={9} rx="2" fill="rgba(242,239,233,0.22)" stroke="#f2efe9" strokeWidth="1.2" />
              <text x={425} y={14.5}>目标 p(x)</text>
            </g>

            {/* Horizontal grid & Y axis ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
              <g key={v}>
                <line x1={bPadL} y1={by(v)} x2={706} y2={by(v)} stroke={v === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.07)'} />
                <text x={bPadL - 7} y={by(v) + 3.5} textAnchor="end" fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                  {v.toFixed(2)}
                </text>
              </g>
            ))}

            {/* Center separator between symbol A & B */}
            <line x1={370} y1={bPadT - 4} x2={370} y2={by(0) + 26} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />

            {symGroups.map((g) => {
              const w = 48;
              const xQ = g.baseX;
              const xOut = g.baseX + 68;
              const xP = g.baseX + 136;
              const accH = g.acc * bH;
              const rejH = g.rej * bH;
              const resH = g.res * bH;
              const pH = g.p * bH;
              return (
                <g key={g.key}>
                  {/* Reference line matching target p(x) height across P_out and p */}
                  <line x1={xQ} y1={by(g.p)} x2={xP + w} y2={by(g.p)} stroke="rgba(242,239,233,0.35)" strokeDasharray="3 3" strokeWidth="1" />

                  {/* Bar 1: Draft q(x) with rejected cap */}
                  <rect x={xQ} y={by(g.acc)} width={w} height={accH} fill="rgba(82,108,138,0.85)" stroke="#7ab3f8" strokeWidth="0.9" rx="2" />
                  {rejH > 0.5 ? (
                    <g>
                      <rect x={xQ} y={by(g.q)} width={w} height={rejH} fill="rgba(212,115,94,0.58)" stroke="#d4735e" strokeWidth="1" strokeDasharray="3 2" rx="2" />
                      {rejH >= 14 ? (
                        <text x={xQ + w / 2} y={by(g.q) + rejH / 2 + 3} textAnchor="middle" fill="#ffe1da" fontSize="8.2" fontFamily="var(--mono)" fontWeight="600">
                          拒掉
                        </text>
                      ) : null}
                    </g>
                  ) : null}
                  <text x={xQ + w / 2} y={by(g.q) - 5} textAnchor="middle" fill="#9fb9d6" fontSize="8.8" fontFamily="var(--mono)">
                    {g.q.toFixed(2)}
                  </text>

                  {/* Bar 2: Synthesized P_out(x) = min(p,q) + [p-q]_+ */}
                  <rect x={xOut} y={by(g.acc)} width={w} height={accH} fill="rgba(82,209,160,0.82)" stroke="#52d1a0" strokeWidth="0.9" rx="2" />
                  {resH > 0.5 ? (
                    <rect x={xOut} y={by(g.out)} width={w} height={resH} fill="rgba(234,179,84,0.88)" stroke="#eab354" strokeWidth="0.9" rx="2" />
                  ) : null}
                  <text x={xOut + w / 2} y={by(g.out) - 5} textAnchor="middle" fill="#52d1a0" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                    {g.out.toFixed(2)}
                  </text>

                  {/* Bar 3: Target p(x) */}
                  <rect x={xP} y={by(g.p)} width={w} height={pH} fill="rgba(242,239,233,0.18)" stroke="#f2efe9" strokeWidth="1.4" rx="2" />
                  <text x={xP + w / 2} y={by(g.p) - 5} textAnchor="middle" fill="#f2efe9" fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                    {g.p.toFixed(2)}
                  </text>

                  {/* Bar labels */}
                  <text x={xQ + w / 2} y={by(0) + 14} textAnchor="middle" fill="#a19f9a" fontSize="8.6" fontFamily="var(--mono)">
                    草稿 q
                  </text>
                  <text x={xOut + w / 2} y={by(0) + 14} textAnchor="middle" fill="#52d1a0" fontSize="8.6" fontFamily="var(--mono)">
                    合成 P_out
                  </text>
                  <text x={xP + w / 2} y={by(0) + 14} textAnchor="middle" fill="#f2efe9" fontSize="8.6" fontFamily="var(--mono)">
                    目标 p
                  </text>

                  {/* Group title */}
                  <text x={xOut + w / 2} y={170} textAnchor="middle" fill="#c9c6bf" fontSize="9.8" fontFamily="var(--mono)" fontWeight="600">
                    {g.title}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">接受率 α(A) / α(B)</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>
              {`${(alphaA * 100).toFixed(0)}% / ${(alphaB * 100).toFixed(0)}%`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`拒绝重采样 P_rej（r=${rA.toFixed(2)} / ${rB.toFixed(2)}）`}</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${pRej.toFixed(2)}`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`最终验证误差 max|P_out−p|=${errMax.toFixed(4)}`}</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${outA.toFixed(2)} = ${pA.toFixed(2)} ✓`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Exercise 8-8 DSpark Optimal Verify Length */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 按把握决定验证长度（练习 8-8：t(k) = 200 + 40k μs）</div>
        <div className="ch4-bar-list">
          {dspark.map((row) => {
            const isBest = row.k === bestK.k;
            return (
              <div key={row.k} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: isBest ? '#63d48c' : 'var(--ink)' }}>
                    {`k = ${row.k}（接受率 ${row.a.toFixed(2)}）${isBest ? ' ← 最优峰值' : ''}`}
                  </strong>
                  <span className="mono ch4-bar-sub">{`E[N]=${row.eN.toFixed(3)} · t=${row.tUs} μs`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(row.ratePerMs / 12.2) * 100}%`, background: isBest ? '#63d48c' : 'rgba(180,151,248,0.5)' }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: isBest ? '#63d48c' : 'var(--ink-subtle)' }}>{`${row.ratePerMs.toFixed(3)} tok/ms`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式" title="展开逐步数学式解析：接受率几何级数与边际停止判据">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="4 草稿平均输出数（几何级数）"
            tone="#b497f8"
            shapeTex={String.raw`a=0.75 \to 3.05`}
            tex={String.raw`\mathbb{E}[N] = 1 + a + a^2 + a^3 + a^4`}
            summary="第 1 个修正/额外 token 必得（1），后面每多输出 1 个都必须前面所有草稿全部被接受。"
            liveStrip={
              <span className="mono">
                {`当前 a=${acceptProb.toFixed(2)} → 1 + ${acceptProb.toFixed(2)} + ${(acceptProb ** 2).toFixed(2)} + ${(acceptProb ** 3).toFixed(2)} + ${(acceptProb ** 4).toFixed(2)} = ${spec.eN.toFixed(2)} tok/轮`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 为什么每轮至少能拿 1 个词？" tag="几何级数" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#b497f8' }}>常数 1（保底修正/奖励词）</div>
                  哪怕第 1 个草稿就猜错了，大模型在验证时也会当场给出该位置的正确答案（或 4 个全对时多吐第 5 个），所以每轮最少前进 <code>1</code> 个 Token。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>a, a², a³, a⁴（前缀全中概率）</div>
                  第 <code>i</code> 个草稿要想留下来，它自己和<strong>前面所有草稿</strong>必须一个不落地全被接受（因为前面一旦出错，后面的都作废），所以概率按幂次连乘衰减。
                </div>
              </div>
              <p>
                <strong>当前滑块代入（a = {acceptProb.toFixed(2)}，草稿耗时 {draftMs.toFixed(1)} ms）：</strong>
                平均每轮输出 <strong>{spec.eN.toFixed(2)} tok</strong>；总单轮耗时 <code>26.26 + {draftMs.toFixed(1)} = {(26.26 + draftMs).toFixed(1)} ms</code> → 均摊 <strong>{spec.msPerTok.toFixed(2)} ms/tok</strong>（相对普通 Decode 提速 <strong>{spec.speedup.toFixed(2)}×</strong>，草稿盈亏上限为 <code>{spec.maxDraftMs.toFixed(1)} ms</code>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="每多猜 1 个收益越来越小" to="何时立刻停手？">
            边际时间 ΔT/ΔN 一旦超过当前均耗 T/N，就别再往后验了！
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="变长验证边际判据"
            tone="#eab354"
            shapeTex={String.raw`\text{最优 } k=4`}
            tex={String.raw`\frac{\Delta T}{\Delta N} < \frac{T}{N}`}
            summary="练习 8-8 中，第 4→5 位置连乘期望新增 ΔN 仅 0.295，多花 40 μs，边际成本 135.6 μs/tok 远差于 k=4 的均耗 83.3 μs/tok，因此立刻停在 k=4！"
            liveStrip={
              <span className="mono">
                {`练习 8-8 峰值：k=4 → E[N]=${bestK.eN.toFixed(3)}, t=${bestK.tUs} μs → ${bestK.ratePerMs.toFixed(3)} tok/ms`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：像“买菜凑单，加一件拉低还是拉高均价？”" tag="边际停止" tone="#eab354" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>ΔT ÷ ΔN（再多验 1 个草稿的边际单价）</div>
                  每多验 1 格固定多花 <code>ΔT = 40 μs</code>，期望多拿的词数 <code>ΔN</code> 是前 <code>k</code> 格接受率连乘（越来越小），所以边际成本越往后越贵。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>T ÷ N（当前均耗）与 &lt;</div>
                  只要“新加这一格的边际成本”还低于“当前平均每词耗时”，它就能把均耗继续拉低（值得继续）；一旦反超，立刻停手！
                </div>
              </div>
              <p>
                <strong>k=4 vs k=5 实算对照：</strong>
                k=4 均耗 = <code>360 ÷ 4.320 = 83.3 μs/tok</code>（<strong>12.000 tok/ms</strong>）；
                若硬加第 5 格（接受率 0.50），连乘仅新增 <code>ΔN = 0.98×0.95×0.88×0.72×0.50 = 0.295</code>，边际成本 <code>40 ÷ 0.295 = 135.6 μs/tok &gt; 83.3</code>，立刻拉胯，所以停在 <strong>k = 4</strong>！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
