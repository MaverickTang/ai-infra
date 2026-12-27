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
import { FormulaStepCard } from '../../FormulaFlow.jsx';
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

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={5} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>① RL 切换顺手换一下就省 24 GiB？</strong>
          H100 可用 <code>74.5 GiB</code>：先载权重+KV 再释训练状态会飙到 <strong>83.3 GiB 爆卡</strong>！改成<strong>先载权重 → 释训练状态 → 最后分 KV</strong>，峰值降回 <strong>59.3 GiB ✓</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 异步 RL 什么时候反而变慢？</strong>
          同步周期 <code>40+16+4=60s</code>，异步压缩到 <code>44s</code>——但过期样本必须少于 26.7%（保留率 <strong>q &gt; 73.3%</strong>）；跌到 <code>70%</code> 有效吞吐反而倒亏 <strong>-4.5%</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>③ 32 vs 48 张 RTX 4090 终极拍板！</strong>
          32 卡算到第 <strong>34.3 天</strong>严重超期；<strong>48 卡仅需 24.6 天（留余量 5.4 天）✓</strong>，且每卡独立 200G 网卡时即便预取失效也能 <code>64.8 s ≤ 67.2 s</code> 稳过！
        </div>
      </div>

      {/* Lab A: RL Pipeline & Async Retention & Shared H100 Swap */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · RL 三阶段瓶颈、共享 H100 切换顺序与异步保留率 q* = 73.3%</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${swapOrder === 'naive' ? 'active' : ''}`} onClick={() => setSwapOrder('naive')}>
            朴素顺序 (83.3 GiB 爆卡 ✗)
          </button>
          <button type="button" className={`seg-btn ${swapOrder === 'safe' ? 'active' : ''}`} onClick={() => setSwapOrder('safe')}>
            先载权重→释训练→分 KV (59.3 GiB ✓)
          </button>
        </div>
        <div className="ch4-bar-list" style={{ marginTop: 8 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: swapOrder === 'safe' ? '#63d48c' : '#d4735e' }}>
                {swapOrder === 'safe' ? '安全切换峰值' : '朴素切换峰值'}
              </strong>
              <span className="mono ch4-bar-sub">H100 80GB 实际可用 74.5 GiB</span>
            </div>
            <div className="ch4-bar-track">
              <div
                className="ch4-bar-fill"
                style={{
                  width: `${Math.min(100, ((swapOrder === 'safe' ? 59.3 : 83.3) / 90) * 100)}%`,
                  background: swapOrder === 'safe' ? '#63d48c' : '#d4735e',
                }}
              />
            </div>
            <div className="ch4-bar-val mono">
              <span style={{ color: swapOrder === 'safe' ? '#63d48c' : '#d4735e' }}>{swapOrder === 'safe' ? '59.3' : '83.3'}</span>
              <span style={{ color: 'var(--ink-subtle)' }}>GiB</span>
            </div>
          </div>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 12 }}>
          <span className="mono">{`异步样本保留率 q = ${(keepQ * 100).toFixed(0)}%（及格线 q* = ${rlAsync.qMinPct.toFixed(1)}%）→ 相对同步 ${rlAsync.gainPct >= 0 ? '+' : ''}${rlAsync.gainPct.toFixed(1)}%`}</span>
          <input type="range" min="0.5" max="1.0" step="0.05" value={keepQ} onChange={(e) => setKeepQ(Number(e.target.value))} />
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>
          {`三阶段木桶对照：生成 12 / 验证 6 / 学习 8 条/s（保留 75%）→ 有效入训 ${rlPipe.rEff.toFixed(1)} 条/s，瓶颈卡在「${rlPipe.bottleneck}」；Routing Replay 记录 Qwen3-30B-A3B 8K×48层×top8 uint16 仅占 6.0 MiB。`}
        </div>
      </div>

      {/* Lab B: 32 vs 48 RTX 4090 30-day Deadline Simulator */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 100B token 30 天工期沙盘（RTX 4090 集群 · 含 5 天计划停顿）</div>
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
        <div className="vlm-slider-row">
          <span className="mono">{`单卡计算效率 MFU = ${mfuPct}%`}</span>
          <input type="range" min="30" max="50" step="2" value={mfuPct} onChange={(e) => setMfuPct(Number(e.target.value))} />
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 8 }}>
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

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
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
        <div className="mono panel-kicker">实验 C · 外推万亿模型（1T 参数 × 20T token · 16,384 卡 · 90 天期限）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mfu1T === 40 ? 'active' : ''}`} onClick={() => setMfu1T(40)}>MFU = 40%</button>
          <button type="button" className={`seg-btn ${mfu1T === 50 ? 'active' : ''}`} onClick={() => setMfu1T(50)}>MFU = 50%</button>
        </div>
        <div className="ch4-bar-list">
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
            tex={String.raw`T_{\mathrm{finish}} = T_0 + \left\lceil \frac{D}{b} \right\rceil t_s (1 + L), \qquad p \ge \left\lceil \frac{6ND}{P\eta T} \right\rceil`}
            summary="MFU 差 10 个百分点（40%→50%），直接决定 16,384 张 B200 训完 1T 模型是 94.2 天超时还是 75.4 天稳过！"
          />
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
