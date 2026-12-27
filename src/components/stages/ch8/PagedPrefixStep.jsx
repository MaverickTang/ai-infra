import { useState } from 'react';
import {
  PAGED_SCENARIOS,
  calcPrefixCapacity,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function PagedPrefixStep() {
  const [batch, setBatch] = useState(16);
  const [kvBudgetGiB, setKvBudgetGiB] = useState(12);

  const pref = calcPrefixCapacity({ batch, kvBudgetGiB });

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① PagedAttention 像什么？</strong>
          就像<strong>活页册</strong>：各页不必物理挨着放，只要每条请求拿一本“块表（页码目录）”就能拼出顺序，把尾块浪费压到最多 <code>p−1</code> 个槽位！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 共享前缀 + 写时复制 (CoW) 怎么防串台？</strong>
          共用块带<strong>引用计数</strong>（归零且 GPU 用完才释放）；两条分支往共享尾块里写不同词前，先<strong>复制一份私有尾块</strong>，满块继续只读共享！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>③ 动态时间戳放提示词开头会怎样？</strong>
          前缀复用必须<strong>从第 1 个字连续匹配</strong>！一旦第 101 个字变了，后面再长工具定义全废！永远把稳定系统提示放最前。
        </div>
      </div>

      {/* Lab A: 4-Request Paged & Prefix Slots */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 4 请求（长度 9, 13, 5, 15 · max=16 · A/B 共享前 8 token）槽位瘦身</div>
        <div className="ch4-bar-list">
          {PAGED_SCENARIOS.map((s) => (
            <div key={s.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: s.color }}>{s.name}</strong>
                <span className="mono ch4-bar-sub">{s.note}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(s.allocated / 64) * 100}%`, background: s.color }} /></div>
              <div className="ch4-bar-val mono">
                <span style={{ color: s.color }}>{`${s.allocated} 槽`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>{`浪 ${s.wasted}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: 16x 8K Requests Prefix Sharing Capacity */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 8K+256 长请求（共享前 6144 token = 864 MiB，私有 324 MiB）</div>
        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`同时并发长请求数 b：${batch} 条`}</span>
            <input type="range" min="1" max="40" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`实例 KV 显存预算：${kvBudgetGiB} GiB`}</span>
            <input type="range" min="6" max="24" step="2" value={kvBudgetGiB} onChange={(e) => setKvBudgetGiB(Number(e.target.value))} />
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">独立保存（上限 {pref.maxIndep} 条）</div>
            <div className="vlm-kpi-val" style={{ color: pref.indepFits ? '#63d48c' : '#d4735e' }}>
              {`${pref.indepGiB.toFixed(2)} GiB ${pref.indepFits ? '✓' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">共享前缀（上限 {pref.maxShared} 条）</div>
            <div className="vlm-kpi-val" style={{ color: pref.sharedFits ? '#63d48c' : '#d4735e' }}>
              {`${pref.sharedGiB.toFixed(2)} GiB ${pref.sharedFits ? '✓' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">并发容量跃升</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${pref.maxIndep} → ${pref.maxShared} 条`}</div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#b497f8' }}>工程提醒（取消与释放不是同一时刻）：</strong>
          <span>实测取消接口 <code>1.6 ms</code> 就返回了，但已提交 GPU 操作仍在读那 104 个物理块，直到 <strong>31 ms</strong> 后才能安全回收！另外在混合注意力模型（DeepSeek V4.1）中把 SWA 移出长期缓存并压全局 KV，长期存储降至原来的 <strong>1/8</strong>。</span>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：共享前缀后的整批 KV 占用">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="公共前缀只存 1 份，私有后缀按 b 累加"
            tone="#52d1a0"
            shapeTex={String.raw`16\text{ 条 → }5.91\text{ GiB}`}
            tex={String.raw`M_{\mathrm{KV}}(b) = 864 + 324b\ \mathrm{MiB}`}
            summary="b=16 时只需 864 + 16×324 = 6,048 MiB ≈ 5.91 GiB（相比独立保存 18.56 GiB 狂省 68%），在 12 GiB 预算里上限从 10 条暴涨到 35 条！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
