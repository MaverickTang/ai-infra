import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FINALE_CONFIGS,
  GOODPUT_RATES,
  RTX_PRO_6000_EFFICIENCY,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function GoodputFinaleStep({ onJumpChapter }) {
  const [scenario, setScenario] = useState('base'); // 'base' | 'mem6' | 'out16'

  const memLimit = scenario === 'mem6' ? 6 : 12;
  const timeLimit = 7;

  // 2D Feasible Region SVG (x: 0 -> 21 GiB, y: 0 -> 17 s)
  const padL = 56;
  const padR = 26;
  const padT = 26;
  const padB = 40;
  const W = 740 - padL - padR;
  const H = 228 - padT - padB;
  const maxMem = 21;
  const maxTime = 17;
  const sx = (m) => padL + (m / maxMem) * W;
  const sy = (t) => padT + H - (t / maxTime) * H;

  const getLabelOffset = (id) => {
    if (scenario === 'out16') {
      if (id === 'B') return { dx: -8, dy: 18, anchor: 'middle' };
      if (id === 'D') return { dx: 12, dy: -10, anchor: 'start' };
      if (id === 'C') return { dx: 0, dy: -11, anchor: 'middle' };
      return { dx: -10, dy: -11, anchor: 'end' };
    }
    if (id === 'A') return { dx: -10, dy: -11, anchor: 'end' };
    if (id === 'C') return { dx: 0, dy: 18, anchor: 'middle' };
    if (id === 'B') return { dx: 0, dy: -11, anchor: 'middle' };
    return { dx: 12, dy: 4, anchor: 'start' };
  };

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={5} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 到达率从 4 涨到 16/s 为啥更糟？</strong>
          完成吞吐几乎卡死（<code>2.33 → 2.38</code>），多来的请求全堵在队列超时——<strong>有效吞吐 Goodput 暴跌 41%</strong>（<code>1.02 → 0.60</code>），单合格能耗暴涨 <strong>+66%</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② 12 GiB × 7s 平面图上谁能活下来？</strong>
          A 爆显存、B/C 超时，唯有 <strong>D（共享前缀 + DFlash 推测）</strong>同时落在左下阴影可行域（<strong>9.02 GiB, 4.56 s</strong>），每合格结果仅耗 <code>0.285 GPU·s</code>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ 条件一变冠军就换人！</strong>
          如果内存砍到 <code>6 GiB</code>，D 反而装不下（B 又超时，无解！）；如果输出缩到 <code>16 tok</code>，D 只比 B 快 <code>0.08 s</code>！
        </div>
      </div>

      {/* Lab A: Goodput Collapse */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 过载时的“完成吞吐 vs 有效吞吐 (Goodput)”剪刀差</div>
        <div className="ch4-bar-list">
          {GOODPUT_RATES.map((r) => (
            <div key={r.rate} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: r.rate === '16 req/s' ? '#d4735e' : r.rate === '4 req/s' ? '#63d48c' : '#7ab3f8' }}>{r.rate}</strong>
                <span className="mono ch4-bar-sub">{`${r.note} · ${r.energyJ.toFixed(0)} J/合格`}</span>
              </div>
              <div className="ch4-bar-track" style={{ position: 'relative' }}>
                <div style={{ width: `${(r.completed / 2.5) * 100}%`, height: '100%', background: 'rgba(255,255,255,0.16)', position: 'absolute', left: 0, top: 0 }} />
                <div style={{ width: `${(r.goodput / 2.5) * 100}%`, height: '100%', background: r.rate === '16 req/s' ? '#d4735e' : '#52d1a0', position: 'absolute', left: 0, top: 0 }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: r.rate === '16 req/s' ? '#d4735e' : '#63d48c' }}>{`${r.goodput.toFixed(2)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>{`/ ${r.completed.toFixed(2)}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: 2D Feasible Region SVG */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 16 条 8K 长请求二维可行域决选（阴影区 = 显存与时限同时达标）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${scenario === 'base' ? 'active' : ''}`} onClick={() => setScenario('base')}>
            基准 (12 GiB · 输出 256)
          </button>
          <button type="button" className={`seg-btn ${scenario === 'mem6' ? 'active' : ''}`} onClick={() => setScenario('mem6')}>
            内存缩水 (6 GiB · 输出 256)
          </button>
          <button type="button" className={`seg-btn ${scenario === 'out16' ? 'active' : ''}`} onClick={() => setScenario('out16')}>
            短输出 (12 GiB · 输出 16)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 228" width="100%" role="img" aria-label="四种配置相对于显存与时限上限的二维可行域图">
            {/* Feasible region shaded box */}
            <rect x={padL} y={sy(timeLimit)} width={sx(memLimit) - padL} height={sy(0) - sy(timeLimit)} fill="rgba(82,209,160,0.12)" stroke="none" />
            <text x={padL + 8} y={sy(0) - 8} fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">可行域（达标）</text>

            <line x1={padL} y1={padT} x2={padL} y2={228 - padB} stroke="rgba(255,255,255,0.28)" />
            <line x1={padL} y1={228 - padB} x2={740 - padR} y2={228 - padB} stroke="rgba(255,255,255,0.28)" />

            {/* Threshold lines */}
            <line x1={sx(memLimit)} y1={padT} x2={sx(memLimit)} y2={228 - padB} stroke="#eab354" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={sx(memLimit)} y={padT - 7} textAnchor="middle" fill="#eab354" fontSize="9.5" fontFamily="var(--mono)">{`显存上限 ${memLimit} GiB`}</text>
            <line x1={padL} y1={sy(timeLimit)} x2={740 - padR} y2={sy(timeLimit)} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={740 - padR - 4} y={sy(timeLimit) - 6} textAnchor="end" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">时限 7.0 s</text>

            {/* Points A/B/C/D */}
            {FINALE_CONFIGS.map((cfg) => {
              const t = scenario === 'out16' ? cfg.time16S : cfg.timeS;
              const feasible = cfg.memGiB <= memLimit && t <= timeLimit;
              const off = getLabelOffset(cfg.id);
              return (
                <g key={cfg.id}>
                  <circle cx={sx(cfg.memGiB)} cy={sy(t)} r="6.5" fill={feasible ? '#63d48c' : cfg.color} stroke="#0b0b0c" strokeWidth="1.5" />
                  <text
                    x={sx(cfg.memGiB) + off.dx}
                    y={sy(t) + off.dy}
                    textAnchor={off.anchor}
                    fill={feasible ? '#63d48c' : cfg.color}
                    fontSize="10"
                    fontFamily="var(--mono)"
                    fontWeight="600"
                  >
                    {`${cfg.id} (${cfg.memGiB}G, ${t.toFixed(2)}s)`}
                  </text>
                </g>
              );
            })}

            <text x={padL + W / 2} y={220} textAnchor="middle" fill="#a19f9a" fontSize="10">KV 及辅助缓冲区占用 (GiB) · 纵轴为总耗时 (s)</text>
          </svg>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：有效吞吐 Goodput">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="同时约束正确性与按期性的有效吞吐"
            tone="#d4735e"
            shapeTex={String.raw`\text{req/s}`}
            tex={String.raw`R_{\mathrm{good}} = \frac{\sum_i Q_i \cdot D_i}{T_{\mathrm{obs}}}`}
            summary="Q_i=1 表示回答正确，D_i=1 表示按时返回。只要错一个或慢半拍，该请求贡献直接归零——它消耗的 GPU 电费却仍要计入分母成本！"
          />
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 8 Dual Ledger */}
      <MathDeepDive defaultOpen badge="默认展开 · 第 8 章终极双表" title="A/B/C/D 四方案总账 & RTX PRO 6000 实测效率校准表">
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>方案</th>
                <th>显存 (GiB)</th>
                <th>256 tok 耗时</th>
                <th>16 tok 耗时</th>
                <th>基准结论</th>
              </tr>
            </thead>
            <tbody>
              {FINALE_CONFIGS.map((r) => (
                <tr key={r.id}>
                  <td><strong style={{ color: r.color }}>{r.name}</strong></td>
                  <td className="mono">{`${r.memGiB.toFixed(2)}`}</td>
                  <td className="mono">{`${r.timeS.toFixed(2)} s`}</td>
                  <td className="mono">{`${r.time16S.toFixed(2)} s`}</td>
                  <td style={{ color: r.ok ? '#63d48c' : '#8c8a85' }}>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>2K 批大小</th>
                <th>每轮读取</th>
                <th>1792 GB/s 下界</th>
                <th>实测耗时</th>
                <th>MBU (带宽)</th>
                <th>MFU (Prefill)</th>
              </tr>
            </thead>
            <tbody>
              {RTX_PRO_6000_EFFICIENCY.map((r) => (
                <tr key={r.batch}>
                  <td><strong>{`Batch ${r.batch}`}</strong></td>
                  <td className="mono">{r.readGB}</td>
                  <td className="mono">{r.lbMs}</td>
                  <td className="mono">{r.measMs}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{r.mbu}</td>
                  <td className="mono" style={{ color: '#7ab3f8' }}>{r.mfu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 9 章《分布式推理》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              单实例已经压到极致了！下一步把“读长文（Prefill）”和“逐字吐（Decode）”拆开到不同机器池（PD 分离），看清多级 KV 池与弹性扩缩容。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch9')}>
            <span>前往第 9 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
