import { useState } from 'react';
import {
  calcDualFailProb,
  calcMultipathSplit,
  calcWifiAirtime,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function WirelessMultipathStep() {
  const [halfAck, setHalfAck] = useState(false);
  const [hasCommon, setHasCommon] = useState(true);
  const [commonFailQ, setCommonFailQ] = useState(0.02);

  const wifi = calcWifiAirtime({ halfAck });
  const mp = calcMultipathSplit({ sizeMB: 30, b1Mbps: 20, b2Mbps: 10, commonMbps: 24 });
  const fail = calcDualFailProb({ q: commonFailQ, p1: 0.1, p2: 0.05 });

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={4} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>① 为什么短 ACK 还要占 134 μs 空口？</strong>
          无线交换自带 <strong>94 μs 固定开销</strong>（34 等待 + 16 SIFS + 44 MAC ACK）！数据帧从 208 缩到 40 μs（省 80%），整次交换却只缩短 56%——<strong>减半 ACK 立省 2.06 秒空口！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>② 双网带宽为什么不能直接相加？</strong>
          30 MB 分给 <code>20 + 10 Mbit/s</code> 两路独立接入各需 <strong>8.0 s</strong>；一旦汇入 <code>24 Mbit/s</code> 共同出口，总时间立刻被卡回 <strong>10.0 s！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 双网备份为啥还会一起挂？</strong>
          Wi-Fi（10%）和蜂窝（5%）同时断的概率只有 <strong>0.50%</strong>；但共同端点故障 <code>q = 2%</code> 直接把总体失败率拉到 <strong>2.49%</strong>——想破局只能跨故障域部署副本！
        </div>
      </div>

      {/* Lab A: Wireless OFDM Airtime */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 共享空口 OFDM54/6 交换开销（30,800 次数据交换）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!halfAck ? 'active' : ''}`} onClick={() => setHalfAck(false)}>
            每包即刻 ACK (13.43 s)
          </button>
          <button type="button" className={`seg-btn ${halfAck ? 'active' : ''}`} onClick={() => setHalfAck(true)}>
            ACK 数量减半 (省 2.06 s)
          </button>
        </div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>累计空口占用</strong><span className="mono ch4-bar-sub">{halfAck ? '每 2 包合并确认' : '数据 302μs + ACK 134μs'}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(wifi.totalS / 14) * 100}%`, background: halfAck ? '#52d1a0' : '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${wifi.totalS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>
      </div>

      {/* Lab B: Dual-Path Split & Failure Domain */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 双路径分流（20 + 10 Mbit/s 传 30 MB） & 共同端点故障率</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${!hasCommon ? 'active' : ''}`} onClick={() => setHasCommon(false)}>
            完全独立双路 (8.0 s)
          </button>
          <button type="button" className={`seg-btn ${hasCommon ? 'active' : ''}`} onClick={() => setHasCommon(true)}>
            汇入 24 Mb/s 共同出口 (10.0 s)
          </button>
          <button type="button" className={`seg-btn ${commonFailQ === 0 ? 'active' : ''}`} onClick={() => setCommonFailQ(0)}>
            无共同故障 (q = 0%)
          </button>
          <button type="button" className={`seg-btn ${commonFailQ === 0.02 ? 'active' : ''}`} onClick={() => setCommonFailQ(0.02)}>
            共同端点 q = 2%
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最优分流比例 (快/慢)</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${mp.b1MB.toFixed(0)} / ${mp.b2MB.toFixed(0)} MB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">完成耗时（单快路 12s）</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${(hasCommon ? mp.withCommonS : mp.indepS).toFixed(1)} s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">仅双链路同断概率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${fail.linksOnlyPct.toFixed(2)}%`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">计入共同端点总失败率</div>
            <div className="vlm-kpi-val" style={{ color: fail.pFailPct > 1 ? '#d4735e' : '#63d48c' }}>{`${fail.pFailPct.toFixed(2)}%`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：双路分流与共同故障域">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="双路径最优分流"
            tone="#7ab3f8"
            shapeTex={String.raw`x = B_1 / (B_1 + B_2)`}
            tex={String.raw`T_{\mathrm{split}} = \max\left(\frac{xS}{B_1},\ \frac{(1-x)S}{B_2}\right)`}
            summary="让两路同时传完最省时（20 MB / 10 MB 各 8 秒），但若有共同出口则必须再取 max(8s, S/B_common)！"
          />
          <FormulaBridge>
            如果为了高可用改用双路复制，还必须把单点故障的共同端点加进概率式里。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="复制备份的总体失败率"
            tone="#d4735e"
            shapeTex={String.raw`2.49\%`}
            tex={String.raw`p_{\mathrm{fail}} = q + (1 - q)p_1 p_2`}
            summary="哪怕两条无线接入永不出错（p1=p2=0），只要共同端点故障率 q=2%，整体可用性还是卡死在 98%！"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
