import { useState } from 'react';
import {
  PP_SCHEDULES_M8,
  calcMoeCapacity,
  calcPipelineBubble,
  calcUnequalAttention,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

export default function PipelineMoeOverlapStep() {
  const [mBatch, setMBatch] = useState(8);
  const [vSeg, setVSeg] = useState(1);
  const [capFactor, setCapFactor] = useState(1.25);
  const [s1, setS1] = useState(7168);

  const pp = calcPipelineBubble({ p: 4, m: mBatch, v: vSeg });
  const moe = calcMoeCapacity({ c: capFactor });
  const attn = calcUnequalAttention({ s1, total: 8192 });

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>① 1F1B 真的比填满排空快吗？</strong>
          <strong>相反！</strong>气泡一模一样，1F1B 还因交错依赖<strong>慢 3%</strong>（<code>347 vs 337 ms</code>）；它真正的绝活是把激活峰值砍掉 <strong>62%</strong>（<code>2448 → 921 MiB</code>）！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② MoE 容量因子 c 怎么取？</strong>
          一半专家 <code>1.5×</code> 热时：<code>c=1.0</code> 丢弃 <strong>25%</strong> token；升到 <strong>c=1.5</strong> 做到零丢弃，代价是 <strong>33.3%</strong> 执行行全在补零空转！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 同样的 8192 token 为啥算力涨 56%？</strong>
          因果注意力配对按平方长：两条 <code>4096+4096</code> 只需 <strong>16.78M 对</strong>，拆成 <code>7168+1024</code> 暴涨到 <strong>26.22M 对（+56.2%）</strong>！
        </div>
      </div>

      {/* Lab A: 5 Pipeline Schedules Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 4 阶段 8 微批五种流水线调度对照（前向 10 / 反向 20 / 传输 1 / 更新 1 ms）</div>
        <div className="ch4-bar-list">
          {PP_SCHEDULES_M8.map((sc) => (
            <div key={sc.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: sc.color }}>{sc.name}</strong>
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
          ))}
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
        <div className="mono panel-kicker">实验 B · MoE 容量因子 c（丢弃 vs 补零） & 不等长因果注意力三角形膨胀</div>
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
            tex={String.raw`u = \frac{m}{m + (p-1)/v}, \quad \text{Bubble} = \frac{p-1}{vm + p - 1}`}
            summary="m 越大气泡自然越薄；交错式把每卡切成 v 段等效放大 m，代价是前向跨界消息从 24 飙升到 56 次；HSDP 若能直接取消 PP，气泡瞬间归零！"
          />
          <FormulaBridge>
            除了时间轴上的流水气泡，MoE 路由不均和序列长短不一还会逼出两种浪费：丢弃/补零与二次方膨胀。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="MoE 容量因子与因果三角形面积"
            tone="#eab354"
            shapeTex={String.raw`s(s+1)/2`}
            tex={String.raw`\mathrm{cap} = \left\lfloor c \cdot \frac{Tk}{E} \right\rfloor, \quad P(s_1, s_2) = \frac{s_1(s_1+1)}{2} + \frac{s_2(s_2+1)}{2}`}
            summary="路由越不均，零丢弃所需的 c 越大；把长短序列打包后还需按长度分组，否则单条长序列三角形会拖累整张卡！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
