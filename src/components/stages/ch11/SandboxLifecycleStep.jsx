import { useState } from 'react';
import {
  ENV_LOADING_MODES,
  calcPauseVsPreempt,
  calcPrewarm,
} from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function SandboxLifecycleStep() {
  const [gapMode, setGapMode] = useState('short'); // 'short' (9s) | 'long' (7200s)
  const [leadL, setLeadL] = useState(2);
  const [hitH, setHitH] = useState(0.75);

  const pause = calcPauseVsPreempt({ gapS: gapMode === 'short' ? 9 : 7200, vmGiB: 2 });
  const pre = calcPrewarm({ P: 2, h: hitH, L: leadL, vmGiB: 2 });

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① 100 个 2 GiB 沙箱为啥只占 13 GiB？</strong>
          完整复制要 <strong>200.4 GiB</strong>；改用<strong>按需加载 + 只读页共享（virtio-pmem DAX）</strong>后，宿主机全节点共用一份基础页，内存峰值直降四成以上！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 暂停 9 秒零收益，为啥抢占 2 小时赚 800×？</strong>
          保存 2 GiB 要 <code>8s</code>、恢复要 <code>1s</code>：等模型 9 秒刚好被填满（<strong>0 省</strong>）；但 GPU 被抢占停机 2 小时（7,200s），腾出内存的时间是切换开销的 <strong>799 倍！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>③ SpecBox 预测预热别太早！</strong>
          准备 <code>P=2s</code>、命中 <code>h=0.75</code>：提前 <code>2s</code> 把等待从 <code>2.0→0.5s</code>；但提前 <code>3s</code> <strong>等待一分不降，白占 1.5 GiB·s 空闲内存！</strong>
        </div>
      </div>

      {/* Lab A: 100-env Loading Modes */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 例 11-2：100 个 2 GiB 沙箱模板加载内存对比（25 GbE 冷路径 0.86s / 热路径 0.17s）</div>
        <div className="ch4-bar-list">
          {ENV_LOADING_MODES.map((m) => (
            <div key={m.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: m.color }}>{m.name}</strong>
                <span className="mono ch4-bar-sub">{`${m.perEnvMiB} MiB/环境 · ${m.note}`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(m.total100GiB / 205) * 100}%`, background: m.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: m.color }}>{`${m.total100GiB.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>GiB</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          真实测量：DSec 抽查 C++/Go/Java/JS/Python 镜像（4–12 GB）运行时仅读 4%–13%；再配合 virtio-balloon + DAMON 回收冷页，累计内存面积再砍 20%！
        </div>
      </div>

      {/* Lab B: Pause vs Preemption & SpecBox Prewarm */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 暂停回收窗口对比 & SpecBox 预测预热滑块（准备 P = 2 s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${gapMode === 'short' ? 'active' : ''}`} onClick={() => setGapMode('short')}>
            轮间等模型 (9 s 间隔)
          </button>
          <button type="button" className={`seg-btn ${gapMode === 'long' ? 'active' : ''}`} onClick={() => setGapMode('long')}>
            GPU 被抢占 (2 h = 7,200 s)
          </button>
        </div>
        <div className="vlm-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">保存 + 恢复总开销</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${pause.busyS} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">实际空出内存时长</div>
            <div className="vlm-kpi-val" style={{ color: pause.freeS > 0 ? '#63d48c' : '#d4735e' }}>{`${pause.freeS} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">收益 / 开销比</div>
            <div className="vlm-kpi-val" style={{ color: pause.freeRatio > 1 ? '#52d1a0' : '#d4735e' }}>{`${pause.freeRatio.toFixed(0)}×`}</div>
          </div>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`预热提前量 L = ${leadL} s`}</span>
          <input type="range" min="0" max="4" step="0.5" value={leadL} onChange={(e) => setLeadL(Number(e.target.value))} />
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`工具类型预测命中率 h = ${(hitH * 100).toFixed(0)}%`}</span>
          <input type="range" min="0.5" max="1.0" step="0.05" value={hitH} onChange={(e) => setHitH(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">调用到达后期望等待 E[W]</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${pre.expWaitS.toFixed(2)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">过早准备白占内存</div>
            <div className="vlm-kpi-val" style={{ color: pre.idleMemGiBS > 0 ? '#d4735e' : '#63d48c' }}>
              {`${pre.idleMemGiBS.toFixed(2)} GiB·s`}
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：SpecBox 期望等待与暂停盈亏">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="预测预热的期望等待时间"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{s}`}
            tex={String.raw`E[W] = h\max(P-L, 0) + (1-h)P = P - h\min(P, L)`}
            summary="只要提前量 L 超过准备时间 P，min(P, L) 就锁死在 P——再提前只会多挂着空闲沙箱烧内存！"
            liveStrip={<span>{`当前 P=2, h=${hitH.toFixed(2)}, L=${leadL} → E[W]=${pre.expWaitS.toFixed(2)} s`}</span>}
          />
          <FormulaBridge>
            如果轮间状态不能落盘（如常驻后台数据库），那就不能每轮重建，只能靠“空闲够长才暂停”把成本赚回来。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="暂停释放内存的盈亏门槛"
            tone="#eab354"
            shapeTex={String.raw`\text{USD}`}
            tex={String.raw`p_M \cdot M \cdot G > C_{\mathrm{transition}}`}
            summary="空闲时长 G 越长越赚；当 G 小于保存+恢复时间（9s）时，省下的内存面积直接是 0。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
