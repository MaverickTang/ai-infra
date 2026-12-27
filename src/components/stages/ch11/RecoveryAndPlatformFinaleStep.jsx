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
import { FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function RecoveryAndPlatformFinaleStep({ onJumpChapter }) {
  const [deadlineS, setDeadlineS] = useState(20);
  const [gapS, setGapS] = useState(6);

  const retry = calcRetryTree({ deadlineS });
  const rvk = calcRebuildVsKeep({ gapS });

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={5} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>① 单次便宜 ≠ 任务便宜！</strong>
          例 11-8 有限重试树把总成功率拉到 <strong>99.74%</strong>，但先修复再升级要 <code>22 s</code> 超时（4.7% 白花钱）——20s 期限下每按时成功项成本升至 <strong>0.0153 美元</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 等模型快到多少秒就别重建了？</strong>
          重建 vs 驻留的盈亏临界间隔是 <strong>G* = 2.16 s</strong>：等 6s 时重建省内存；一旦模型提速到 <strong>≤ 2s</strong>，保留环境反而更省！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>③ 例 11-9 终局拍板！</strong>
          工具只占 10% 时间（加速 2× 总提速仅 <code>1.05×</code>），模型占 90%（<code>1.82×</code>）。唯一既满足 24s 又装进 358 GiB 的只有：<strong>快速服务 + 每轮重建（12 副本 · 21s · 180 GiB · 8.61 美元/千项）✓</strong>！
        </div>
      </div>

      {/* Lab A: Ex 11-8 Retry Tree Evaluator */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 例 11-8 有限重试树（总期望成本 0.01456 美元 · 总通过 99.74%）</div>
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
        <div className="mono panel-kicker">实验 B · 轮间等待多短时“保留环境”反超“每轮重建”？（临界点 G* = 2.16 s）</div>
        <div className="vlm-slider-row">
          <span className="mono">{`模型等待间隔 G = ${gapS.toFixed(1)} s → 推荐策略：${rvk.winner}`}</span>
          <input type="range" min="0.5" max="9" step="0.5" value={gapS} onChange={(e) => setGapS(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">保持驻留成本</div>
            <div className="vlm-kpi-val" style={{ color: rvk.keepUsd <= rvk.rebuildUsd ? '#63d48c' : '#d4735e' }}>{`${(rvk.keepUsd * 1e5).toFixed(2)}e-5`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">销毁后重建成本</div>
            <div className="vlm-kpi-val" style={{ color: rvk.rebuildUsd < rvk.keepUsd ? '#63d48c' : '#a19f9a' }}>{`${(rvk.rebuildUsd * 1e5).toFixed(2)}e-5`}</div>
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
            tex={String.raw`\overline C_{q,d} = \frac{C_{\mathrm{all}}}{N_{q,d}}, \qquad S = \frac{1}{(1-f) + f/s}`}
            summary="重试失败与超时的尝试照样花钱，全部计入分子 C_all；工具占比仅 10% 时把工具加速 2× 总提速只有 1.05×，必须改 90% 的模型调用（1.82×）！"
          />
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
