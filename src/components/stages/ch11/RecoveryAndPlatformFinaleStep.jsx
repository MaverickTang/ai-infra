import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH11_DECISION_LEDGER,
  EX119_SCHEMES,
  RETRY_BRANCHES,
  calcRebuildVsKeep,
  calcRetryTree,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function RecoveryAndPlatformFinaleStep({ onJumpChapter }) {
  const [deadlineS, setDeadlineS] = useState(20);
  const [gapS, setGapS] = useState(6);

  const retry = calcRetryTree({ deadlineS });
  const rvk = calcRebuildVsKeep({ gapS });
  const onTimeCount = RETRY_BRANCHES.filter((b) => b.pass && b.timeS <= deadlineS).length;
  const fixGroupOk = RETRY_BRANCHES.slice(1, 4).some((b) => b.pass && b.timeS <= deadlineS);
  const escGroupOk = RETRY_BRANCHES.slice(4, 6).some((b) => b.pass && b.timeS <= deadlineS);

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          有限重试树虽能把总成功率拉到 <strong>99.74%</strong>，但超时的失败分支照样烧钱，让 20s 期限下的“每按时成功成本”升至 <strong>0.0153 美元</strong>；模型间隔短于 <strong>G* = 2.16 s</strong> 时则不必折腾每轮重建。在例 11-9 代码修复平台里，工具只占 10% 时间，唯一既达标 24s 又装进 358 GiB 的方案是<strong>快速服务 + 每轮重建（21s · 180 GiB）</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>Amdahl 定律</code>（Amdahl's Law，整体加速上限由未优化部分占比决定）</span>
          <span><code>SLO / SLA</code>（Service Level Objective / Agreement，服务等级目标与协议）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#d4735e' }}>底层原理：为何“总成功率 99.74%”会掩盖真实损失？</strong>
          <p>重试与升级虽然能救回大部分失败任务，但每多试一次都在累加耗时和账单。只要某条“最终成功”的分支跑过了业务截止期限（比如 <code>20 s</code>），它对用户来说就是一次超时失败，但你仍然得为它付全款——分母变小、分子不变，单价自然往上飙。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#63d48c' }}>破局机制与工程代价</strong>
          <p>用<strong>Amdahl 定律</strong>把精力放在占比最大的时间段上：在代码修复平台里，工具执行仅占 <code>10%</code>，哪怕把它加速 2× 总耗时也只快 <code>1.05×</code>；真正决定 24s 生死与 358 GiB 内存上限的是占比 <code>90%</code> 的模型服务延迟与沙箱驻留策略。</p>
        </div>
      </div>

      {/* Lab A: Ex 11-8 Retry Tree Evaluator */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 例 11-8 有限重试树（总期望成本 0.01456 美元 · 总通过 99.74%）</div>
        <div className="sub-toolbar">
          {[14, 18, 20, 22].map((d) => (
            <button key={d} type="button" className={`seg-btn ${deadlineS === d ? 'active' : ''}`} onClick={() => setDeadlineS(d)}>
              {`评价期限 ${d} s`}
            </button>
          ))}
        </div>
        <div className="vlm-kpi-grid" style={{ marginBottom: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`${deadlineS}s 按时通过率`}</div>
            <div className="vlm-kpi-val" style={{ color: retry.onTimePct >= 95 ? '#63d48c' : '#d4735e' }}>{`${retry.onTimePct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每通过任务均价</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${retry.costPerPassUsd.toFixed(4)}`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每按时通过均价</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${retry.costPerOnTimeUsd.toFixed(4)}`}</div>
          </div>
        </div>
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 740 206" width="100%" role="img" aria-label="例 11-8 有限重试分支树">
            {/* Column headers */}
            <g fontSize="8.8" fontFamily="var(--mono)" fill="#8c8a85">
              <text x="12" y="14">根节点</text>
              <text x="236" y="14">分支路径</text>
              <text x="428" y="14" textAnchor="end">概率</text>
              <text x="478" y="14" textAnchor="end">成本</text>
              <text x="514" y="14" textAnchor="end">耗时</text>
              <text x="570" y="14" textAnchor="end">{`${deadlineS}s 判定`}</text>
              <text x="661" y="14" textAnchor="middle">汇总结果</text>
            </g>

            {/* Tree connectors: Root (144, 105) -> direct / Fix hub / Escalate hub */}
            <path
              d="M144,105 C180,105 186,34 228,34"
              fill="none"
              stroke={RETRY_BRANCHES[0].pass && RETRY_BRANCHES[0].timeS <= deadlineS ? '#63d48c' : '#d4735e'}
              strokeWidth="1.6"
            />
            <path
              d="M144,105 C164,105 164,94 180,94"
              fill="none"
              stroke={fixGroupOk ? '#63d48c' : '#6c6a66'}
              strokeWidth="1.4"
            />
            <path
              d="M144,105 C164,105 164,169 180,169"
              fill="none"
              stroke={escGroupOk ? '#63d48c' : '#6c6a66'}
              strokeWidth="1.4"
            />

            {/* Intermediate hub nodes */}
            <circle cx="180" cy="94" r="3" fill={fixGroupOk ? '#63d48c' : '#6c6a66'} />
            <text x="176" y="84" textAnchor="middle" fill="#a19f9a" fontSize="8" fontFamily="var(--mono)">修复</text>
            <circle cx="180" cy="169" r="3" fill={escGroupOk ? '#63d48c' : '#6c6a66'} />
            <text x="176" y="182" textAnchor="middle" fill="#a19f9a" fontSize="8" fontFamily="var(--mono)">升级</text>

            {/* Root node */}
            <rect x="12" y="82" width="132" height="46" rx="5" fill="#17171a" stroke="#7ab3f8" strokeWidth="1.4" />
            <text x="78" y="102" textAnchor="middle" fill="#f2efe9" fontSize="10.2" fontFamily="var(--mono)" fontWeight="600">
              首次尝试
            </text>
            <text x="78" y="118" textAnchor="middle" fill="#7ab3f8" fontSize="8.9" fontFamily="var(--mono)">
              10s · $0.010
            </text>

            {/* 6 Leaf branches from RETRY_BRANCHES */}
            {RETRY_BRANCHES.map((b, idx) => {
              const ly = 22 + idx * 30;
              const cy = ly + 12;
              const ok = b.pass && b.timeS <= deadlineS;
              const isTimeout = b.pass && b.timeS > deadlineS;
              const stroke = ok ? '#63d48c' : isTimeout ? '#d4735e' : '#6c6a66';
              const fill = ok ? 'rgba(99,212,140,0.14)' : isTimeout ? 'rgba(212,115,94,0.15)' : 'rgba(140,138,133,0.10)';
              const statusText = ok ? '按时 ✓' : isTimeout ? '超时 ✗' : '失败 ✗';
              const hubPath = idx >= 1 && idx <= 3
                ? `M180,94 C202,94 204,${cy} 228,${cy}`
                : idx >= 4
                  ? `M180,169 C202,169 204,${cy} 228,${cy}`
                  : null;
              return (
                <g key={b.id}>
                  {hubPath && (
                    <path d={hubPath} fill="none" stroke={stroke} strokeWidth="1.4" strokeDasharray={ok ? undefined : '3 2'} />
                  )}
                  <rect x="228" y={ly} width="352" height="24" rx="3.5" fill={fill} stroke={stroke} strokeWidth="1.1" />
                  <text x="236" y={cy + 3.5} fill={ok ? '#f2efe9' : '#c9c6c0'} fontSize="9.2" fontFamily="var(--mono)">
                    {b.path}
                  </text>
                  <text x="428" y={cy + 3.5} textAnchor="end" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
                    {`${(b.prob * 100).toFixed(2)}%`}
                  </text>
                  <text x="478" y={cy + 3.5} textAnchor="end" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
                    {`$${b.cost.toFixed(3)}`}
                  </text>
                  <text x="514" y={cy + 3.5} textAnchor="end" fill={isTimeout ? '#d4735e' : '#f2efe9'} fontSize="8.8" fontFamily="var(--mono)">
                    {`${b.timeS}s`}
                  </text>
                  <text x="570" y={cy + 3.5} textAnchor="end" fill={stroke} fontSize="8.8" fontFamily="var(--mono)" fontWeight="600">
                    {statusText}
                  </text>
                  <line
                    x1="580"
                    y1={cy}
                    x2="594"
                    y2={cy}
                    stroke={ok ? '#63d48c' : '#3a3a40'}
                    strokeWidth={ok ? '1.6' : '1'}
                    strokeDasharray={ok ? undefined : '2 2'}
                  />
                </g>
              );
            })}

            {/* Right vertical summary card */}
            <rect
              x="594"
              y="22"
              width="134"
              height="174"
              rx="5"
              fill="#141417"
              stroke={retry.onTimePct >= 95 ? '#63d48c' : '#d4735e'}
              strokeWidth="1.4"
            />
            <text x="661" y="42" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
              {`评价期限 ≤ ${deadlineS} s`}
            </text>
            <text x="661" y="61" textAnchor="middle" fill="#f2efe9" fontSize="10" fontFamily="var(--mono)" fontWeight="600">
              按时通过率
            </text>
            <text
              x="661"
              y="88"
              textAnchor="middle"
              fill={retry.onTimePct >= 95 ? '#63d48c' : '#d4735e'}
              fontSize="20"
              fontFamily="var(--mono)"
              fontWeight="700"
            >
              {`${retry.onTimePct.toFixed(2)}%`}
            </text>
            <line x1="612" y1="102" x2="710" y2="102" stroke="rgba(255,255,255,0.1)" />
            <text x="661" y="120" textAnchor="middle" fill="#a19f9a" fontSize="8.5" fontFamily="var(--mono)">
              {`总通过 ${retry.passPct.toFixed(2)}%`}
            </text>
            <text x="661" y="138" textAnchor="middle" fill="#7ab3f8" fontSize="8.6" fontFamily="var(--mono)">
              {`期望 $${retry.expCostUsd.toFixed(4)}`}
            </text>
            <text x="661" y="156" textAnchor="middle" fill="#eab354" fontSize="8.6" fontFamily="var(--mono)">
              {`按时 $${retry.costPerOnTimeUsd.toFixed(4)}`}
            </text>
            <rect
              x="612"
              y="167"
              width="98"
              height="18"
              rx="3"
              fill={retry.onTimePct >= 95 ? 'rgba(99,212,140,0.14)' : 'rgba(212,115,94,0.14)'}
              stroke={retry.onTimePct >= 95 ? '#63d48c' : '#d4735e'}
              strokeWidth="0.9"
            />
            <text
              x="661"
              y="179"
              textAnchor="middle"
              fill={retry.onTimePct >= 95 ? '#63d48c' : '#d4735e'}
              fontSize="8.5"
              fontFamily="var(--mono)"
            >
              {`${onTimeCount} / 6 分支按时`}
            </text>
          </svg>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>执行分支路径</th>
                <th>概率</th>
                <th>累计成本</th>
                <th>耗时</th>
                <th>{`${deadlineS}s 达标`}</th>
              </tr>
            </thead>
            <tbody>
              {RETRY_BRANCHES.map((b) => {
                const ok = b.pass && b.timeS <= deadlineS;
                return (
                  <tr key={b.id}>
                    <td>{b.path}</td>
                    <td className="mono">{`${(b.prob * 100).toFixed(2)}%`}</td>
                    <td className="mono">{`${b.cost.toFixed(3)}`}</td>
                    <td className="mono">{`${b.timeS} s`}</td>
                    <td className="mono" style={{ color: ok ? '#63d48c' : '#d4735e' }}>{ok ? '是 ✓' : '否 ✗'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lab B: Rebuild vs Keep Crossover G* = 2.16 s */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 轮间等待多短时“保留环境”反超“每轮重建”？（临界点 G* = 2.16 s）</div>
        <div className="vlm-slider-row">
          <span className="mono">{`模型等待间隔 G = ${gapS.toFixed(1)} s → 推荐策略：${rvk.winner}`}</span>
          <input type="range" min="0.5" max="9" step="0.5" value={gapS} onChange={(e) => setGapS(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">保持驻留成本</div>
            <div className="vlm-kpi-val" style={{ color: rvk.keepUsd <= rvk.rebuildUsd ? '#63d48c' : '#d4735e' }}>
              {`$${(rvk.keepUsd * 1e4).toFixed(2)} / 万次`}
            </div>
            <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
              {`(${(rvk.keepUsd * 1e5).toFixed(2)}e-5 USD/次)`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">销毁后重建成本</div>
            <div className="vlm-kpi-val" style={{ color: rvk.rebuildUsd < rvk.keepUsd ? '#63d48c' : '#a19f9a' }}>
              {`$${(rvk.rebuildUsd * 1e4).toFixed(2)} / 万次`}
            </div>
            <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
              {`(${(rvk.rebuildUsd * 1e5).toFixed(2)}e-5 USD/次)`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">临界间隔 G*</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${rvk.gStarS.toFixed(2)} s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：按时成功成本与重建临界间隔">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="有效任务单价与 Amdahl 加速"
            tone="#d4735e"
            shapeTex={String.raw`\text{USD / task}`}
            tex={String.raw`\begin{aligned}
\overline C_{q,d} &= \frac{C_{\mathrm{all}}}{N_{q,d}} \\
S &= \frac{1}{(1-f) + f/s}
\end{aligned}`}
            summary="重试失败与超时的尝试照样花钱，全部计入分子 C_all；工具占比仅 10% 时把工具加速 2× 总提速只有 1.05×，必须改 90% 的模型调用（1.82×）！"
          >
            <FormulaDetailFold title="符号逐项拆解：为何必须用“按时成功数”做分母？" tag="指标纠偏" tone="#d4735e" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>C_all</code>（总账单）</strong>：包括一次成功、修复后成功、升级后成功以及所有失败/超时分支花掉的每一分钱，一条都不能漏。</li>
                <li><strong><code>N<sub>q,d</sub></code>（有效交付数）</strong>：只计数<strong>同时</strong>满足质量达标 <code>q</code> 和截止期限 <code>d</code> 的任务数。超时作废的分支从分母剔除，真实单价立刻升高。</li>
                <li><strong>Amdahl <code>1 / [(1 − f) + f/s]</code></strong>：<code>f</code> 是被优化部分占总时间的比例，<code>s</code> 是该部分的加速倍数。<code>f = 0.1, s = 2</code> 时总加速仅 <code>1.05×</code>，必须先攻占大头 <code>f = 0.9</code> 的模型调用。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 11 Dual Ledger */}
      <MathDeepDive defaultOpen badge="默认展开 · 第 11 章终极双表" title="例 11-9 代码修复平台四方案总账 & 第 11 章八项决策表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>方案</th>
                <th>耗时</th>
                <th>CPU·秒</th>
                <th>平台平均内存</th>
                <th>千项成本</th>
                <th>按时通过率</th>
              </tr>
            </thead>
            <tbody>
              {EX119_SCHEMES.map((r) => (
                <tr key={r.name}>
                  <td><strong style={{ color: r.color }}>{r.name}</strong></td>
                  <td className="mono">{r.time}</td>
                  <td className="mono">{r.cpu}</td>
                  <td className="mono">{r.memAvg}</td>
                  <td className="mono">{r.cost1k}</td>
                  <td className="mono" style={{ color: r.ok ? '#63d48c' : '#8c8a85' }}>{r.onTime}</td>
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
                <th>工程要点</th>
              </tr>
            </thead>
            <tbody>
              {CH11_DECISION_LEDGER.map((r) => (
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
            <strong>最后一站 · 第 12 章《端边云协同》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              云端机房全打通了！收官章把视角拉回手机、笔记本与边缘盒子，完成 12 章 AI Infra 完整拼图。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch12')}>
            <span>前往第 12 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
