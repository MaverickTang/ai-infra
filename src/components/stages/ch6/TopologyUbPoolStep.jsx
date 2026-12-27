import { useState } from 'react';
import {
  calcMemPoolWindow,
  calcRackGpus,
  calcUbVsRoceState,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function TopologyUbPoolStep() {
  const [rackKW, setRackKW] = useState(40);
  const [hosts, setHosts] = useState(192);
  const [windowU, setWindowU] = useState(128);

  const rack = calcRackGpus({ rackPowerKW: rackKW });
  const ub = calcUbVsRoceState({ hosts, ranksPerHost: 8 });
  const pool = calcMemPoolWindow({ u: windowU });

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={4} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① 为什么超节点必须上全液冷？</strong>
          单台 DGX H100 要 <strong>10.2 kW</strong>，传统 40 kW 风冷机柜最多塞 <strong>24 张卡</strong>。想在 2 米铜缆内塞下 72 张卡（120–140 kW），<strong>全液冷</strong>是物理必选项！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 华为 UB 为什么能省 563× 状态？</strong>
          传统 RoCE 两两建链 QP 按 <code>O(A²H)</code> 爆炸（<strong>5.97 MiB</strong> 炸穿网卡 256 KiB SRAM）；UB 把端点（Jetty）和共享通道（TP Channel）解耦，压到 <strong>10.85 KiB</strong>，顺手让千卡建链从 17s 降到 <strong>16 ms</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>③ 远端内存池带宽怎么又跑不满？</strong>
          还是 Little 定律！50 GB/s 链路拉 256 B 小块（延迟 7.52 μs），窗口 <code>u=128</code> 时只能跑出 <strong>4.36 GB/s (8.7%)</strong>，必须把窗口开到 <strong>u ≥ 1,469</strong>！
        </div>
      </div>

      {/* Lab A: Topology + Rack 40 kW Liquid Cooling */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 机柜供电与散热天花板（每台 8 卡 DGX = 10.2 kW） & 拓扑差距</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${rackKW === 40 ? 'active' : ''}`} onClick={() => setRackKW(40)}>
            传统风冷 (40 kW → 24 卡)
          </button>
          <button type="button" className={`seg-btn ${rackKW === 120 ? 'active' : ''}`} onClick={() => setRackKW(120)}>
            NVL72 全液冷 (120 kW)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`单机柜供电上限 P_b：${rackKW} kW → ${rack.cooling}`}</span>
          <input type="range" min="30" max="150" step="10" value={rackKW} onChange={(e) => setRackKW(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单柜最多容纳服务器 / 卡数</div>
            <div className="vlm-kpi-val" style={{ color: rack.gpus >= 64 ? '#63d48c' : '#eab354' }}>
              {`${rack.servers} 台 · ${rack.gpus} 张卡`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">64 卡拓扑 All-to-All 差距</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8', fontSize: '0.88rem' }}>
              无阻塞交换网 = 3× 3D Torus
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: UB vs RoCE State + Memory Pool Window */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · Unified Bus 连接状态压缩（A=8 进程/节点） & 远端内存池在途窗口</div>
        <div className="vlm-slider-row">
          <span className="mono">{`集群节点数 H：${hosts} 台（网卡 SRAM 缓存上限 256 KiB）`}</span>
          <input type="range" min="8" max="256" step="8" value={hosts} onChange={(e) => setHosts(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">传统 RoCE 两两 QP 状态</div>
            <div className="vlm-kpi-val" style={{ color: ub.roceOverflowsSram ? '#d4735e' : '#eab354' }}>
              {`${ub.roceMiB.toFixed(2)} MiB ${ub.roceOverflowsSram ? '(爆 SRAM!)' : ''}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">UB 解耦状态（Jetty+TP）</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>
              {`${ub.ubKiB.toFixed(2)} KiB (省 ${Math.round(ub.ratio)}×)`}
            </div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${windowU === 128 ? 'active' : ''}`} onClick={() => setWindowU(128)}>
            默认小窗口 u = 128
          </button>
          <button type="button" className={`seg-btn ${windowU === 1469 ? 'active' : ''}`} onClick={() => setWindowU(1469)}>
            跑满线速 u = 1,469
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`远端内存池并发窗口 u：${windowU}（50 GB/s · 256 B · 7.52 μs）`}</span>
          <input type="range" min="64" max="2048" step="32" value={windowU} onChange={(e) => setWindowU(Number(e.target.value))} />
        </div>
        <div className="ch4-bar-list" style={{ marginTop: 6 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: pool.pct >= 99 ? '#63d48c' : '#d4735e' }}>实测可用远端带宽</strong></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${pool.pct}%`, background: pool.pct >= 99 ? '#63d48c' : '#d4735e' }} /></div>
            <div className="ch4-bar-val mono">
              <span>{`${pool.usableGBs.toFixed(1)} GB/s`}</span>
              <span style={{ color: pool.pct >= 99 ? '#63d48c' : '#d4735e' }}>{`${pool.pct.toFixed(0)}%`}</span>
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：UB 状态压缩与远端内存池窗口下界"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="RoCE O(A²H) vs UB O(A+H) 连接状态"
            tone="#52d1a0"
            shapeTex={String.raw`563\times \text{压缩}`}
            tex={String.raw`\begin{aligned}
S_{\mathrm{pair}} &= 512 A^2 (H-1) + 32A \\
S_{\mathrm{UB}} &= 52A + 56(H-1)
\end{aligned}`}
            summary="A=8, H=192 时：传统两两 QP 暴涨到 5.97 MiB；UB 让每对主机共享 1 条 TP Channel，直接缩成 10.85 KiB 全放进网卡 SRAM，千卡建链从 17.0s 降至 16 ms！"
          />
          <FormulaBridge
            fromLabel="看清控制面和物理链路"
            toLabel="别忘了数据面的飞行窗口限制"
            reason="延迟高达 7.52 μs 时，窗口太小照样把 50 GB/s 链路饿成 4.36 GB/s。"
            tone="#7ab3f8"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="远端内存池最小在途窗口"
            tone="#7ab3f8"
            shapeTex={String.raw`u \ge 1,469`}
            tex={String.raw`u \ge \left\lceil \frac{B_{\mathrm{path}} \times L}{q} \right\rceil`}
            summary="与第 4 章片上 Little 定律完全同构！只是这里延迟 L 从 500 ns 变成了 7,520 ns。"
            liveStrip={<span className="mono">{`50 GB/s × 7.52 μs ÷ 256 B = 1,468.75 → 至少 1,469 并发请求`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
