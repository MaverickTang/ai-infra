import { useState } from 'react';
import {
  SWIGLU_FUSION_MODES,
  calcDoubleBuffer,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function FusionDoubleBufStep() {
  const [modeId, setModeId] = useState('fused3');
  const [tMemUs, setTMemUs] = useState(1.29);
  const [tCompUs, setTCompUs] = useState(0.28);

  const mode = SWIGLU_FUSION_MODES.find((m) => m.id === modeId) || SWIGLU_FUSION_MODES[3];
  const db = calcDoubleBuffer({ n: 4, tMemUs, tCompUs });
  const saveTrafficVsUnfused3 = ((156 - mode.trafficMiB) / 156) * 100;

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① 什么是算子融合？</strong>
          别把拍黄瓜拆成“切完放回冰箱→拿出来加醋再放回冰箱→再拿出来拌”。把 <code>SiLU → Mul → FP8 量化</code> 合并进 <strong>1 个 Kernel</strong>，在寄存器里一气呵成！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 省 96 MiB 流量 = 省 96 MiB 显存吗？</strong>
          <strong>错！</strong>流量是<strong>时间上的累加</strong>（来回倒腾几次），显存峰值是<strong>空间上同一时刻最多留几张桌子</strong>。未融合时会复用缓冲区，所以三合一融合峰值只从 <code>72 → 60 MiB</code>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>③ 双缓冲什么时候能提速近 2 倍？</strong>
          只有当搬运耗时和计算耗时<strong>差不多相等</strong>（<code>t_m ≈ t_c</code>）时！如果严重访存受限（<code>1.29 vs 0.28 μs</code>），双缓冲最多只藏掉短短的计算时间，只能省 <code>13.4%</code>。
        </div>
      </div>

      {/* Lab A: SwiGLU + FP8 Fusion */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · SwiGLU + FP8 融合账本（G, U, T, Z 各 24 MiB · Z_q = 12 MiB）</div>

        <div className="sub-toolbar">
          {SWIGLU_FUSION_MODES.map((m) => (
            <button key={m.id} type="button" className={`seg-btn ${modeId === m.id ? 'active' : ''}`} onClick={() => setModeId(m.id)}>
              {m.name}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: mode.color }}>HBM 总读写流量（时间累加）</strong>
              <span className="mono ch4-bar-sub">{mode.detail}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(mode.trafficMiB / 156) * 100}%`, background: mode.color }} />
            </div>
            <div className="ch4-bar-val mono">
              <span style={{ color: mode.color }}>{`${mode.trafficMiB} MiB`}</span>
            </div>
          </div>

          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#b497f8' }}>空间峰值显存（同时存活）</strong>
              <span className="mono ch4-bar-sub">{`同时保留缓冲区：${mode.buffers.join(' + ')}`}</span>
            </div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(mode.peakMiB / 156) * 100}%`, background: '#b497f8' }} />
            </div>
            <div className="ch4-bar-val mono">
              <span style={{ color: '#b497f8' }}>{`${mode.peakMiB} MiB`}</span>
            </div>
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Kernel 启动次数</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${mode.kernels} 个`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对未融合 3 核省流量</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${saveTrafficVsUnfused3.toFixed(1)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">相对未融合省峰值显存</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${72 - mode.peakMiB} MiB`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Double Buffering Timeline */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 双缓冲流水线收益上限（n = 4 块）</div>

        <div className="sub-toolbar">
          <button type="button" className="seg-btn" onClick={() => { setTMemUs(1.29); setTCompUs(0.28); }}>
            算例 5.1（访存受限 1.29 / 0.28）
          </button>
          <button type="button" className="seg-btn" onClick={() => { setTMemUs(1.0); setTCompUs(1.0); }}>
            拐点平衡（1.00 / 1.00）
          </button>
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`单块搬运耗时 t_m：${tMemUs.toFixed(2)} μs`}</span>
            <input type="range" min="0.2" max="2.0" step="0.01" value={tMemUs} onChange={(e) => setTMemUs(Number(e.target.value))} />
          </div>
          <div className="vlm-slider-row">
            <span className="mono">{`单块计算耗时 t_c：${tCompUs.toFixed(2)} μs`}</span>
            <input type="range" min="0.2" max="2.0" step="0.01" value={tCompUs} onChange={(e) => setTCompUs(Number(e.target.value))} />
          </div>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 12 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>串行执行 n(t_m + t_c)</strong></div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${db.tSerial.toFixed(2)} μs`}</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#52d1a0' }}>双缓冲重叠流水</strong></div>
            <div className="ch4-bar-track">
              <div className="ch4-bar-fill" style={{ width: `${(db.tPipe / db.tSerial) * 100}%`, background: '#52d1a0' }} />
            </div>
            <div className="ch4-bar-val mono"><span>{`${db.tPipe.toFixed(2)} μs`}</span></div>
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">省下时间</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${db.saveUs.toFixed(2)} μs (${db.savePct.toFixed(1)}%)`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">提速倍率</div>
            <div className="vlm-kpi-val" style={{ color: db.speedup >= 1.45 ? '#63d48c' : '#eab354' }}>{`${db.speedup.toFixed(2)}×`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步核心公式"
        title="展开逐步数学式解析：双缓冲流水线总耗时 T_pipe"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="双缓冲理想流水总耗时"
            tone="#52d1a0"
            shapeTex={String.raw`T_{\mathrm{pipe}} < T_{\mathrm{serial}}`}
            tex={String.raw`T_{\mathrm{pipe}} = t_m + (n - 1) \times \max(t_m, t_c) + t_c`}
            summary="第 1 块必须先搬进来（t_m），最后 1 块必须等算完收尾（t_c）；中间 n−1 步搬运和计算同时跑，由较慢的那个决定节拍 max(t_m, t_c)。"
            liveStrip={<span className="mono">{`当前：${tMemUs.toFixed(2)} + 3×max(${tMemUs.toFixed(2)}, ${tCompUs.toFixed(2)}) + ${tCompUs.toFixed(2)} = ${db.tPipe.toFixed(2)} μs`}</span>}
          />
          <FormulaBridge
            fromLabel="逐元素算子轻松融合"
            toLabel="下一节攻克最难的归约融合：FlashAttention"
            reason="Softmax 必须先知道整行最大值才能除，怎么也能装进片上流式融掉？"
            tone="#d4735e"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
