import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH9_DECISION_LEDGER,
  EX98_CONFIGS,
  calcLiveMigration,
  calcStartupDrain,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

export default function StartupMigrateFinaleStep({ onJumpChapter }) {
  const [muUser, setMuUser] = useState(4.55);
  const [startupSec, setStartupSec] = useState(10);
  const [migLink, setMigLink] = useState(25);

  const lam = 3.5;
  const deadline = 60;
  const dPd = calcStartupDrain({ lambda: lam, startupSec, mu: 4.55, deadlineSec: deadline });
  const dChunk = calcStartupDrain({ lambda: lam, startupSec, mu: 4.17, deadlineSec: deadline });
  const dUser = calcStartupDrain({ lambda: lam, startupSec, mu: muUser, deadlineSec: deadline });

  const mig = calcLiveMigration({ linkGBs: migLink });
  const mig6 = calcLiveMigration({ linkGBs: 6.25 });

  // Backlog triangle SVG (t: 0 -> 70 s, q: 0 -> 80 reqs)
  const padL = 56;
  const padR = 24;
  const padT = 32;
  const padB = 36;
  const W = 740 - padL - padR;
  const H = 220 - padT - padB;
  const maxT = 70;
  const maxQ = 80;
  const sx = (t) => padL + (t / maxT) * W;
  const sy = (q) => padT + H - (Math.min(maxQ, Math.max(0, q)) / maxQ) * H;

  const makeCurve = (mu) => {
    const pts = [];
    for (let t = 0; t <= maxT; t += 1) {
      const q = t <= startupSec ? lam * t : Math.max(0, lam * startupSec - (mu - lam) * (t - startupSec));
      pts.push(`${t === 0 ? 'M' : 'L'}${sx(t).toFixed(1)},${sy(q).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={5} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 为什么“能跟上到达率”还不够？</strong>
          启动冷加载 <strong>10 秒</strong>就会积压 <strong>35 个请求</strong>！要在 <strong>60 秒内排空</strong>，服务率不能只大于 3.5，必须满足 <strong>μ ≥ 4.20 req/s</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>② 谁能准时排空积压？</strong>
          混布（<code>3.02</code>）永久发散崩溃；理想分块混布（<code>4.17</code>）要 <strong>{`${dChunk.totalSec.toFixed(1)} s`}</strong>（微超时！）；只有 <strong>直连 PD（4.55）在 {`${dPd.totalSec.toFixed(1)} s`} 排空过线 ✓</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ 热迁移的真正大头不是传数据！</strong>
          迁移 <strong>41.1 GB</strong> 活跃 KV（增长 <code>0.172 GB/s</code>）：走 25 GB/s 只要 <strong>1.66 s</strong> 追平——但切换 TP 并行组的<strong>软件准备高达 9.0 s</strong>！
        </div>
      </div>

      {/* Lab A: Startup Backlog Triangle SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 启动冷加载积压三角形（λ = 3.5 req/s · 期限 60 s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${muUser === 4.55 ? 'active' : ''}`} onClick={() => setMuUser(4.55)}>
            直连 PD (4.55)
          </button>
          <button type="button" className={`seg-btn ${muUser === 4.17 ? 'active' : ''}`} onClick={() => setMuUser(4.17)}>
            理想分块混布 (4.17)
          </button>
          <button type="button" className={`seg-btn ${muUser === 3.02 ? 'active' : ''}`} onClick={() => setMuUser(3.02)}>
            未分块混布 (3.02 发散)
          </button>
        </div>

        <div className="vlm-slider-row">
          <span className="mono">{`当前服务率 μ = ${muUser.toFixed(2)} req/s（启动 ${startupSec}s → 积压 ${dUser.backlogAtReady.toFixed(0)} 单 · 过线需 μ ≥ ${dUser.minMuForDeadline.toFixed(2)}）`}</span>
          <input type="range" min="2.5" max="6.0" step="0.05" value={muUser} onChange={(e) => setMuUser(Number(e.target.value))} />
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`冷启动耗时 T_s = ${startupSec} s`}</span>
          <input type="range" min="4" max="20" step="1" value={startupSec} onChange={(e) => setStartupSec(Number(e.target.value))} />
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8 }}>
          <svg viewBox="0 0 740 220" width="100%" role="img" aria-label="启动积压随时间增长与排空三角形曲线图">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#63d48c" />
              <text x={padL + 16} y="12" fill="#63d48c">直连 PD 4.55</text>
              <rect x={padL + 120} y="8" width="12" height="3" fill="#eab354" />
              <text x={padL + 136} y="12" fill="#eab354">分块混布 4.17</text>
              <rect x={padL + 245} y="8" width="12" height="3" fill="#d4735e" />
              <text x={padL + 261} y="12" fill="#d4735e">未分块 3.02</text>
              <rect x={padL + 355} y="8" width="12" height="3" fill="#7ab3f8" />
              <text x={padL + 371} y="12" fill="#7ab3f8">{`你的 μ=${muUser.toFixed(2)}`}</text>
            </g>

            {[0, 20, 40, 60, 80].map((q) => (
              <g key={q}>
                <line x1={padL} y1={sy(q)} x2={740 - padR} y2={sy(q)} stroke="rgba(255,255,255,0.08)" />
                <text x={padL - 8} y={sy(q) + 3} textAnchor="end" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{q}</text>
              </g>
            ))}
            {[0, 10, 20, 30, 40, 50, 60, 70].map((t) => (
              <text key={t} x={sx(t)} y={220 - padB + 14} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{`${t}s`}</text>
            ))}

            <line x1={padL} y1={padT} x2={padL} y2={220 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={220 - padB} x2={740 - padR} y2={220 - padB} stroke="rgba(255,255,255,0.28)" />

            {/* 60s Deadline line */}
            <line x1={sx(deadline)} y1={padT} x2={sx(deadline)} y2={220 - padB} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={sx(deadline) - 4} y={padT + 14} textAnchor="end" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">60s 排空期限</text>

            <path d={makeCurve(3.02)} fill="none" stroke="#d4735e" strokeWidth="2" strokeDasharray="4 3" />
            <path d={makeCurve(4.17)} fill="none" stroke="#eab354" strokeWidth="2" strokeDasharray="6 3" />
            <path d={makeCurve(4.55)} fill="none" stroke="#63d48c" strokeWidth="2.2" />
            <path d={makeCurve(muUser)} fill="none" stroke="#7ab3f8" strokeWidth="2.6" />

            <text x={padL + W / 2} y={214} textAnchor="middle" fill="#a19f9a" fontSize="10">时间 t (s) · 纵轴为排队积压请求数</text>
          </svg>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">启动结束积压</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${dUser.backlogAtReady.toFixed(0)} req`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">净排空速率 (μ−λ)</div>
            <div className="vlm-kpi-val" style={{ color: dUser.diverges ? '#d4735e' : '#52d1a0' }}>
              {`${dUser.netRate.toFixed(2)} req/s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">总排空完成时刻</div>
            <div className="vlm-kpi-val" style={{ color: dUser.meetsDeadline ? '#63d48c' : '#d4735e' }}>
              {dUser.diverges ? '∞ 发散 ✗' : `${dUser.totalSec.toFixed(1)} s ${dUser.meetsDeadline ? '✓' : '✗'}`}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: Live Migration Catch-up */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 活跃 D Worker 热迁移追赶（存量 41.1 GB · 生成速率 0.172 GB/s · 软件准备 9.0 s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${migLink === 25 ? 'active' : ''}`} onClick={() => setMigLink(25)}>
            200 GbE (25 GB/s)
          </button>
          <button type="button" className={`seg-btn ${migLink === 6.25 ? 'active' : ''}`} onClick={() => setMigLink(6.25)}>
            50 GbE (6.25 GB/s)
          </button>
          <button type="button" className={`seg-btn ${migLink === 300 ? 'active' : ''}`} onClick={() => setMigLink(300)}>
            NVLink (300 GB/s)
          </button>
        </div>
        <div className="ch4-stacked-wrap" style={{ marginTop: 10 }}>
          <div className="ch4-stacked-bar">
            <div style={{ width: `${(mig.setupSec / mig.totalReconfigSec) * 100}%`, background: '#d4735e' }} />
            <div style={{ width: `${(mig.catchupSec / mig.totalReconfigSec) * 100}%`, background: '#52d1a0' }} />
          </div>
          <div className="ch4-stacked-legend mono">
            <span style={{ color: '#d4735e' }}>{`■ 软件/TP 重建准备 ${mig.setupSec.toFixed(1)} s`}</span>
            <span style={{ color: '#52d1a0' }}>{`■ KV 追平迁移 ${mig.catchupSec.toFixed(2)} s`}</span>
            <span style={{ color: '#f2efe9' }}>{`总计 ${mig.totalReconfigSec.toFixed(2)} s（对照 50GbE 追平 ${mig6.catchupSec.toFixed(2)} s）`}</span>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：启动积压排空与追赶方程">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="积压排空时间与热迁移追赶"
            tone="#d4735e"
            shapeTex={String.raw`\text{s}`}
            tex={String.raw`T_{\mathrm{drain}} = \frac{\lambda T_s}{\mu - \lambda}, \qquad T_{\mathrm{catch}} = \frac{V_{\mathrm{KV}}}{B_{\mathrm{link}} - g}`}
            summary="两条公式本质完全一致：分子是“已经攒下的欠账”，分母是“每秒净还账速度”。只要还账速度 ≤ 0，积压永远清不完！"
            liveStrip={<span>{`当前总耗时 = ${startupSec}s + ${dUser.diverges ? '∞' : `${dUser.drainSec.toFixed(1)}s`}；热迁移追平 = ${mig.catchupSec.toFixed(2)} s`}</span>}
          />
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 9 Grand Finale Dual Tables */}
      <MathDeepDive defaultOpen badge="默认展开 · 第 9 章终极双表" title="例 9.8 五方案部署总账 & 第 9 章八项核心决策速查表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>部署方案</th>
                <th>上限 (req/s)</th>
                <th>交接耗时</th>
                <th>链路占用 @3.5/s</th>
                <th>60s 排空</th>
                <th>复用取舍</th>
              </tr>
            </thead>
            <tbody>
              {EX98_CONFIGS.map((r) => (
                <tr key={r.id}>
                  <td><strong style={{ color: r.color }}>{r.name}</strong></td>
                  <td className="mono">{r.mu}</td>
                  <td className="mono">{r.kvXfer}</td>
                  <td className="mono">{r.linkLoad}</td>
                  <td className="mono" style={{ color: r.ok ? '#63d48c' : '#d4735e' }}>{r.drain}</td>
                  <td>{r.reuseNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>决策主题</th>
                <th>基准设定</th>
                <th>核心数字</th>
                <th>收益 / 倍率</th>
                <th>工程铁律</th>
              </tr>
            </thead>
            <tbody>
              {CH9_DECISION_LEDGER.map((r) => (
                <tr key={r.topic}>
                  <td><strong>{r.topic}</strong></td>
                  <td className="mono">{r.metric}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{r.result}</td>
                  <td className="mono" style={{ color: '#7ab3f8' }}>{r.gain}</td>
                  <td>{r.tip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 10 章《训练系统》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              推理服务已经能稳稳扛住流量了！下一步转向更烧钱的大模型训练：ZeRO/FSDP、激活重计算、流水线气泡与故障恢复。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch10')}>
            <span>前往第 10 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
