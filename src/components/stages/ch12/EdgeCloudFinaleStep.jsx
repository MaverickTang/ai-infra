import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ALL_12_CHAPTER_SYNTHESIS,
  EX125_CONDITIONS,
  calcEdgeCloud20Rounds,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function EdgeCloudFinaleStep({ onJumpChapter }) {
  const [cloudUpMbps, setCloudUpMbps] = useState(6.4);
  const [realMult, setRealMult] = useState(1);
  const [lostRounds, setLostRounds] = useState(0);

  const res = calcEdgeCloud20Rounds({ cloudUpMbps, realMult, disconnectLostRounds: lostRounds });

  // SVG Cloud latency curve vs uplink b (2 -> 100 Mbps)
  const padL = 54;
  const padR = 24;
  const padT = 32;
  const padB = 34;
  const W = 740 - padL - padR;
  const H = 196 - padT - padB;
  const sx = (b) => padL + (Math.log10(b / 2) / Math.log10(100 / 2)) * W;
  const sy = (t) => padT + H - (Math.min(70, t) / 70) * H;
  const bTicks = [2, 3.83, 6.4, 10, 20, 50, 100];
  const cloudPts = [2, 3, 3.83, 5, 6.4, 8, 12, 20, 40, 73, 100];
  const cloudPath = cloudPts
    .map((b, i) => {
      const y = calcEdgeCloud20Rounds({ cloudUpMbps: b, realMult, disconnectLostRounds: lostRounds }).cloudS;
      return `${i === 0 ? 'M' : 'L'}${sx(b).toFixed(1)},${sy(y).toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={5} />

      <div className="step-lead" style={{ '--lead-tone': '#d4735e' }}>
        <p>
          收官决选 20 轮截图 Agent（45 s 期限）：手机端侧跑 <strong>64.0 s</strong> 直接淘汰；附近边缘工作站最快（<strong>11.0 s · 1.81 kJ</strong>）；云端 H100 为 <strong>31.6 s · 1.12 kJ</strong>（省电胜出！）。哪怕云上行无限快，每轮多出的 0.1 s RTT 仍让它有 <strong>11.6 s</strong> 的下界；而且网速上下波动时，慢速轮次拖慢的时间总比快速轮次省下的更多。
        </p>
        <div className="step-lead-meta">
          <span>概念速记：下方 KPI 的 <strong>Jensen 惩罚</strong> 指“速率波动时，慢速轮次拖慢的时间大于快速轮次省下的时间”——同样平均 <code>8 Mb/s</code>，一半 <code>6 Mb/s</code> + 一半 <code>10 Mb/s</code> 总耗时反而多出 <code>1.1 s</code>。</span>
        </div>
      </div>

      {/* Lab A: Interactive End-Edge-Cloud 20-Round Deployment */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 20 轮截图 Agent 部署决选（45 s 期限 · 每轮 0.8 MB 截图 + 45 q4_0 tok）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${realMult === 1 ? 'active' : ''}`} onClick={() => setRealMult(1)}>
            硬件读取下界 (1.0×)
          </button>
          <button type="button" className={`seg-btn ${realMult === 2.83 ? 'active' : ''}`} onClick={() => setRealMult(2.83)}>
            实验 8-1 实测倍率 (2.83×)
          </button>
          {[0, 1, 10].map((lr) => (
            <button key={lr} type="button" className={`seg-btn ${lostRounds === lr ? 'active' : ''}`} onClick={() => setLostRounds(lr)}>
              {lr === 0 ? '无断连' : `断连重做 ${lr} 轮`}
            </button>
          ))}
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`云端上行速率 b = ${cloudUpMbps} Mbit/s（达标门槛 ${res.bMin45Mbps.toFixed(2)} Mbit/s · 云无上传下界 ${res.cloudFloorS.toFixed(1)} s）`}</span>
          <input type="range" min="2" max="100" step="0.2" value={cloudUpMbps} onChange={(e) => setCloudUpMbps(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 196" width="100%" role="img" aria-label="云端20轮完成时间随上行速率变化曲线对比边缘与45秒期限">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#7ab3f8" />
              <text x={padL + 16} y="12" fill="#7ab3f8">云端 H100</text>
              <line x1={padL + 100} y1="9" x2={padL + 116} y2="9" stroke="#52d1a0" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x={padL + 121} y="12" fill="#52d1a0">{`边缘 ${res.nearS.toFixed(1)}s`}</text>
              <line x1={padL + 210} y1="9" x2={padL + 226} y2="9" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x={padL + 231} y="12" fill="#d4735e">期限 45.0s</text>
              <text x={740 - padR} y="12" textAnchor="end" fill="#8c8a85">{`手机端侧 ${res.localS.toFixed(1)}s ✗`}</text>
            </g>

            {[0, 15, 30, 45, 60].map((t) => (
              <g key={t}>
                <line x1={padL} y1={sy(t)} x2={740 - padR} y2={sy(t)} stroke={t === 45 ? '#d4735e' : 'rgba(255,255,255,0.08)'} strokeDasharray={t === 45 ? '5 4' : undefined} />
                <text x={padL - 8} y={sy(t) + 3} textAnchor="end" fill={t === 45 ? '#d4735e' : '#8c8a85'} fontSize="9.5" fontFamily="var(--mono)">{`${t}s`}</text>
              </g>
            ))}
            {bTicks.map((b) => (
              <text key={b} x={sx(b)} y={196 - padB + 14} textAnchor="middle" fill={b === 3.83 ? '#eab354' : '#8c8a85'} fontSize="9" fontFamily="var(--mono)">
                {`${b}`}
              </text>
            ))}

            <line x1={padL} y1={sy(res.nearS)} x2={740 - padR} y2={sy(res.nearS)} stroke="#52d1a0" strokeDasharray="5 3" strokeWidth="1.6" />
            <path d={cloudPath} fill="none" stroke="#7ab3f8" strokeWidth="2.4" />
            <circle cx={sx(Math.max(2, Math.min(100, cloudUpMbps)))} cy={sy(res.cloudS)} r="5.5" fill={res.cloudOk ? '#63d48c' : '#d4735e'} stroke="#0b0b0c" strokeWidth="1.5" />

            <text x={padL + W / 2} y={190} textAnchor="middle" fill="#a19f9a" fontSize="10">云端上行速率 (Mbit/s · 对数刻度) · 纵轴为剩余 20 轮总耗时</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">端侧手机 (84.8 GB/s)</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${res.localS.toFixed(1)} s ✗`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">附近工作站 (边缘)</div>
            <div className="vlm-kpi-val" style={{ color: res.nearOk ? '#52d1a0' : '#d4735e' }}>{`${res.nearS.toFixed(1)} s ${res.nearOk ? '✓' : '✗'}`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">云端 H100</div>
            <div className="vlm-kpi-val" style={{ color: res.cloudOk ? '#63d48c' : '#d4735e' }}>{`${res.cloudS.toFixed(1)} s ${res.cloudOk ? '✓' : '✗'}`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">速率抖动 Jensen 惩罚</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354', fontSize: '0.88rem' }}>{`${res.tVar6_10.toFixed(1)} vs ${res.tConst8.toFixed(1)} s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：上行门槛与速率波动惩罚">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="云端 20 轮时间模型与波动惩罚"
            tone="#7ab3f8"
            shapeTex={String.raw`b_{\min} = 3.83\text{ Mb/s}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{cloud}}(b) &= 11.6 + \frac{128}{b} \\
T &= 11.6 + \sum_{i=1}^{20}\frac{6.4}{b_i}
\end{aligned}`}
            summary="10 轮 6 Mb/s + 10 轮 10 Mb/s 的平均速率虽仍是 8 Mb/s，但因时间与速率成反比，总耗时反而拖慢到 28.7 s（比恒定 8 Mb/s 的 27.6 s 更慢）！"
          >
            <FormulaDetailFold title="11.6 s 和 128 Mbit 分别是怎么算出来的？" tag="算例拆账" tone="#7ab3f8" defaultOpen={false}>
              <ul>
                <li><code>11.6 s</code>：不含图片上传的 20 轮固定开销（每轮 RTT + H100 生成下界）。只要云端上行速率满足 <code>11.6 + 128/b ≤ 45</code>，解出达标门槛 <code>b<sub>min</sub> = 3.83 Mbit/s</code>。</li>
                <li><code>128 Mbit</code>：20 轮 × <code>0.8 MB/轮</code> × <code>8 bit/B</code>。由于 <code>1/b</code> 是凸函数（慢一截多花的秒数大于快一截省下的秒数），计算平均值时必须按<strong>调和平均</strong>而不是算术平均。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>

      {/* Default-Open 12-Chapter Grand Finale Dual Ledger */}
      <MathDeepDive defaultOpen badge="默认展开 · 全书 12 章大收官双表" title="§12.5 端边云部署决策表 & 全书 12 章 AI Infra 核心定量规律总表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>条件变化</th>
                <th>完成时间与能耗</th>
                <th>部署决策</th>
              </tr>
            </thead>
            <tbody>
              {EX125_CONDITIONS.map((r) => (
                <tr key={r.cond}>
                  <td><strong style={{ color: r.color }}>{r.cond}</strong></td>
                  <td className="mono">{r.res}</td>
                  <td>{r.choice}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>章节</th>
                <th>幕次</th>
                <th>核心定量方法</th>
                <th>标志性实算锚点</th>
              </tr>
            </thead>
            <tbody>
              {ALL_12_CHAPTER_SYNTHESIS.map((r) => (
                <tr key={r.ch}>
                  <td className="mono"><strong>{r.ch}</strong></td>
                  <td>{r.act}</td>
                  <td style={{ color: '#52d1a0' }}>{r.law}</td>
                  <td className="mono">{r.anchor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>🎉 恭喜你通关全部 12 章 AI Infra 交互指南！</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              从单张芯片的 Roofline 拐点、算子融合、超节点与胖树网络，一路打通到分布式推训、Agent 沙箱与端边云协作。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch1')}>
            <span>回到第 1 章总览</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
