import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH10_DECISION_LEDGER,
  DESIGN_32_VS_48_ROWS,
  calcDesignCase,
  calcRlAsyncCycle,
  calcRlPipeline,
  calcScale1T,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

export default function RlAndDeadlineFinaleStep({ onJumpChapter }) {
  const [keepQ, setKeepQ] = useState(0.8);
  const [swapOrder, setSwapOrder] = useState('safe'); // 'naive' | 'safe'
  const [gpus, setGpus] = useState(48);
  const [mfuPct, setMfuPct] = useState(40);
  const [prefetch, setPrefetch] = useState(true);
  const [sharedNic, setSharedNic] = useState(false);
  const [mfu1T, setMfu1T] = useState(40);

  const rlPipe = calcRlPipeline({ rGen: 12, rVer: 6, rLearn: 8, keepQ: 0.75 });
  const rlAsync = calcRlAsyncCycle({ keepQ });
  const dc = calcDesignCase({ gpus, mfuPct, prefetch, sharedNic });
  const scale1T = calcScale1T({ paramsT: 1, tokensT: 20, mfuPct: mfu1T, gpus: 16384 });

  // RL train->infer swap 4-step memory ladder (42.9 + 16.4 = 59.3; + 24.0 = 83.3; cap 74.5 GiB)
  const swapSteps =
    swapOrder === 'naive'
      ? [
          { title: '① 训练常驻', sub: '起点', train: 42.9, inf: 0, kv: 0, total: 42.9, tag: '42.9G' },
          { title: '② +载推理权重', sub: '共存', train: 42.9, inf: 16.4, kv: 0, total: 59.3, tag: '59.3G' },
          { title: '③ +分 KV 池', sub: '冲破红线', train: 42.9, inf: 16.4, kv: 24.0, total: 83.3, tag: '83.3G ✗ OOM', oom: true },
          { title: '④ 释放训练', sub: '已崩溃', train: 0, inf: 16.4, kv: 24.0, total: 40.4, tag: '40.4G (晚了)', faded: true },
        ]
      : [
          { title: '① 训练常驻', sub: '起点', train: 42.9, inf: 0, kv: 0, total: 42.9, tag: '42.9G' },
          { title: '② +载推理权重', sub: '峰值水位', train: 42.9, inf: 16.4, kv: 0, total: 59.3, tag: '59.3G 峰值' },
          { title: '③ 先释放训练', sub: '主动回落', train: 0, inf: 16.4, kv: 0, total: 16.4, tag: '16.4G' },
          { title: '④ +分 KV 池', sub: '安全切换', train: 0, inf: 16.4, kv: 24.0, total: 40.4, tag: '40.4G ✓', ok: true },
        ];
  const sPadL = 56;
  const sPadR = 24;
  const sPadT = 26;
  const sPadB = 34;
  const sW = 740 - sPadL - sPadR;
  const sH = 158 - sPadT - sPadB;
  const sMax = 94;
  const syMem = (v) => sPadT + sH - (v / sMax) * sH;
  const shMem = (v) => (v / sMax) * sH;
  const capY = syMem(74.5);

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          最后把所有约束叠到真实拍板上：RL 训推切换改一下释放顺序就能从爆卡 <code>83.3 GiB</code> 降回 <strong>59.3 GiB</strong>，异步 RL 若样本保留率跌破 <strong>q* = 73.3%</strong> 反而比同步更慢；而在 30 天内训完 100B token，32 张 4090 要 <strong>34.3 天</strong>超时，<strong>48 张（24.6 天）</strong>才是唯一稳过方案。
        </p>
        <div className="step-lead-meta">
          <span><code>RL</code>（Reinforcement Learning，强化学习后训练）</span>
          <span><code>Rollout</code>（推理生成回答样本）/ <code>Routing Replay</code>（记录 MoE 路由索引供训练复现）</span>
          <span><code>MFU</code>（Model FLOPs Utilization，模型算力利用率）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何“顺序”和“保留率”比买卡更关键？</strong>
          <p>RL 后训练要反复在“推理生成（Rollout）”和“梯度更新”之间切换。如果还没释放旧训练状态就把权重与 KV 池全堆进 HBM，瞬间冲到 <code>83.3 GiB</code> 爆卡；改一下顺序（先载推理权重 → 释放训练 → 再分 KV 池）峰值只有 <code>59.3 GiB</code>。而异步 RL 虽然把生成与学习重叠，但如果策略过时导致样本保留率 <code>q &lt; 73.3%</code>，白算的废样本反而拖慢有效进度。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#63d48c' }}>破局机制与工程代价</strong>
          <p>真实工期估算永远不能只拿理论算力除：必须把计划停顿 <code>T_0</code>（5 天调试）、Checkpoint 保存与故障重做损耗 <code>(1 + L)</code>、以及网络预取失效暴露出来的等待全算进总账。外推到万亿参数规模时，MFU 从 40% 提升到 50%，就能让 16,384 张 B200 从超时（94.2 天）变为稳稳过线（75.4 天）。</p>
        </div>
      </div>

      {/* Lab A: RL Pipeline & Async Retention & Shared H100 Swap */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · RL 三阶段瓶颈、共享 H100 切换顺序与异步保留率 q* = 73.3%</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${swapOrder === 'naive' ? 'active' : ''}`} onClick={() => setSwapOrder('naive')}>
            朴素顺序 (83.3 GiB 爆卡 ✗)
          </button>
          <button type="button" className={`seg-btn ${swapOrder === 'safe' ? 'active' : ''}`} onClick={() => setSwapOrder('safe')}>
            先载权重→释训练→分 KV (59.3 GiB ✓)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 158" width="100%" role="img" aria-label="RL训推切换四步显存水位阶梯图">
            <g fontSize="9" fontFamily="var(--mono)">
              <rect x={sPadL} y="7" width="10" height="8" rx="2" fill="#7ab3f8" fillOpacity="0.85" />
              <text x={sPadL + 14} y="14" fill="#a19f9a">训练常驻 42.9G</text>
              <rect x={sPadL + 112} y="7" width="10" height="8" rx="2" fill="#b497f8" fillOpacity="0.85" />
              <text x={sPadL + 126} y="14" fill="#a19f9a">推理权重 16.4G</text>
              <rect x={sPadL + 224} y="7" width="10" height="8" rx="2" fill="#52d1a0" fillOpacity="0.85" />
              <text x={sPadL + 238} y="14" fill="#a19f9a">KV 池 24.0G</text>
              <line x1="560" y1="11" x2="578" y2="11" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.6" />
              <text x="583" y="14" fill="#d4735e" fontWeight="700">H100 可用红线 74.5 GiB</text>
            </g>

            {[0, 25, 50, 74.5].map((tick) => (
              <g key={tick}>
                <line
                  x1={sPadL}
                  y1={syMem(tick)}
                  x2={740 - sPadR}
                  y2={syMem(tick)}
                  stroke={tick === 74.5 ? '#d4735e' : 'rgba(255,255,255,0.08)'}
                  strokeWidth={tick === 74.5 ? 1.6 : 1}
                  strokeDasharray={tick === 74.5 ? '5 3' : undefined}
                />
                <text
                  x={sPadL - 7}
                  y={syMem(tick) + 3}
                  textAnchor="end"
                  fill={tick === 74.5 ? '#d4735e' : '#8c8a85'}
                  fontSize="8.8"
                  fontFamily="var(--mono)"
                  fontWeight={tick === 74.5 ? '700' : '400'}
                >
                  {`${tick}G`}
                </text>
              </g>
            ))}

            {swapSteps.map((st, idx) => {
              const slotW = sW / 4;
              const cx = sPadL + idx * slotW + slotW / 2;
              const barW = 92;
              const bx = cx - barW / 2;
              const baseBottom = sPadT + sH;
              const trainH = shMem(st.train);
              const infH = shMem(st.inf);
              const kvH = shMem(st.kv);
              const topY = syMem(st.total);
              const opa = st.faded ? 0.36 : 0.88;

              return (
                <g key={st.title}>
                  {idx < 3 && (
                    <text
                      x={sPadL + (idx + 1) * slotW}
                      y={sPadT + sH / 2 + 4}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.34)"
                      fontSize="13"
                      fontFamily="var(--mono)"
                    >
                      →
                    </text>
                  )}

                  {st.train > 0 && (
                    <g>
                      <rect x={bx} y={baseBottom - trainH} width={barW} height={trainH} rx="2" fill="#7ab3f8" fillOpacity={opa} />
                      {trainH >= 15 && (
                        <text x={cx} y={baseBottom - trainH / 2 + 3} textAnchor="middle" fill="#0b0b0c" fontSize="8.6" fontFamily="var(--mono)" fontWeight="700">
                          {`${st.train}`}
                        </text>
                      )}
                    </g>
                  )}

                  {st.inf > 0 && (
                    <g>
                      <rect x={bx} y={baseBottom - trainH - infH} width={barW} height={infH} rx="2" fill="#b497f8" fillOpacity={opa} stroke="#0b0b0c" strokeWidth="0.6" />
                      {infH >= 14 && (
                        <text x={cx} y={baseBottom - trainH - infH / 2 + 3} textAnchor="middle" fill="#0b0b0c" fontSize="8.4" fontFamily="var(--mono)" fontWeight="700">
                          {`${st.inf}`}
                        </text>
                      )}
                    </g>
                  )}

                  {st.kv > 0 && (
                    <g>
                      <rect
                        x={bx}
                        y={baseBottom - trainH - infH - kvH}
                        width={barW}
                        height={kvH}
                        rx="2"
                        fill={st.oom ? '#d4735e' : '#52d1a0'}
                        fillOpacity={opa}
                        stroke="#0b0b0c"
                        strokeWidth="0.6"
                      />
                      {kvH >= 15 && (
                        <text x={cx} y={baseBottom - trainH - infH - kvH / 2 + 3} textAnchor="middle" fill="#0b0b0c" fontSize="8.6" fontFamily="var(--mono)" fontWeight="700">
                          {`${st.kv.toFixed(1)}`}
                        </text>
                      )}
                    </g>
                  )}

                  {st.oom && (
                    <rect
                      x={bx - 2}
                      y={topY - 2}
                      width={barW + 4}
                      height={capY - topY + 2}
                      rx="3"
                      fill="none"
                      stroke="#d4735e"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}

                  <text
                    x={cx}
                    y={Math.max(24, topY - 6)}
                    textAnchor="middle"
                    fill={st.oom ? '#d4735e' : st.ok ? '#63d48c' : st.faded ? '#8c8a85' : '#e8e6e1'}
                    fontSize="9.2"
                    fontFamily="var(--mono)"
                    fontWeight="700"
                  >
                    {st.tag}
                  </text>

                  <text x={cx} y="138" textAnchor="middle" fill={st.oom ? '#d4735e' : '#d2d0cb'} fontSize="9.3" fontFamily="var(--mono)" fontWeight="600">
                    {st.title}
                  </text>
                  <text x={cx} y="150" textAnchor="middle" fill="#8c8a85" fontSize="8.4" fontFamily="var(--mono)">
                    {st.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 8 }}>
          <span className="mono">{`异步样本保留率 q = ${(keepQ * 100).toFixed(0)}%（及格线 q* = ${rlAsync.qMinPct.toFixed(1)}%）→ 相对同步 ${rlAsync.gainPct >= 0 ? '+' : ''}${rlAsync.gainPct.toFixed(1)}%`}</span>
          <input type="range" min="0.5" max="1.0" step="0.05" value={keepQ} onChange={(e) => setKeepQ(Number(e.target.value))} />
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 4 }}>
          {`三阶段木桶对照：生成 12 / 验证 6 / 学习 8 条/s（保留 75%）→ 有效入训 ${rlPipe.rEff.toFixed(1)} 条/s，瓶颈卡在「${rlPipe.bottleneck}」；Routing Replay 记录 Qwen3-30B-A3B 8K×48层×top8 uint16 仅占 6.0 MiB。`}
        </div>
      </div>

      {/* Lab B: 32 vs 48 RTX 4090 30-day Deadline Simulator */}
      <div className="panel-box">
        <div className="mono panel-kicker">工期推演 · 100B token 30 天工期沙盘（RTX 4090 集群 · 含 5 天计划停顿）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${gpus === 32 ? 'active' : ''}`} onClick={() => setGpus(32)}>32 卡 (4 台)</button>
          <button type="button" className={`seg-btn ${gpus === 48 ? 'active' : ''}`} onClick={() => setGpus(48)}>48 卡 (6 台)</button>
          <button type="button" className={`seg-btn ${prefetch ? 'active' : ''}`} onClick={() => setPrefetch((v) => !v)}>
            {prefetch ? 'ZeRO-3 预取有效 (0.08s)' : '预取失效 (暴露全链路)'}
          </button>
          <button type="button" className={`seg-btn ${sharedNic ? 'active' : ''}`} onClick={() => setSharedNic((v) => !v)}>
            {sharedNic ? '8 卡共用 1 张 200G' : '每卡独立 1 张 200G'}
          </button>
        </div>
        <div className="sub-toolbar" style={{ marginTop: 4, marginBottom: 4 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>{`单卡计算效率 MFU = ${mfuPct}%：`}</span>
          {[34, 40, 46, 50].map((v) => (
            <button key={v} type="button" className={`seg-btn ${mfuPct === v ? 'active' : ''}`} onClick={() => setMfuPct(v)}>
              {`${v}%`}
            </button>
          ))}
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 6 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${Math.min(100, (dc.baseDays / 42) * 100)}%`, background: '#7ab3f8' }} />
            <div style={{ width: `${Math.min(100, ((dc.baseDays * dc.overheadPct) / 100 / 42) * 100)}%`, background: '#eab354' }} />
            <div style={{ width: `${Math.min(100, (5 / 42) * 100)}%`, background: '#8c8a85' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#7ab3f8' }}>{`■ 基础训练 ${dc.baseDays.toFixed(1)}d`}</span>
            <span style={{ color: '#eab354' }}>{`■ 恢复开销 +${dc.overheadPct.toFixed(2)}%`}</span>
            <span style={{ color: '#a19f9a' }}>■ 计划停顿 5.0d</span>
            <span style={{ color: dc.meets30d ? '#63d48c' : '#d4735e', fontWeight: 700 }}>
              {`总计 ${dc.finishDays.toFixed(1)} 天 ${dc.meets30d ? '✓ 达标' : '✗ 超期'}`}
            </span>
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 8 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每步总耗时 t_s</div>
            <div className="vlm-kpi-val" style={{ color: dc.stepS <= dc.maxStepS ? '#63d48c' : '#d4735e' }}>{`${dc.stepS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每步允许上限</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${dc.maxStepS.toFixed(1)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">显存峰值 (上限 22G)</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${dc.memUsedGiB.toFixed(1)} GiB`}</div>
          </div>
        </div>
      </div>

      {/* Lab C: 1T Dense 20T Tokens on 16,384 GPUs */}
      <div className="panel-box">
        <div className="mono panel-kicker">规模外推 · 万亿模型（1T 参数 × 20T token · 16,384 卡 · 90 天期限）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mfu1T === 40 ? 'active' : ''}`} onClick={() => setMfu1T(40)}>MFU = 40%</button>
          <button type="button" className={`seg-btn ${mfu1T === 50 ? 'active' : ''}`} onClick={() => setMfu1T(50)}>MFU = 50%</button>
        </div>
        <div className="ch4-bar-list" style={{ marginTop: 6 }}>
          {scale1T.map((s) => (
            <div key={s.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: s.color }}>{s.name}</strong>
                <span className="mono ch4-bar-sub">{`90 天需 ${s.reqGpus90d.toLocaleString()} 张`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${Math.min(100, (s.days / 700) * 100)}%`, background: s.meets90d ? '#63d48c' : s.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: s.meets90d ? '#63d48c' : s.color }}>{`${s.days.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>{s.meets90d ? 'd ✓' : 'd'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：一阶完成时间与 1T 算力下界">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="工期总账与 6ND 卡数边界"
            tone="#d4735e"
            shapeTex={String.raw`\text{days}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{finish}} &= T_0 + \left\lceil \frac{D}{b} \right\rceil t_s (1 + L) \\
p &\ge \left\lceil \frac{6ND}{P\eta T} \right\rceil
\end{aligned}`}
            summary="MFU 差 10 个百分点（40%→50%），直接决定 16,384 张 B200 训完 1T 模型是 94.2 天超时还是 75.4 天稳过！"
          >
            <FormulaDetailFold title="符号逐项拆解：公式里每一项对应现实中的哪笔开销？" tag="工期拆账" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>T_0</code></strong>：不可避免的计划停顿时间（如本节留出的 <code>5 天</code> 调试、参数切换与数据核验）。</li>
                <li><strong><code>⌈D / b⌉ · t_s</code></strong>：总 token 数 <code>D</code> 除以全局 batch <code>b</code>（向上取整）得出训练总步数，乘以每步实测耗时 <code>t_s</code>。</li>
                <li><strong><code>(1 + L)</code></strong>：叠加 Checkpoint 保存与故障重做的平均附加时间损失比例（来自上一节的 Young-Daly 模型）。</li>
                <li><strong><code>6ND / (P η T)</code></strong>：Dense Transformer 每 token 每参数训练约 <code>6</code> FLOPs（前向 2 + 反向 4），除以单卡峰值算力 <code>P</code>、实测效率 <code>η</code>（MFU）与可用总秒数 <code>T</code>，向上取整即为最少卡数下界。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 10 Dual Ledger */}
      <MathDeepDive defaultOpen badge="默认展开 · 第 10 章终极双表" title="32 vs 48 张 RTX 4090 设计总账 & 第 10 章八项训练决策表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>设计项（100B token · 30 天期限）</th>
                <th>32 卡方案</th>
                <th>48 卡方案（推荐）</th>
              </tr>
            </thead>
            <tbody>
              {DESIGN_32_VS_48_ROWS.map((r) => (
                <tr key={r.item}>
                  <td><strong>{r.item}</strong></td>
                  <td className="mono">{r.c32}</td>
                  <td className="mono" style={{ color: '#63d48c' }}>{r.c48}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>决策主题</th>
                <th>基准设定</th>
                <th>核心数字</th>
                <th>工程结论</th>
              </tr>
            </thead>
            <tbody>
              {CH10_DECISION_LEDGER.map((r) => (
                <tr key={r.topic}>
                  <td><strong>{r.topic}</strong></td>
                  <td className="mono">{r.metric}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{r.result}</td>
                  <td>{r.tip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 11 章《资源调度与运行环境》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              训练和推理作业都要争同一池机器！下一步看清 Agent 工具沙箱、微虚拟机快照恢复与多任务共享调度。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch11')}>
            <span>前往第 11 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
