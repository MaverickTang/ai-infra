import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH2_MYTHS,
  CONCURRENCY_PRESETS,
  FIVE_MODEL_LEDGER,
  calcMaxConcurrency,
  calcMaxParams,
} from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

export default function CapacityConcurrencyStep({ onJumpChapter }) {
  const [mode, setMode] = useState('forward'); // 'forward' | 'reverse'
  const [presetId, setPresetId] = useState('4090-qwen8b');
  const [ctx, setCtx] = useState(8192);
  const [wsGiB, setWsGiB] = useState(2);

  // Reverse calculation inputs (matching book Fig 2-34: 24GB 4090, 2GiB ws, 4 reqs @ 8K, BF16 -> 8.51B)
  const [revCapGB, setRevCapGB] = useState(24);
  const [revBatch, setRevBatch] = useState(4);
  const [revBw, setRevBw] = useState(2);

  const preset = CONCURRENCY_PRESETS.find((p) => p.id === presetId) || CONCURRENCY_PRESETS[0];

  const fwd = calcMaxConcurrency({
    capGB: preset.capGB,
    weightGB: preset.weightGB,
    workspaceGiB: wsGiB,
    kvKiBPerTok: preset.kvKiBPerTok,
    ctx,
  });

  const rev = calcMaxParams({
    capGB: revCapGB,
    workspaceGiB: 2,
    batch: revBatch,
    kvKiBPerTok: 144,
    ctx: 8192,
    bW: revBw,
  });

  const pickPreset = (p) => {
    setPresetId(p.id);
    setCtx(p.ctx);
    setWsGiB(p.workspaceGiB);
  };

  // Forward VRAM slot-slicing bar geometry (viewBox 740×120)
  const BAR_X = 20;
  const BAR_Y = 44;
  const BAR_W = 700;
  const BAR_H = 36;
  const G_PER_GI = 1024 ** 3 / 1e9; // 1.073741824

  const fwdWsGB = wsGiB * G_PER_GI;
  const fwdCap = Math.max(preset.capGB, 1);
  const fwdUsedSlotsGB = fwd.bMax * fwd.kvReqGB;
  const fwdRemGB = Math.max(0, fwd.freeGB - fwdUsedSlotsGB);
  const fwdScale = BAR_W / fwdCap;
  const fwdWeightW = Math.min(BAR_W, Math.max(0, preset.weightGB * fwdScale));
  const fwdWsW = Math.min(Math.max(0, BAR_W - fwdWeightW), Math.max(0, fwdWsGB * fwdScale));
  const fwdSlotZoneStart = BAR_X + fwdWeightW + fwdWsW;
  const fwdAvailW = Math.max(0, BAR_X + BAR_W - fwdSlotZoneStart);
  const fwdOneSlotW = fwd.kvReqGB * fwdScale;
  const fwdUsedSlotsW = Math.min(fwdAvailW, Math.max(0, fwdUsedSlotsGB * fwdScale));
  const fwdRemW = Math.max(0, BAR_X + BAR_W - (fwdSlotZoneStart + fwdUsedSlotsW));
  const fwdDrawIndividual = fwd.bMax > 0 && fwd.bMax <= 16;

  // Reverse capacity split bar geometry (viewBox 740×120)
  const revWsGB = 2 * G_PER_GI;
  const revCap = Math.max(revCapGB, 1);
  const revScale = BAR_W / revCap;
  const revWsW = Math.min(BAR_W, revWsGB * revScale);
  const revKvW = Math.min(Math.max(0, BAR_W - revWsW), Math.max(0, rev.kvAllGB * revScale));
  const revWeightW = Math.max(0, BAR_W - revWsW - revKvW);
  const revOverflow = rev.weightBudgetGB < 0;

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={5} />

      {/* Dual-mode Calculator */}
      <div className="panel-box">
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mode === 'forward' ? 'active' : ''}`} onClick={() => setMode('forward')}>
            正推模式：这张卡最多能并发几条请求？（B_max）
          </button>
          <button type="button" className={`seg-btn ${mode === 'reverse' ? 'active' : ''}`} onClick={() => setMode('reverse')}>
            反推模式：给定并发，最多能装多大参数模型？（N_max）
          </button>
        </div>

        {mode === 'forward' ? (
          <>
            <div className="sub-toolbar" style={{ marginBottom: 8 }}>
              {CONCURRENCY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`seg-btn ${presetId === p.id ? 'active' : ''}`}
                  onClick={() => pickPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="stage-grid-2">
              <div className="vlm-slider-row">
                <span className="mono">{`上下文长度 S：${ctx}`}</span>
                <input type="range" min="1024" max="32768" step="1024" value={ctx} onChange={(e) => setCtx(Number(e.target.value))} />
              </div>
              <div className="ctrl-row" style={{ justifyContent: 'space-between' }}>
                <span className="mono ctrl-label">{`工作区：${wsGiB} GiB`}</span>
                <div className="ctrl-pills">
                  {[1, 2, 4].map((w) => (
                    <button key={w} type="button" className={`seg-btn ${wsGiB === w ? 'active' : ''}`} onClick={() => setWsGiB(w)}>
                      {`${w}G`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Forward VRAM Slot-Slicing Bar SVG */}
            <div className="svg-wrap wide-scroll" style={{ marginTop: 10, marginBottom: 10 }}>
              <svg viewBox="0 0 740 120" width="100%" role="img" aria-label="显存切槽条：模型权重、工作区、并发请求槽位与向下取整余数">
                <defs>
                  <pattern id="ch2-cap-rem-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="7" height="7" fill="#181c22" />
                    <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(234,179,84,0.45)" strokeWidth="2.2" />
                  </pattern>
                </defs>

                <text x={BAR_X} y="24" fill="#f2efe9" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
                  {`显存线性切分 · 总容量 ${preset.capGB} GB`}
                </text>
                <text x={BAR_X + BAR_W} y="24" textAnchor="end" fill={fwd.bMax >= 1 ? '#63d48c' : '#d4735e'} fontSize="11" fontFamily="var(--mono)" fontWeight="600">
                  {fwd.freeGB < 0
                    ? `固定占用超出 ${Math.abs(fwd.freeGB).toFixed(2)} GB！`
                    : `⌊${fwd.freeGB.toFixed(2)} ÷ ${fwd.kvReqGB.toFixed(2)}⌋ = ⌊${fwd.rawRatio.toFixed(2)}⌋ → ${fwd.bMax} 槽`}
                </text>

                {/* Base track */}
                <rect x={BAR_X} y={BAR_Y} width={BAR_W} height={BAR_H} rx="4" fill="#14171c" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

                {/* Model weight segment */}
                {fwdWeightW > 0 && (
                  <g>
                    <rect x={BAR_X} y={BAR_Y} width={fwdWeightW} height={BAR_H} fill="#b497f8" fillOpacity="0.88" />
                    {fwdWeightW >= 78 && (
                      <text x={BAR_X + fwdWeightW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#120f1c" fontSize="10.8" fontFamily="var(--mono)" fontWeight="700">
                        {`权重 ${preset.weightGB.toFixed(1)}G`}
                      </text>
                    )}
                  </g>
                )}

                {/* Workspace segment */}
                {fwdWsW > 0 && (
                  <g>
                    <rect x={BAR_X + fwdWeightW} y={BAR_Y} width={fwdWsW} height={BAR_H} fill="#6e7178" fillOpacity="0.9" />
                    {fwdWsW >= 62 && (
                      <text x={BAR_X + fwdWeightW + fwdWsW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontFamily="var(--mono)" fontWeight="600">
                        工作区
                      </text>
                    )}
                  </g>
                )}

                {/* Individual request slots (<=16) or merged block (>16) */}
                {fwdDrawIndividual ? (
                  Array.from({ length: fwd.bMax }).map((_, i) => {
                    const gap = fwdOneSlotW > 8 ? 2 : 0.6;
                    const sx = fwdSlotZoneStart + i * fwdOneSlotW + gap / 2;
                    const sw = Math.max(1.5, fwdOneSlotW - gap);
                    return (
                      <g key={`slot-${i}`}>
                        <rect x={sx} y={BAR_Y + 1} width={sw} height={BAR_H - 2} rx="2" fill="#4fd1c5" fillOpacity="0.9" />
                        {sw >= 28 && (
                          <text x={sx + sw / 2} y={BAR_Y + 22} textAnchor="middle" fill="#081a19" fontSize="9.8" fontFamily="var(--mono)" fontWeight="700">
                            {`#${i + 1}`}
                          </text>
                        )}
                      </g>
                    );
                  })
                ) : (
                  fwd.bMax > 16 && (
                    <g>
                      <rect x={fwdSlotZoneStart} y={BAR_Y + 1} width={fwdUsedSlotsW} height={BAR_H - 2} rx="2" fill="#4fd1c5" fillOpacity="0.9" />
                      {fwdUsedSlotsW >= 54 && (
                        <text x={fwdSlotZoneStart + fwdUsedSlotsW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#081a19" fontSize="10.8" fontFamily="var(--mono)" fontWeight="700">
                          {`×${fwd.bMax} 槽`}
                        </text>
                      )}
                    </g>
                  )
                )}

                {/* Hatched remainder that cannot fit one more slot */}
                {fwd.freeGB >= 0 && fwdRemW > 1 && (
                  <g>
                    <rect
                      x={fwdSlotZoneStart + fwdUsedSlotsW}
                      y={BAR_Y + 1}
                      width={fwdRemW}
                      height={BAR_H - 2}
                      fill="url(#ch2-cap-rem-hatch)"
                      stroke="rgba(234,179,84,0.55)"
                      strokeWidth="0.9"
                    />
                    {fwdRemW >= 62 && (
                      <text x={fwdSlotZoneStart + fwdUsedSlotsW + fwdRemW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
                        {`余 ${fwdRemGB.toFixed(1)}G`}
                      </text>
                    )}
                  </g>
                )}

                {/* Bottom legend row */}
                <rect x={BAR_X} y="97" width="9" height="9" rx="2" fill="#b497f8" />
                <text x={BAR_X + 14} y="105" fill="#d9d6d0" fontSize="10.2" fontFamily="var(--mono)">
                  {`权重 ${preset.weightGB.toFixed(2)} GB`}
                </text>

                <rect x="166" y="97" width="9" height="9" rx="2" fill="#6e7178" />
                <text x="180" y="105" fill="#d9d6d0" fontSize="10.2" fontFamily="var(--mono)">
                  {`工作区 ${fwdWsGB.toFixed(2)} GB`}
                </text>

                <rect x="312" y="97" width="9" height="9" rx="2" fill="#4fd1c5" />
                <text x="326" y="105" fill="#4fd1c5" fontSize="10.2" fontFamily="var(--mono)">
                  {`状态槽 ${fwd.bMax}×${fwd.kvReqGB.toFixed(2)} = ${fwdUsedSlotsGB.toFixed(2)} GB`}
                </text>

                <rect x="556" y="97" width="9" height="9" rx="2" fill="url(#ch2-cap-rem-hatch)" stroke="rgba(234,179,84,0.6)" strokeWidth="0.8" />
                <text x="570" y="105" fill="#eab354" fontSize="10.2" fontFamily="var(--mono)">
                  {`零头余数 ${fwdRemGB.toFixed(2)} GB`}
                </text>
              </svg>
            </div>

            <div className="vlm-kpi-grid">
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">扣固定占用后剩余空间</div>
                <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${fwd.freeGB.toFixed(2)} GB (${fwd.freeGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">单条请求状态占显存</div>
                <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${fwd.kvReqGB.toFixed(2)} GB (${fwd.kvReqGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">最大并发请求数 B_max</div>
                <div className="vlm-kpi-val" style={{ color: fwd.bMax >= 1 ? '#63d48c' : '#d4735e' }}>
                  {`${fwd.bMax} 条`}
                  <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginLeft: 6 }}>
                    {`(⌊${fwd.rawRatio.toFixed(2)}⌋)`}
                  </span>
                </div>
              </div>
            </div>

            <div className="lens-explain" style={{ marginTop: 10 }}>
              <strong style={{ color: 'var(--accent)' }}>实时容量诊断：</strong>
              <span>
                {`当前 S=${ctx.toLocaleString()} tok、工作区 ${wsGiB} GiB 时，剩余自由空间 ${fwd.freeGB.toFixed(2)} GB，单条请求状态 ${fwd.kvReqGB.toFixed(2)} GB → 最多并发 ${fwd.bMax} 条${fwd.bMax === 0 ? '（已装不下 1 条，请缩短 S 或减工作区！）' : `（⌊${fwd.rawRatio.toFixed(2)}⌋）`}。`}
                {ctx === preset.ctx && wsGiB === preset.workspaceGiB ? `（基准案例：${preset.note}）` : ''}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="stage-grid-3">
              <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span className="mono ctrl-label">{`显卡容量 C：${revCapGB} GB`}</span>
                <div className="ctrl-pills">
                  {[24, 32, 80, 96].map((c) => (
                    <button key={c} type="button" className={`seg-btn ${revCapGB === c ? 'active' : ''}`} onClick={() => setRevCapGB(c)}>
                      {`${c}G`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span className="mono ctrl-label">{`目标并发 B：${revBatch} 条`}</span>
                <div className="ctrl-pills">
                  {[1, 4, 8, 16].map((b) => (
                    <button key={b} type="button" className={`seg-btn ${revBatch === b ? 'active' : ''}`} onClick={() => setRevBatch(b)}>
                      {`${b}`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ctrl-pills" style={{ alignItems: 'flex-end' }}>
                {[2, 1, 0.5].map((bw) => (
                  <button key={bw} type="button" className={`seg-btn ${revBw === bw ? 'active' : ''}`} onClick={() => setRevBw(bw)}>
                    {bw === 2 ? 'BF16 (2B)' : bw === 1 ? '8-bit (1B)' : '4-bit (0.5B)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Reverse Capacity Split Bar SVG */}
            <div className="svg-wrap wide-scroll" style={{ marginTop: 10, marginBottom: 10 }}>
              <svg viewBox="0 0 740 120" width="100%" role="img" aria-label="容量反推切分条：总显存扣工作区和 KV 预留后剩余权重预算">
                <text x={BAR_X} y="24" fill="#f2efe9" fontSize="11.5" fontFamily="var(--mono)" fontWeight="600">
                  {`C = ${revCapGB} GB → 工作区 2.15G + ${revBatch}×8K KV + 权重预算`}
                </text>
                <text x={BAR_X + BAR_W} y="24" textAnchor="end" fill={revOverflow ? '#d4735e' : '#63d48c'} fontSize="11" fontFamily="var(--mono)" fontWeight="600">
                  {revOverflow
                    ? `预留已超出 ${Math.abs(rev.weightBudgetGB).toFixed(2)} GB！`
                    : `÷ ${revBw} B/参 → N_max = ${rev.nMaxB.toFixed(2)}B`}
                </text>

                <rect x={BAR_X} y={BAR_Y} width={BAR_W} height={BAR_H} rx="4" fill="#14171c" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

                {/* Workspace 2 GiB (2.15 GB) */}
                {revWsW > 0 && (
                  <g>
                    <rect x={BAR_X} y={BAR_Y} width={revWsW} height={BAR_H} fill="#6e7178" fillOpacity="0.9" />
                    {revWsW >= 62 && (
                      <text x={BAR_X + revWsW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#f2efe9" fontSize="9.8" fontFamily="var(--mono)" fontWeight="600">
                        工作区
                      </text>
                    )}
                  </g>
                )}

                {/* B×K KV Reservation */}
                {revKvW > 0 && (
                  <g>
                    <rect x={BAR_X + revWsW} y={BAR_Y} width={revKvW} height={BAR_H} fill="#4fd1c5" fillOpacity="0.88" />
                    {revBatch > 1 && revBatch <= 16 && revKvW / revBatch >= 10 && Array.from({ length: revBatch - 1 }).map((_, i) => {
                      const lx = BAR_X + revWsW + ((i + 1) * revKvW) / revBatch;
                      return (
                        <line key={`kv-div-${i}`} x1={lx} y1={BAR_Y + 2} x2={lx} y2={BAR_Y + BAR_H - 2} stroke="rgba(8,26,25,0.45)" strokeWidth="1" />
                      );
                    })}
                    {revKvW >= 78 && (
                      <text x={BAR_X + revWsW + revKvW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#081a19" fontSize="10.4" fontFamily="var(--mono)" fontWeight="700">
                        {`KV ${rev.kvAllGB.toFixed(1)}G`}
                      </text>
                    )}
                  </g>
                )}

                {/* Remaining weight budget -> N_max */}
                {revWeightW > 0 && (
                  <g>
                    <rect x={BAR_X + revWsW + revKvW} y={BAR_Y} width={revWeightW} height={BAR_H} fill="#eab354" fillOpacity="0.88" />
                    {revWeightW >= 120 && (
                      <text x={BAR_X + revWsW + revKvW + revWeightW / 2} y={BAR_Y + 22} textAnchor="middle" fill="#1d1506" fontSize="10.8" fontFamily="var(--mono)" fontWeight="700">
                        {`权重预算 ${rev.weightBudgetGB.toFixed(2)}G → ${rev.nMaxB.toFixed(2)}B`}
                      </text>
                    )}
                  </g>
                )}

                {/* Bottom legend row */}
                <rect x={BAR_X} y="97" width="9" height="9" rx="2" fill="#6e7178" />
                <text x={BAR_X + 14} y="105" fill="#d9d6d0" fontSize="10.2" fontFamily="var(--mono)">
                  工作区 2.15 GB (2 GiB)
                </text>

                <rect x="210" y="97" width="9" height="9" rx="2" fill="#4fd1c5" />
                <text x="224" y="105" fill="#4fd1c5" fontSize="10.2" fontFamily="var(--mono)">
                  {`${revBatch} 条 8K KV = ${rev.kvAllGB.toFixed(2)} GB`}
                </text>

                <rect x="444" y="97" width="9" height="9" rx="2" fill={revOverflow ? '#d4735e' : '#eab354'} />
                <text x="458" y="105" fill={revOverflow ? '#d4735e' : '#eab354'} fontSize="10.2" fontFamily="var(--mono)">
                  {`权重预算 ${rev.weightBudgetGB.toFixed(2)} GB (${revBw} B/参)`}
                </text>
              </svg>
            </div>

            <div className="vlm-kpi-grid">
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">KV 预留（按 8K/条, 144 KiB）</div>
                <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${rev.kvAllGB.toFixed(2)} GB (${rev.kvAllGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">留给模型权重的余量</div>
                <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${rev.weightBudgetGB.toFixed(2)} GB`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">单卡最大参数量 N_max</div>
                <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${rev.nMaxB.toFixed(2)}B 参数`}</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 双向容量公式"
        title="展开逐步数学式解析：B_max 为什么一定要向下取整 ⌊·⌋？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="正推：单卡最多同时装几条请求？"
            tone="#63d48c"
            shapeTex={String.raw`\lfloor \cdot \rfloor = \text{向下取整}`}
            tex={String.raw`\begin{aligned}
B_{\max} &= \left\lfloor \frac{M_{\mathrm{free}}}{M_{\mathrm{state/req}}} \right\rfloor \\
M_{\mathrm{free}} &= M_{\mathrm{device}} - M_{\mathrm{weight}} - M_{\mathrm{workspace}}
\end{aligned}`}
            summary="分子先用两个减号把固定占用（权重 + 工作区）扣掉，得到真正能分给聊天的“自由空间”；再除以单条请求的状态大小，最后向下取整——因为剩余空间装“0.53 条请求”没有任何意义！"
            liveStrip={<span className="mono">{`(${preset.capGB} − ${preset.weightGB.toFixed(2)} − ${(wsGiB * 1.07374).toFixed(2)}) ÷ ${fwd.kvReqGB.toFixed(2)} = ${fwd.rawRatio.toFixed(2)} → ${fwd.bMax} 条`}</span>}
          >
            <FormulaDetailFold title="混合注意力别忘了一件大事" tag="避坑" tone="#eab354">
              <p>
                对于 Qwen3.6 或 Kimi K3 这类混合注意力模型，<strong>固定递推矩阵（M_fixed）也是每条请求独享一份的</strong>，必须和 KV 缓存一起算进分母 <code>M_state/req</code> 里！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaStepCard
            step={2}
            total={2}
            title="反推：给定并发，最多能买多大参数模型？"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{Bytes} \div b_W \to \text{参数量}`}
            tex={String.raw`N_{\max} = \frac{C - M_0 - B \times K}{b_W}`}
            summary="把总显存 C 扣掉工作区 M_0 和全部 B 条请求的状态（B×K），剩下多少字节留给模型权重，再除以每个参数占几字节 b_W，就是能塞下的最大参数量！"
            liveStrip={<span className="mono">{`(${revCapGB} − 2.15 − ${rev.kvAllGB.toFixed(2)}) GB ÷ ${revBw} B = ${rev.nMaxB.toFixed(2)}B`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与 4090 反推算例" tag="符号 + 算例" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>C − M_0 − B×K（权重预算）</div><code>24 GB</code> 显卡扣 <code>2 GiB (2.15 GB)</code> 工作区和 4 条 8K KV（<code>4.83 GB</code>），还剩 <code>17.02 GB</code> 装权重。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>b_W（每参数字节数）</div>BF16 占 <code>2 B</code> → <code>17.02 ÷ 2 = 8.51B</code> 参数；若量化到 4-bit（<code>0.5 B</code>），同样显存可装大 4 倍的参数。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Hardcore 5-Model Ledger & 4 Myths */}
      <MathDeepDive
        defaultOpen
        badge="硬核全景总账"
        title="五款现代旗舰模型横向对比表 + 第 2 章四大避坑误区"
      >
        <div className="attn-matrix-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>模型（结构类型）</th>
                <th>逻辑参数</th>
                <th>BF16 权重</th>
                <th>8K Prefill</th>
                <th>8K Decode</th>
                <th>1M Decode</th>
                <th>8K 状态</th>
                <th>1M 状态</th>
              </tr>
            </thead>
            <tbody>
              {FIVE_MODEL_LEDGER.map((m) => (
                <tr key={m.name} className={m.name === 'DeepSeek V4.1 Flash' ? 'is-focus' : ''}>
                  <td>
                    <strong>{m.name}</strong>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-subtle)' }}>{m.type}</div>
                  </td>
                  <td className="mono">{m.params}</td>
                  <td className="mono">{m.bf16GB}</td>
                  <td className="mono">{m.prefill8K}</td>
                  <td className="mono">{m.dec8K}</td>
                  <td className="mono" style={{ color: '#4fd1c5' }}>{m.dec1M}</td>
                  <td className="mono">{m.state8K}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{m.state1M}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mono panel-kicker">第 2 章四大常见认知误区（避坑总结）</div>
        <div className="assumption-grid">
          {CH2_MYTHS.map((item) => (
            <div key={item.myth} className="assumption-card" style={{ cursor: 'default' }}>
              <span className="assumption-old">{`✗ 误区：${item.myth}`}</span>
              <span style={{ fontSize: '0.8rem', color: '#63d48c', lineHeight: 1.6 }}>{`✓ 真相：${item.truth}`}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14 }}>
          <button type="button" className="ctrl-btn primary" onClick={() => onJumpChapter?.('ch3')}>
            接着看第 3 章：加上时间轴与排队 <ArrowRight size={14} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
