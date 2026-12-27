import { useState } from 'react';
import {
  calcIncastBuffers,
  calcPacketSpray,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function CongestionSprayStep() {
  const [phaseAligned, setPhaseAligned] = useState(true);
  const [sendersN, setSendersN] = useState(64);
  const [paths, setPaths] = useState(8);

  const incast = calcIncastBuffers({ sendersN, portGBs: 50 });
  const spray = calcPacketSpray({ paths, msgMiB: 8, portGBs: 50 });

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① 均值利用率 40% 怎么爆满 1 GB？</strong>
          两个训练任务各算 80 ms、满速发 20 ms。一旦撞在同一拍开始（相位对齐），注入 <code>100 GB/s</code> vs 出口 <code>50 GB/s</code>，20 ms 内积压出 <strong>1.0 GB</strong>——打穿交换机缓存 10 次！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>② 为什么 PFC 和 DCQCN 缺一不可？</strong>
          <strong>PFC 急刹车</strong>只要 <code>0.33 μs</code>（64 路仅需 1.023 MB 缓冲），但久踩易死锁；<strong>DCQCN 减速带</strong>回路要 <code>20 μs</code>（硬扛需 62 MB 必爆），负责让源头平滑降速再松刹车！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ ECMP 哈希怎么把速度打成 28.3%？</strong>
          32 条满速流随机扔进 32 条等价链路，生日悖论下最热链路期望撞上 <strong>3.53 条流</strong>！<strong>逐包喷洒</strong>打散到 8 条路，直接提速 <strong>5.8×</strong>（只需 1.39 MB 重排缓冲）。
        </div>
      </div>

      {/* Lab A: Phase Alignment & PFC vs DCQCN */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 周期重叠队列爆炸 & N-to-1 Incast 缓冲账本</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${phaseAligned ? 'active' : ''}`} onClick={() => setPhaseAligned(true)}>
            相位对齐 (同时发 20 ms → 爆 1.0 GB!)
          </button>
          <button type="button" className={`seg-btn ${!phaseAligned ? 'active' : ''}`} onClick={() => setPhaseAligned(false)}>
            错峰调度 (各发各的 → 0 积压)
          </button>
        </div>

        <div className="lens-explain" style={{ marginBottom: 12 }}>
          <strong style={{ color: phaseAligned ? '#d4735e' : '#63d48c' }}>
            {phaseAligned ? '瞬时注入 100 GB/s vs 出口 50 GB/s → 积压 1.0 GB！' : '任意时刻注入 ≤ 50 GB/s → 队列常年为 0！'}
          </strong>
          <span>
            {phaseAligned ? '（平均利用率仍只有 40%，但两任务通信时间全从 20 ms 翻倍到 40 ms！）' : '（同样的总数据量、同样的平均利用率 40%，错开 20 ms 零排队。）'}
          </span>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`Incast 同时灌入发送端数 N：${sendersN} 路（每路 50 GB/s）`}</span>
          <input type="range" min="4" max="64" step="4" value={sendersN} onChange={(e) => setSendersN(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">PFC 0.33 μs 所需 Headroom</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>
              {incast.pfcHeadroomKB >= 1000 ? `${(incast.pfcHeadroomKB / 1000).toFixed(3)} MB` : `${incast.pfcHeadroomKB.toFixed(0)} KB`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">纯靠 DCQCN 20 μs 硬扛缓冲</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${incast.dcqcnAloneMB.toFixed(1)} MB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">两者所需缓冲差距</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>≈ 60.6×</div>
          </div>
        </div>
      </div>

      {/* Lab B: ECMP vs Packet Spraying */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · ECMP 哈希碰撞 (28.3%) vs 多路径逐包喷洒 (8 MiB 消息)</div>
        <div className="sub-toolbar">
          {[1, 2, 4, 8].map((p) => (
            <button key={p} type="button" className={`seg-btn ${paths === p ? 'active' : ''}`} onClick={() => setPaths(p)}>
              {`${p} 路径${p === 8 ? ' (提速 5.8×)' : ''}`}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>单路径基准 (50 GB/s)</strong></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${spray.singleUs.toFixed(1)} μs`}</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#52d1a0' }}>{`${paths} 路逐包喷洒`}</strong>
              <span className="mono ch4-bar-sub">8 路时仅需 1.39 MB 重排缓存</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(spray.sprayUs / spray.singleUs) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#52d1a0' }}>{`${spray.sprayUs.toFixed(1)} μs`}</span></div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#eab354' }}>ECMP 碰撞警示：</strong>
          <span>32 条流撞进 32 条等价路，最倒霉那条链路期望拥挤 <strong>3.53 条流</strong> → 全网有效吞吐暴跌到理论值的 <strong>28.3%</strong>！</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式"
        title="展开逐步数学式解析：队列积压 Q_max 与 PFC 反应极限"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="相位对齐积压峰值"
            tone="#eab354"
            shapeTex={String.raw`Q_{\max} = 1.0\text{ GB}`}
            tex={String.raw`Q_{\max} = (\lambda - B) \times \Delta t`}
            summary="两条 50 GB/s 流重叠 20 ms 时，净积压速率 λ−B = 50 GB/s，瞬间堆出 1.0 GB 队列（是普通交换机 100 MB 总缓存的 10 倍）。"
          />
          <FormulaBridge
            fromLabel="看清队列涨得多快"
            toLabel="算清刹车信号必须在多久内生效"
            reason="反应时间差 60 倍（0.33 vs 20 μs），直接决定需要 1 MB 还是 62 MB 缓冲。"
            tone="#d4735e"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="PFC 单跳急刹车缓冲下界"
            tone="#d4735e"
            shapeTex={String.raw`N=64 \to 1.023\text{ MB}`}
            tex={String.raw`Q_{\mathrm{PFC}}(N) = (N - 2) \times B \times T_{\mathrm{PFC}}`}
            summary="30 米光纤往返 300 ns + 当前在发 1500 B 帧尾 30 ns = 0.33 μs。64 路 Incast 仅需约 1 MB Headroom 就能零丢包稳住！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
