import { useState } from 'react';
import {
  SCHEDULING_POLICIES,
  calcBatchAmortization,
  calcChunkPairs,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function BatchChunkStep() {
  const [batch, setBatch] = useState(16);
  const [ctx, setCtx] = useState(2048);
  const [historyH, setHistoryH] = useState(7680);

  const am = calcBatchAmortization({ batch, ctx });
  const cp = calcChunkPairs({ c: 512, h: historyH });
  const cp0 = calcChunkPairs({ c: 512, h: 0 });

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={1} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 为什么拼批能把读取砍掉 29 倍？</strong>
          14.1 GiB 权重不管来 1 人还是 64 人都只读一遍！2K 上下文下，单 Token 分摊读取从 <strong>14.38 GiB</strong> 骤降到 <strong>0.50 GiB</strong>，直到 <code>b_KV=51</code> 才撞上 KV！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>② 连续批处理为啥把输出卡顿放大 14×？</strong>
          r1 刚结束调度器立刻塞进 r2 的 <strong>8K Prefill</strong>，害正在吐字的 r0 干等 <strong>376 ms</strong>！必须加 <strong>Chunked Prefill（分块 2048）</strong>把最长间隔压回 133 ms。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 同样 512 Token 一块，末块为啥慢 39%？</strong>
          首块只看自己三角形（<code>131K</code> 配对），8K 末块还要回头看 7,680 个旧词矩形（<code>4.06M</code> 配对）——<strong>计算量暴涨 30.9 倍</strong>！
        </div>
      </div>

      {/* Lab A: Batch Weight Amortization */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 批处理权重复用摊薄（Qwen3-8B BF16 · D_w = 14.10 GiB）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${ctx === 2048 ? 'active' : ''}`} onClick={() => setCtx(2048)}>
            短对话 2K (b_KV = 51)
          </button>
          <button type="button" className={`seg-btn ${ctx === 8192 ? 'active' : ''}`} onClick={() => setCtx(8192)}>
            长上下文 8K (b_KV = 13)
          </button>
          {[1, 16, 64].map((b) => (
            <button key={b} type="button" className={`seg-btn ${batch === b ? 'active' : ''}`} onClick={() => setBatch(b)}>
              {`b = ${b}`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`批大小 batch：${batch} 条并发（KV 反超权重拐点 b_KV = ${am.bKv}）`}</span>
          <input type="range" min="1" max="64" step="1" value={batch} onChange={(e) => setBatch(Number(e.target.value))} />
        </div>

        <div className="ch4-stacked-wrap" style={{ marginTop: 10 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${(am.weightPerTokGiB / am.totalPerTokGiB) * 100}%`, background: '#d4735e' }} />
            <div style={{ width: `${(am.kvPerTokGiB / am.totalPerTokGiB) * 100}%`, background: '#7ab3f8' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#d4735e' }}>{`■ 分摊权重 ${am.weightPerTokGiB.toFixed(2)} GiB`}</span>
            <span style={{ color: '#7ab3f8' }}>{`■ 本请求 KV ${am.kvPerTokGiB.toFixed(3)} GiB`}</span>
            <span style={{ color: '#f2efe9' }}>{`合计 ${am.totalPerTokGiB.toFixed(2)} GiB/tok`}</span>
          </div>
        </div>
      </div>

      {/* Lab B: Scheduling Policies & Chunked Attention Pairs */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 三种调度策略对比（4 请求实测拟合） & 分块注意力配对暴涨</div>
        <div className="ch4-bar-list">
          {SCHEDULING_POLICIES.map((p) => (
            <div key={p.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: p.color }}>{p.name}</strong>
                <span className="mono ch4-bar-sub">{p.note}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(p.maxItlMs / 376) * 100}%`, background: p.color }} /></div>
              <div className="ch4-bar-val mono">
                <span>{`${p.totalMs} ms`}</span>
                <span style={{ color: p.color }}>{`ITL ${p.maxItlMs}`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`已有历史上下文 h（新块 c=512 固定）：${historyH} tokens`}</span>
          <input type="range" min="0" max="7680" step="512" value={historyH} onChange={(e) => setHistoryH(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">对旧上下文矩形项 c×h</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{cp.rect.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">块内因果三角项</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{cp.tri.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对首块膨胀倍率</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${(cp.total / cp0.total).toFixed(1)}×`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：KV 反超拐点 b_KV 与分块配对数">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="单 Token 读取量与 KV 反超权重拐点"
            tone="#7ab3f8"
            shapeTex={String.raw`2\text{K}\to 51,\ 8\text{K}\to 13`}
            tex={String.raw`d(b,L) = \frac{D_w}{b} + Lk, \quad b_{\mathrm{KV}} = \left\lceil \frac{D_w}{Lk} \right\rceil`}
            summary="批大小每翻倍，分摊权重就减半，而每条请求的私有 KV 纹丝不动；8K 上下文比 2K 长 4 倍，所以只要 13 条并发 KV 就反超了整份权重！"
          />
          <FormulaBridge fromLabel="调度切块控住停顿" toLabel="同样大小的块越往后越贵" reason="新块既要做块内因果三角，又要扫遍全部已有历史矩形。" tone="#52d1a0" />
          <FormulaStepCard
            step={2}
            total={2}
            title="分块注意力配对总数"
            tone="#52d1a0"
            shapeTex={String.raw`c=512,\ h=7680 \to 30.9\times`}
            tex={String.raw`N_{\mathrm{pair}} = ch + \frac{c(c+1)}{2}`}
            summary="固定 c=512，首块 h=0 只有 131,328 对；8K 末块 h=7680 暴涨到 4,063,488 对（30.9 倍）。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
