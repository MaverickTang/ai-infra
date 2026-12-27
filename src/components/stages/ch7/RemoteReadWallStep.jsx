import { useState } from 'react';
import {
  REMOTE_64B_STAGES,
  REMOTE_64B_TOTALS,
  calcRemoteVsStage,
  calcTripleThroughputWall,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function RemoteReadWallStep() {
  const [reuseCount, setReuseCount] = useState(5);
  const [sparseMode, setSparseMode] = useState(true);
  const [msgBytes, setMsgBytes] = useState(256);
  const [proto, setProto] = useState('roce'); // 'roce' | 'ub'

  const rs = calcRemoteVsStage({ reuseCount, sparseRatio: sparseMode ? 0.1 : 1.0 });
  const deltaNs = proto === 'roce' ? 18.6 : 6.2;
  const wall = calcTripleThroughputWall({ msgBytes, slots: 391, rttUs: 2.0, bwGBs: 50, deltaNs });

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 读 64 B 远端数据为何花 2,222 ns？</strong>
          光在光纤里跑只花了几百纳秒！真正元凶是外设 RoCE 网卡为了搬这 64 字节，来回<strong>横穿了 5 次慢速 PCIe（占 1,650 ns = 74.3%）</strong>！UB Load 直接压到 <strong>419 ns</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 远端 KV 该直接读还是整块搬回？</strong>
          每次全量读只要复用 <strong>r ≥ 2</strong> 就该搬回本地；但如果稀疏注意力每次只挑 <strong>10%</strong> 读，拐点会暴涨到 <strong>r ≥ 11</strong>——只用三五次就别傻傻整块搬回！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 槽位给够了为啥还跑不满 50 GB/s？</strong>
          因为撞上了<strong>第三道墙：发射率上限 m/δ</strong>！RoCE 每包间隔 <code>18.6 ns</code>，256 B 时最高只有 <strong>13.76 GB/s</strong>（UB 为 <code>41.29 GB/s</code>）。
        </div>
      </div>

      {/* Lab A: 64B Remote Read 7-stage breakdown + Reuse Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 64 B 远程读取 7 阶段纳秒拆解（RoCE vs UB Async vs UB Load）</div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#d4735e' }}>传统 PCIe RoCE 异步读</strong>
              <span className="mono ch4-bar-sub">{`5 次 PCIe 占 ${REMOTE_64B_TOTALS.rocePcie} ns (74.3%)`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>2,222 ns</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#eab354' }}>华为 UB 异步读 (Async)</strong>
              <span className="mono ch4-bar-sub">片上总线直连，省去描述符 DMA</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(746 / 2222) * 100}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#eab354' }}>746 ns</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#63d48c' }}>华为 UB 同步 Load 指令</strong>
              <span className="mono ch4-bar-sub">直入寄存器，零软件 WQE/CQE</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(419 / 2222) * 100}%`, background: '#63d48c' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#63d48c' }}>419 ns</span></div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${!sparseMode ? 'active' : ''}`} onClick={() => setSparseMode(false)}>
            全量读 144 MiB (r* ≥ 2)
          </button>
          <button type="button" className={`seg-btn ${sparseMode ? 'active' : ''}`} onClick={() => setSparseMode(true)}>
            稀疏读 10% (r* ≥ 11)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`后续复用次数 r：${reuseCount} 次（当前推荐：${rs.winner}）`}</span>
          <input type="range" min="1" max="20" step="1" value={reuseCount} onChange={(e) => setReuseCount(Number(e.target.value))} />
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">直接远程按需读</div>
            <div className="vlm-kpi-val" style={{ color: rs.directMs <= rs.stageMs ? '#63d48c' : '#d4735e' }}>{`${rs.directMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">先整块搬回本地 HBM</div>
            <div className="vlm-kpi-val" style={{ color: rs.stageMs < rs.directMs ? '#63d48c' : '#eab354' }}>{`${rs.stageMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">搬回本地划算阈值</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`r ≥ ${rs.rStar} 次`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Triple Throughput Wall */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 远程访问三重吞吐墙（50 GB/s · 391 槽位 · RTT = 2 μs）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${proto === 'roce' ? 'active' : ''}`} onClick={() => setProto('roce')}>
            RoCE (δ = 18.6 ns · 53.8 Mops/s)
          </button>
          <button type="button" className={`seg-btn ${proto === 'ub' ? 'active' : ''}`} onClick={() => setProto('ub')}>
            UB (δ = 6.2 ns · 161 Mops/s)
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`单次消息粒度 m：${msgBytes} B（跑满 50 GB/s 需 m ≥ ${wall.minMsgLineRate} B）`}</span>
          <input type="range" min="64" max="1536" step="64" value={msgBytes} onChange={(e) => setMsgBytes(Number(e.target.value))} />
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">实测有效吞吐 B_eff</div>
            <div className="vlm-kpi-val" style={{ color: wall.effBwGBs >= 50 ? '#63d48c' : '#d4735e' }}>
              {`${wall.effBwGBs.toFixed(2)} GB/s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">发射率上限 m/δ</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${wall.issueBwGBs.toFixed(2)} GB/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前卡死天花板</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.84rem', color: '#7ab3f8' }}>{wall.bottleneck}</div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#b497f8' }}>KV-Direct 实证（PCIe Gen3 x8 64 B 随机读）：</strong>
          <span>裸链路 123 Mops/s → 扣帧头 87 Mops/s → 撞上 <strong>64 个 Non-Posted Read Tag</strong>（64 ÷ 1.05 μs = <strong>60.95 Mops/s</strong>），与实测 60 Mops/s 严丝合缝！</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 三重上限公式 + 7 阶段表"
        title="展开逐步数学式解析：三重吞吐墙与 64 B 路径明细"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="远程访问三重并发吞吐上界"
            tone="#d4735e"
            shapeTex={String.raw`\text{三者取最小}`}
            tex={String.raw`B_{\mathrm{eff}} \le \min\!\left(B_{\mathrm{path}},\; \frac{N \times m}{T},\; \frac{m}{\delta}\right)`}
            summary="就算在途槽位 N 满足 Little 定律（391 个），如果硬件每发一个包至少隔 δ 纳秒，小消息照样被 m/δ 死死封顶。"
          />
          <FormulaBridge
            fromLabel="看清发射率公式"
            toLabel="对照 64 B 七段硬件耗时"
            reason="每消除一次 PCIe 横穿就削掉几百纳秒。"
            tone="#52d1a0"
          />
          <div className="svg-wrap wide-scroll">
            <table className="vlm-compare-table compact-ledger">
              <thead>
                <tr>
                  <th>关键路径阶段</th>
                  <th>PCIe RoCE</th>
                  <th>UB Async</th>
                  <th>UB Load</th>
                </tr>
              </thead>
              <tbody>
                {REMOTE_64B_STAGES.map((r) => (
                  <tr key={r.stage}>
                    <td>{r.stage}</td>
                    <td className="mono" style={{ color: r.pcie ? '#d4735e' : undefined }}>{`${r.roce} ns`}</td>
                    <td className="mono">{`${r.ubAsync} ns`}</td>
                    <td className="mono" style={{ color: r.ubLoad === 0 ? '#63d48c' : undefined }}>{`${r.ubLoad} ns`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </MathDeepDive>
    </div>
  );
}
