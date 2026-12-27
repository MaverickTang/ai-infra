import { useState } from 'react';
import {
  ALLREDUCE_16GPU_SCHEMES,
  calcClosScale,
} from '../../../data/ch7Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch7FormulaLadder from './Ch7FormulaLadder.jsx';

export default function ClosHierAllReduceStep() {
  const [radix, setRadix] = useState(64);
  const [oversub, setOversub] = useState(1);
  const [railAligned, setRailAligned] = useState(true);
  const [sharpOn, setSharpOn] = useState(false);

  const clos = calcClosScale({ radix, portGBs: 50, oversub });

  return (
    <div className="stage-stack">
      <Ch7FormulaLadder activeStage={1} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 什么是多轨拓扑（Rail-Optimized）？</strong>
          每台机器的 8 张网卡不插在同一台叶交换机上，而是让所有机器的 <strong>NIC i 统一连向第 i 组叶交换机</strong>——这样同号卡跨机对话 <strong>0 字节绕道脊交换机</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 为什么分层 AllReduce 快 5.83 倍？</strong>
          平面大环 30 步全在等 1 条慢速 50 GB/s 跨机边（<code>7.57 ms</code>）；分层法先在机内 NVLink 预归约，再让 <strong>8 张网卡同时跨机并发</strong>，骤降到 <strong>1.30 ms</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ SHARP 在网归约到底省了啥？</strong>
          传统 AllReduce 要在端侧绕环 2(S−1) 步；SHARP 在交换机芯片里内置加法器，数据一上一下直接把跨机通信量砍成常数 <strong>1×M</strong>（32 机省一半时间）！
        </div>
      </div>

      {/* Lab A: Clos Scale & Rail Alignment */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · Clos 胖树无阻塞规模 & 多轨对齐 vs 错位</div>
        <div className="sub-toolbar">
          {[32, 64, 128].map((k) => (
            <button key={k} type="button" className={`seg-btn ${radix === k ? 'active' : ''}`} onClick={() => setRadix(k)}>
              {`交换机基数 k = ${k}`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${oversub === 1 ? 'active' : ''}`} onClick={() => setOversub(1)}>
            1:1 无阻塞
          </button>
          <button type="button" className={`seg-btn ${oversub === 3 ? 'active' : ''}`} onClick={() => setOversub(3)}>
            3:1 超售 (省交换机)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">两层 Leaf-Spine 端点数</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{clos.n2Tier.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">三层胖树端点数 (k³/4)</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{clos.n3Tier.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡跨柜有效带宽</div>
            <div className="vlm-kpi-val" style={{ color: oversub > 1 ? '#d4735e' : '#63d48c' }}>
              {`${clos.effPerGpuGBs.toFixed(1)} GB/s`}
            </div>
          </div>
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${railAligned ? 'active' : ''}`} onClick={() => setRailAligned(true)}>
            同轨对齐 (i ↔ i+8)
          </button>
          <button type="button" className={`seg-btn ${!railAligned ? 'active' : ''}`} onClick={() => setRailAligned(false)}>
            错位配对 (i ↔ i+9)
          </button>
        </div>
        <div className="lens-explain">
          <strong style={{ color: railAligned ? '#63d48c' : '#d4735e' }}>
            {railAligned ? '同轨对齐：灌进 Spine 脊交换机 = 0 MiB' : '错位配对：灌进 Spine 脊交换机 = 192 MiB (100%!)'}
          </strong>
          <span>
            {railAligned
              ? '（同号网卡都在同一台叶交换机上，直接一跳横向转发，不挤核心层。）'
              : '（卡 0 在 Leaf_0、卡 9 在 Leaf_1，全部流量被迫绕道 Spine 吃满割集带宽！）'}
          </span>
        </div>
      </div>

      {/* Lab B: 16-GPU 192 MiB AllReduce Showdown */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 2×8 卡 H100 (192 MiB) AllReduce 对决 & 32 机 SHARP 开关</div>
        <div className="ch4-bar-list">
          {ALLREDUCE_16GPU_SCHEMES.map((s) => (
            <div key={s.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: s.color }}>{s.name}</strong>
                <span className="mono ch4-bar-sub">{s.detail}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(s.ms / 15.7) * 100}%`, background: s.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: s.color }}>{`${s.ms.toFixed(2)} ms`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 12 }}>
          <button type="button" className={`seg-btn ${!sharpOn ? 'active' : ''}`} onClick={() => setSharpOn(false)}>
            32 机普通环 (62 步)
          </button>
          <button type="button" className={`seg-btn ${sharpOn ? 'active' : ''}`} onClick={() => setSharpOn(true)}>
            32 机开启 SHARP 在网归约
          </button>
        </div>
        <div className="lens-explain">
          <strong style={{ color: sharpOn ? '#63d48c' : '#eab354' }}>
            {sharpOn ? '跨机阶段耗时：0.504 ms（砍半！）' : '跨机阶段耗时：1.027 ms（传 46.5 MiB）'}
          </strong>
          <span>
            {' · 另附 FuseLink 借网技巧：单卡忙时经 NVLink 借旁边 2 张闲置网卡，跨机带宽 50 → 150 GB/s（3×）。'}
          </span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Clos 胖树规模与割集下界"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="无阻塞 Clos 胖树端点数"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{k=64 → 65,536 卡}`}
            tex={String.raw`N_{2\text{-tier}} = \frac{k^2}{2}, \quad N_{3\text{-tier}} = \frac{k^3}{4}`}
            summary="单台交换机端口数 k 决定整座机房的天花板：k=64 时两层能接 2,048 卡，加上 Pod 汇聚层直接跃升到 6.5 万卡无阻塞互联！"
          />
          <FormulaBridge
            fromLabel="看清理论端口数"
            toLabel="算清超售比切口的时间下界"
            reason="任何算法都跨不过网络切口的总带宽。"
            tone="#d4735e"
          />
          <FormulaStepCard
            step={2}
            total={2}
            title="割集时间下界公式"
            tone="#d4735e"
            shapeTex={String.raw`3:1 \text{ 超售 → 16.7 GB/s}`}
            tex={String.raw`T \ge T_{\mathcal{C}} = \frac{V_{\mathcal{C}}}{B_{\mathcal{C}}}`}
            summary="48 个下行接 16 个上行（3:1 超售）时，全流量跨机柜每卡平均带宽直接从 50 GB/s 打三三折到 16.7 GB/s。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
