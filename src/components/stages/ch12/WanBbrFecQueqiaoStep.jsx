import { useState } from 'react';
import {
  QUEQIAO_BENCHMARKS,
  calcWanLossRepair,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function WanBbrFecQueqiaoStep() {
  const [lossPct, setLossPct] = useState(14);
  const w = calcWanLossRepair({ lossPct });

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 14% 随机丢包为何打死 TCP？</strong>
          传统 TCP 把丢包全当拥塞！代入 Mathis 公式速率暴跌到 <strong>0.155 Mbit/s</strong>，传 355 KB 语音要 <strong>18.3 秒</strong>——比真实可用带宽低了 <strong>1,850 倍！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>② BBR 测准带宽后还要加 FEC！</strong>
          BBR 有效吞吐可达 <strong>286.4 Mbit/s</strong>，但高丢包下逐轮重传 p99 仍拖到 <strong>1.24 s</strong>；多发 <strong>63 个 FEC 修复包 (25.7%)</strong>，99.9% 一次修复 → <strong>241 ms！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>③ Queqiao 实测复盘教会了什么？</strong>
          新建连接时直接路径 <code>1,185 ms</code> vs Queqiao <code>302 ms</code>（差 3.93×）；一旦<strong>保持连接并调优</strong>，两者变成 <strong>240.9 vs 236.5 ms</strong>——大头差距原来是实现开销！
        </div>
      </div>

      {/* Lab A: Loss Rate Toggle — Mathis vs BBR Retransmit vs Adaptive FEC */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 跨地域链路 Irvine→贵阳（RTT 0.2s · 容量膝点 333 Mbit/s · 354,640 B）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${lossPct === 14 ? 'active' : ''}`} onClick={() => setLossPct(14)}>
            高随机丢包 14% (FEC +25.7%)
          </button>
          <button type="button" className={`seg-btn ${lossPct === 3.6 ? 'active' : ''}`} onClick={() => setLossPct(3.6)}>
            低随机丢包 3.6% (FEC +8.2%)
          </button>
        </div>

        <div className="vlm-kpi-grid" style={{ marginBottom: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">Mathis TCP 吞吐上界</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${w.mathisMbps.toFixed(3)} Mb/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">BBR 实测有效吞吐</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${w.bbrEffMbps.toFixed(1)} Mb/s`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">BBR 相对 Mathis 倍率</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${Math.round(w.bbrVsMathis).toLocaleString()}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">99.9% FEC 修复包</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${w.repairPkts} 包 (${w.overheadPct}%)`}</div>
          </div>
        </div>

        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#52d1a0' }}>串行下界预算</strong><span className="mono ch4-bar-sub">RTT 200 + 模型 30 + 发送 8.5</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(w.serialBudgetMs / 1500) * 100}%`, background: '#52d1a0' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.serialBudgetMs.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#7ab3f8' }}>BBR + 自适应 FEC</strong><span className="mono ch4-bar-sub">{`冗余 ${w.overheadPct}% 免重传`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(w.fecMs / 1500) * 100}%`, background: '#7ab3f8' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.fecMs}`}</span><span style={{ color: 'var(--ink-subtle)' }}>ms</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>逐轮选择性重传 p99</strong><span className="mono ch4-bar-sub">{`期望 ${(w.retxAvgS * 1000).toFixed(0)} ms`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (w.retxP99S * 1000 / 1500) * 100)}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${w.retxP99S.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>传统 TCP Mathis</strong><span className="mono ch4-bar-sub">仅发送（满条已截断）</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: '100%', background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span style={{ color: '#d4735e' }}>{`${w.mathisTxS.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>
      </div>

      {/* Lab B: Queqiao Real Comparison & QUIC HOL */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · Queqiao 固定 354,640 B 语音交替实测 & 多流队头阻塞 (HOL)</div>
        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>连接条件</th>
                <th>直接路径 p50</th>
                <th>Queqiao p50</th>
                <th>倍率</th>
                <th>归因结论</th>
              </tr>
            </thead>
            <tbody>
              {QUEQIAO_BENCHMARKS.map((q) => (
                <tr key={q.mode}>
                  <td><strong style={{ color: q.color }}>{q.mode}</strong></td>
                  <td className="mono">{`${q.directMs.toFixed(1)} ms`}</td>
                  <td className="mono">{`${q.queqiaoMs.toFixed(1)} ms`}</td>
                  <td className="mono" style={{ color: q.color }}>{q.ratio}</td>
                  <td>{q.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginTop: 8 }}>
          多流交付对照：音频第 3s 到齐、图片第 7s 到齐。HTTP/2（TCP 单字节流）整体有序 → 音频被迫等到第 7s（队头阻塞）；QUIC 逐流有序 → 音频第 3s 立即播放，白省 4 秒！
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：窗口限速与 Mathis 模型">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="在途窗口限速"
            tone="#7ab3f8"
            shapeTex={String.raw`64\text{KB}/0.1\text{s}=5.1\text{ Mb/s}`}
            tex={String.raw`B_{\mathrm{useful}} \le \min\left(B_{\mathrm{path}},\ \frac{W}{R}\right)`}
            summary="即使物理网线有 20 Mbit/s，只要发送窗口只有 64 KB、RTT 100 ms，有效速率就被锁死在 5.1 Mbit/s！"
          />
          <FormulaBridge>
            如果路径还伴随随机丢包，传统 TCP 会直接按 Mathis 公式把窗口砍到地板。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="Mathis 丢包吞吐上界"
            tone="#d4735e"
            shapeTex={String.raw`\propto 1/\sqrt{p}`}
            tex={String.raw`B_{\mathrm{TCP}} \le \frac{\mathrm{MSS}}{R} \cdot \frac{C}{\sqrt{p}}`}
            summary="前提是“丢包 = 拥塞”。一旦出现无线误码或跨洋随机丢包，就必须换 BBR 直接测带宽并按丢包率动态配 FEC。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
