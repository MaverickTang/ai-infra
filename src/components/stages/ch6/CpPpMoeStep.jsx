import { useState } from 'react';
import {
  calcCpCausalBalance,
  calcMoeExpectedExperts,
  calcPpBubble,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function CpPpMoeStep() {
  const [cpMode, setCpMode] = useState('contiguous');
  const [ppQ, setPpQ] = useState(4);
  const [ppB, setPpB] = useState(4);
  const [moeM, setMoeM] = useState(16);

  const cp = calcCpCausalBalance(cpMode);
  const pp = calcPpBubble({ q: ppQ, b: ppB });
  const moe = calcMoeExpectedExperts({ E: 128, k: 8, m: moeM });

  const blocks = [1, 2, 3, 4, 5, 6, 7, 8];
  const gpu0Set = new Set(cp.gpu0);

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① CP 因果掩码为什么会“一卡累死一卡摸鱼”？</strong>
          因为前文不能偷看后文，第 1 块只算 1 格，第 8 块要算 8 格！顺序对半切是 <strong>10 vs 26（失衡 2.6×）</strong>；<strong>Zig-Zag 首尾配对</strong>瞬间变成 <strong>18 : 18</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>② PP 流水线为什么要有气泡？</strong>
          流水线刚启动和收尾时总有卡空等。<code>q=4</code> 级流水配 <code>b=4</code> 微批次只有 <strong>57.1%</strong> 利用率；微批次扩到 <code>16</code> 就升到 <strong>84.2%</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 只要 16 个 Token 就摸遍 64% 专家？</strong>
          真的！在 128 选 8 的 MoE 里，哪怕只有 <code>m=16</code> 个 Token，期望命中的不重复专家也高达 <strong>82.4 个</strong>；<code>m=64</code> 时达到 <strong>125.9 个</strong>，逼着我们用大 EP 拆开专家！
        </div>
      </div>

      {/* Lab A: CP 8x8 Causal Lower-Triangle Grid */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 上下文并行 CP 因果掩码配平（蓝色 = 卡 0，橙色 = 卡 1，暗格 = 未来被遮罩）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${cpMode === 'contiguous' ? 'active' : ''}`} onClick={() => setCpMode('contiguous')}>
            顺序连续切分 (10 vs 26 · 2.6×)
          </button>
          <button type="button" className={`seg-btn ${cpMode === 'zigzag' ? 'active' : ''}`} onClick={() => setCpMode('zigzag')}>
            Zig-Zag 首尾配平 (18 vs 18 · 均衡!)
          </button>
        </div>

        <div className="ch6-cp-wrap">
          <div className="ch6-cp-grid">
            {blocks.map((r) => (
              blocks.map((c) => {
                const valid = c <= r;
                const isGpu0 = gpu0Set.has(r);
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`ch6-cp-cell mono ${valid ? (isGpu0 ? 'is-g0' : 'is-g1') : 'is-mask'}`}
                    title={valid ? `块 (${r},${c}) → ${isGpu0 ? '卡 0' : '卡 1'}` : '因果遮罩（不计算）'}
                  >
                    {valid ? (isGpu0 ? '0' : '1') : ''}
                  </div>
                );
              })
            ))}
          </div>
          <div className="ch6-cp-stats">
            <div className="vlm-kpi">
              <div className="vlm-kpi-label" style={{ color: '#7ab3f8' }}>卡 0 分配行与块对数</div>
              <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`{${cp.gpu0.join(',')}} → ${cp.work0}`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label" style={{ color: '#d4735e' }}>卡 1 分配行与块对数</div>
              <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`{${cp.gpu1.join(',')}} → ${cp.work1}`}</div>
            </div>
            <div className="vlm-kpi">
              <div className="vlm-kpi-label">负载失衡比</div>
              <div className="vlm-kpi-val" style={{ color: cp.ratio === 1 ? '#63d48c' : '#d4735e' }}>
                {`${cp.ratio.toFixed(1)}×`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: PP Bubble & MoE Expected Active Experts */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · PP 流水线气泡 & MoE 批次激活专家期望（E=128, k=8）</div>
        <div className="stage-grid-2">
          <div>
            <div className="vlm-slider-row">
              <span className="mono">{`流水级数 q：${ppQ} 级`}</span>
              <input type="range" min="2" max="8" step="1" value={ppQ} onChange={(e) => setPpQ(Number(e.target.value))} />
            </div>
            <div className="vlm-slider-row">
              <span className="mono">{`微批次数 b：${ppB} 个`}</span>
              <input type="range" min="1" max="32" step="1" value={ppB} onChange={(e) => setPpB(Number(e.target.value))} />
            </div>
            <div className="ch4-stacked-wrap" style={{ marginTop: 8 }}>
              <div className="ch4-stacked-bar">
                <div style={{ width: `${pp.utilPct}%`, background: '#52d1a0' }} />
                <div style={{ width: `${pp.bubblePct}%`, background: '#d4735e' }} />
              </div>
              <div className="ch4-stacked-legend mono">
                <span style={{ color: '#52d1a0' }}>{`有效 ${pp.utilPct.toFixed(1)}%`}</span>
                <span style={{ color: '#d4735e' }}>{`气泡 ${pp.bubblePct.toFixed(1)}%`}</span>
              </div>
            </div>
          </div>

          <div>
            <div className="sub-toolbar">
              {[1, 16, 64].map((m) => (
                <button key={m} type="button" className={`seg-btn ${moeM === m ? 'active' : ''}`} onClick={() => setMoeM(m)}>
                  {`m = ${m}`}
                </button>
              ))}
            </div>
            <div className="vlm-slider-row">
              <span className="mono">{`批次 Token 数 m：${moeM}`}</span>
              <input type="range" min="1" max="96" step="1" value={moeM} onChange={(e) => setMoeM(Number(e.target.value))} />
            </div>
            <div className="vlm-kpi" style={{ marginTop: 8 }}>
              <div className="vlm-kpi-label">期望命中的不重复专家数 E[E_active]</div>
              <div className="vlm-kpi-val" style={{ color: moe.pct > 60 ? '#eab354' : '#63d48c' }}>
                {`${moe.expected.toFixed(1)} / 128 (${moe.pct.toFixed(1)}%)`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：PP 气泡与 MoE 期望命中专家数"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="PP 流水线有效利用率与气泡占比"
            tone="#b497f8"
            shapeTex={String.raw`\text{无量纲比例}`}
            tex={String.raw`\eta_{\mathrm{PP}} = \frac{b}{q + b - 1}, \quad \mathrm{Bubble} = \frac{q - 1}{q + b - 1}`}
            summary="b 个微批次真正干活，(q−1) 拍耗在启动与排空。增大 b 就能把气泡占比迅速压下去。"
            liveStrip={<span className="mono">{`q=${ppQ}, b=${ppB} → 有效 ${pp.utilPct.toFixed(1)}% / 气泡 ${pp.bubblePct.toFixed(1)}%`}</span>}
          />
          <FormulaBridge
            fromLabel="看清流水线切层"
            toLabel="再看 MoE 按专家切分（EP）的必然性"
            reason="就算单 Token 只选 8 个专家，批里只要来几十个 Token 就几乎把 128 个专家全摸一遍！"
            tone="#52d1a0"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="批次内不重复激活专家期望"
            tone="#52d1a0"
            shapeTex={String.raw`\text{128 选 8}`}
            tex={String.raw`\mathbb{E}[E_{\mathrm{active}}(m)] = E\!\left[1 - \left(1 - \frac{k}{E}\right)^m\right]`}
            summary="单个专家被 1 个 Token 跳过的概率是 1−k/E，连着被 m 个 Token 都跳过是它的 m 次方；用 1 减掉就是至少命中 1 次的概率。"
            liveStrip={<span className="mono">{`m=${moeM} → 命中 ${moe.expected.toFixed(1)} 个专家（读 ${moe.pct.toFixed(1)}% 专家权重）`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
