import { useState } from 'react';
import {
  calcMemPoolWindow,
  calcRackGpus,
  calcUbVsRoceState,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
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

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          逻辑切分最终要落在物理机柜和网卡硬件上：传统 40 kW 风冷机柜最多塞 <strong>24 张卡</strong>，想在 2 米短铜缆内塞下 72 张卡必须上<strong>全液冷</strong>；同时传统 RoCE 两两建链 QP 会炸穿 256 KiB 网卡 SRAM，而华为 UB 解耦后把状态压到 <strong>10.85 KiB</strong>（省 <strong>563×</strong>）。至于远端内存池，受限于 Little 定律，小窗口 <code>u=128</code> 只能跑出 <strong>4.36 GB/s</strong>，必须开到 <strong>u ≥ 1,469</strong>。
        </p>
        <div className="step-lead-meta">
          <span>
            术语与符号速查：<strong>RoCE</strong>（RDMA over Converged Ethernet，融合以太网远程直接内存访问）· <strong>QP</strong>（Queue Pair，两两私聊的收发队列对）· <strong>Jetty</strong>（UB 的端点句柄，相当于每个进程 1 个门牌号）· <strong>TP Channel</strong>（Transport Channel，每对主机共享的传输通道）· <strong>3D Torus</strong>（三维环面拓扑，节点只连 6 个邻居首尾成环）· <code>A</code> = 每台主机进程/Rank 数，<code>H</code> = 集群主机总数。
          </span>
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
            liveStrip={
              <span className="mono">
                {`当前 A=8, H=${hosts}：RoCE ${ub.roceMiB.toFixed(2)} MiB vs UB ${ub.ubKiB.toFixed(2)} KiB（省 ${Math.round(ub.ratio)}×）`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解：为什么 A²H 会爆炸而 A+H 几乎不涨？" tag="状态压缩" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#d4735e' }}>512·A²·(H−1) + 32·A</div>
                  每台远端主机（共 <code>H−1</code> 台）上的 <code>A</code> 个进程，都要和本机 <code>A</code> 个进程两两建 QP（共 <code>A²(H−1)</code> 条），每条 QP 状态占 <code>512 B</code>，另有本机 <code>32A B</code> 上下文。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>52·A + 56·(H−1)</div>
                  UB 把“身份”和“通道”拆开：本机每个进程只需 1 个 Jetty（<code>52 B</code>）；每台远端主机只需共享 1 条 TP Channel（<code>56 B</code>），彻底砍掉平方项 <code>A²</code>！
                </div>
              </div>
              <p>
                <strong>当前代入（A=8, H={hosts}）：</strong>
                RoCE = <code>512×64×({hosts}−1) + 256 = {ub.roceBytes.toLocaleString()} B</code>（<strong>{ub.roceMiB.toFixed(2)} MiB</strong>{ub.roceOverflowsSram ? '，已爆 256 KiB SRAM！' : ''}）；
                UB = <code>52×8 + 56×({hosts}−1) = {ub.ubBytes.toLocaleString()} B</code>（<strong>{ub.ubKiB.toFixed(2)} KiB</strong>，节省 <strong>{Math.round(ub.ratio)}×</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge
            from="看清控制面和物理链路"
            to="别忘了数据面的飞行窗口限制"
          >
            延迟高达 7.52 μs 时，窗口太小照样把 50 GB/s 链路饿成 4.36 GB/s。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="远端内存池最小在途窗口"
            tone="#7ab3f8"
            shapeTex={String.raw`u \ge 1,469`}
            tex={String.raw`\begin{aligned}
u &\ge \left\lceil \frac{B_{\mathrm{path}} \times L}{q} \right\rceil
\end{aligned}`}
            summary="与第 4 章片上 Little 定律完全同构！只是这里延迟 L 从 500 ns 变成了 7,520 ns。"
            liveStrip={<span className="mono">{`当前 u=${windowU} / 需求 ${pool.uMin.toLocaleString()}（利用率 ${pool.pct.toFixed(1)}% · 可用 ${pool.usableGBs.toFixed(2)} GB/s）`}</span>}
          >
            <FormulaDetailFold title="逐符号拆解 + 1,469 个在途请求的算式" tag="Little 定律" tone="#7ab3f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>B_path × L（飞行字节总量）</div>
                  <code>B_path = 50 GB/s</code> 是链路宽度，<code>L = 7.52 μs</code> 是远端读往返延迟。两者相乘代表“想让水管始终满流，空中必须同时飞着的字节数”。
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#eab354' }}>÷ q 与向上取整 ⌈·⌉</div>
                  每次读小块 <code>q = 256 B</code>，除完得所需最小并发请求数；小数必须向上取整（<code>⌈·⌉</code>）才能不低于线速。
                </div>
              </div>
              <p>
                <strong>代入验算：</strong>
                <code>50×10⁹ B/s × 7.52×10⁻⁶ s = 376,000 B</code> → <code>376,000 ÷ 256 = 1,468.75</code> → 向上取整 <strong><code>u ≥ 1,469</code></strong>。当前 <code>u = {windowU}</code> 时窗口带宽 = <code>{windowU} × 256 B ÷ 7.52 μs = {((windowU * 256) / 7.52e-6 / 1e9).toFixed(2)} GB/s</code>（被链路上限封顶在 50 GB/s 后得 <strong>{pool.usableGBs.toFixed(2)} GB/s</strong>）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
