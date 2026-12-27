import { useState } from 'react';
import {
  PLACEMENT_OPTIONS,
  calcConditionalRemain,
  calcRolloutEgress,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function PlacementAndRlSchedStep() {
  const [rolloutN, setRolloutN] = useState(6);
  const [elapsedS, setElapsedS] = useState(10);

  const eg = calcRolloutEgress({ instances: rolloutN });
  const rem = calcConditionalRemain({ elapsedS });

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>① 整池有卡有核为啥起不来？</strong>
          节点 1 剩 4 张 H100 但缺 CPU（8 核）；节点 2 空 32 核却是 A100！把 8 核任务迁走整理只需 <code>4+20=24 s</code>，比干等 <code>32 s</code> 快 <strong>8 秒</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 6 个临时实例拉权重卡在哪？</strong>
          单实例 <code>50G</code> 网卡拉 <code>16.38 GB</code> 只需 <strong>2.62 s</strong>；但 6 份全挤在发送端 <code>200G</code> 出口（<strong>98.3 GB</strong>），至少卡死 <strong>3.93 s！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 已跑 10 秒的验证还剩多久？</strong>
          9 条 1 秒 + 1 条 100 秒（均值 <code>10.9 s</code>）。Naive 算法猜还剩 <strong>0.9 s</strong>；DistRS 用条件期望知道它一定是长尾任务，还剩 <strong>90.0 s！</strong>
        </div>
      </div>

      {/* Lab A: Placement & SMT */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 例 11-3 碎片整理三方案对比 & SMT 同核干扰隔离</div>
        <div className="ch4-bar-list">
          {PLACEMENT_OPTIONS.map((p) => (
            <div key={p.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: p.color }}>{p.name}</strong>
                <span className="mono ch4-bar-sub">{`等待 ${p.waitS}s + 执行 ${p.runS}s · ${p.note}`}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(p.totalS / 35) * 100}%`, background: p.color }} /></div>
              <div className="ch4-bar-val mono"><span style={{ color: p.color }}>{`${p.totalS}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
            </div>
          ))}
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          混合调度实测：仅开 SCHED_IDLE 时 BE 任务抢占 SMT 兄弟线程，LS 任务仍慢 +45%；开启 Linux core scheduling 后降为 +17%。且 V4.1 把 agent 循环移到不可抢占的 CPU 节点，彻底免除命令日志重放！
        </div>
      </div>

      {/* Lab B: Ex 11-4 Rollout Egress & DistRS Conditional Remaining Time */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 例 11-4 共享出口权重分发（16.38 GB/份） & DistRS 条件剩余时间</div>
        <div className="vlm-slider-row">
          <span className="mono">{`同时分发临时 rollout 实例数：${rolloutN} 个（总流量 ${eg.totalGB.toFixed(1)} GB · 瓶颈：${eg.bottleneck}）`}</span>
          <input type="range" min="1" max="12" step="1" value={rolloutN} onChange={(e) => setRolloutN(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单实例 50G 下界</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${eg.singleS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">200G 共享出口下界</div>
            <div className="vlm-kpi-val" style={{ color: eg.sharedS > eg.singleS ? '#d4735e' : '#52d1a0' }}>{`${eg.sharedS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">全部就绪下界 T_all</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${eg.totalS.toFixed(2)} s`}</div>
          </div>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`验证任务已执行时间 e = ${elapsedS} s（9 条 1s + 1 条 100s 长尾）`}</span>
          <input type="range" min="0" max="50" step="1" value={elapsedS} onChange={(e) => setElapsedS(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">错误估算（均值 − e）</div>
            <div className="vlm-kpi-val" style={{ color: '#8c8a85' }}>{`${rem.naiveRemain.toFixed(1)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">DistRS 条件剩余 E[S−e|S&gt;e]</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${rem.trueRemain.toFixed(1)} s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：共享出口下界与条件剩余时间">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="权重广播下界"
            tone="#eab354"
            shapeTex={String.raw`3.93\text{ s @ 6 实例}`}
            tex={String.raw`T_{\mathrm{all}} \ge \max\left(\frac{W}{B_{\mathrm{rx}}},\ \frac{nW}{B_{\mathrm{tx}}}\right)`}
            summary="实例少时卡在接收端 50G 网卡（2.62s）；n 超过 4 时发送端 200G 总出口立刻成为瓶颈，线性拉长等待。"
          />
          <FormulaBridge>
            实例起来之后还要等整批验证结束——下一条公式说明为啥不能拿总体平均数预估长尾。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="条件剩余时间期望"
            tone="#d4735e"
            shapeTex={String.raw`90.0\text{ s @ e=10}`}
            tex={String.raw`E[S - e \mid S > e]`}
            summary="一旦活过 1 秒，9 条短任务全排除掉了——幸存下来的 100% 是那条 100 秒怪兽任务！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
