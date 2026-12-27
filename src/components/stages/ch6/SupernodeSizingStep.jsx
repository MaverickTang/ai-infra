import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  INSTANCE_SPLIT_COMPARE,
  SIX_PARALLELISMS,
  V41_FLASH_SCALING,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function SupernodeSizingStep({ onJumpChapter }) {
  const [splitId, setSplitId] = useState('4xTP2');
  const [focusGpu, setFocusGpu] = useState(64);

  const splitItem = INSTANCE_SPLIT_COMPARE.find((s) => s.id === splitId) || INSTANCE_SPLIT_COMPARE[0];
  const maxTps = Math.max(...V41_FLASH_SCALING.map((r) => r.tpsPerGpu));

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={5} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#63d48c' }}>① 8 张卡切 4×TP2 还是合成 1×TP8？</strong>
          <strong>TP 越小越好，省卡全扩 DP！</strong>4×TP2 全部 119.1 ms 达标且成本只要 <code>0.238 GPU·s</code>；合成 1×TP8 不仅超时违约/贵 84%，坏 1 张卡就全站停服！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 为什么 64 卡超节点吞吐暴涨 7.38×？</strong>
          不是算力变多了！而是 491.9 GB 稀疏专家摊给 64 卡后，<strong>每卡腾出 50 GB 显存装下 9.1× 并发 KV 会话</strong>，算术强度瞬间拉爆！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 超节点是不是越大越强？</strong>
          不是！过 128 卡后权重已摊薄到 11 GB，再扩卡腾不出多少显存，<strong>跨卡 All-to-All 通信却线性上涨</strong>，256 卡单卡吞吐反跌回 <code>18,408</code>！
        </div>
      </div>

      {/* Lab A: 4xTP2 vs 1xTP8 */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 8×H100 服务 4 路 128K 会话（截止期限 SLO ≤ 130 ms）</div>
        <div className="sub-toolbar">
          {INSTANCE_SPLIT_COMPARE.map((s) => (
            <button key={s.id} type="button" className={`seg-btn ${splitId === s.id ? 'active' : ''}`} onClick={() => setSplitId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">延迟 SLO 达标情况</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.latency}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单会话机器成本</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.cost}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">故障爆炸半径</div>
            <div className="vlm-kpi-val" style={{ fontSize: '0.86rem', color: splitItem.ok ? '#63d48c' : '#d4735e' }}>{splitItem.fault}</div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{splitItem.note}</p>
      </div>

      {/* Lab B: V4.1 Flash Inverted-U Scaling Curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · V4.1 Flash（200K 上下文，稀疏权重 491.9 GB）单卡吞吐倒 U 曲线</div>
        <div className="sub-toolbar">
          {V41_FLASH_SCALING.map((r) => (
            <button key={r.gpus} type="button" className={`seg-btn ${focusGpu === r.gpus ? 'active' : ''}`} onClick={() => setFocusGpu(r.gpus)}>
              {`${r.gpus} 卡`}
            </button>
          ))}
        </div>

        <div className="ch4-bar-list">
          {V41_FLASH_SCALING.map((r) => {
            const active = r.gpus === focusGpu;
            const col = r.gpus === 64 || r.gpus === 128 ? '#63d48c' : r.gpus === 256 ? '#eab354' : '#7ab3f8';
            return (
              <div key={r.gpus} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: active ? col : 'var(--ink-muted)' }}>{`${r.gpus} 卡（并发 ${r.sessions} 路）`}</strong>
                  <span className="mono ch4-bar-sub">{`权重 ${r.weightGB} GB · 可放 KV ${r.freeKvGB} GB`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div className="ch4-bar-fill" style={{ width: `${(r.tpsPerGpu / maxTps) * 100}%`, background: active ? col : `${col}66` }} />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: active ? col : 'var(--ink-subtle)' }}>{`${r.tpsPerGpu.toLocaleString()} tok/s`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 核心权衡公式"
        title="展开逐步数学式解析：为什么单卡吞吐呈现“先暴涨后回落”的倒 U 形？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="稀疏 MoE 超节点单卡吞吐公式"
            tone="#eab354"
            shapeTex={String.raw`\text{tok/s/GPU}`}
            tex={String.raw`\mathrm{TPS}_{\mathrm{GPU}}(N) \propto \frac{B_{\max}(N)}{T_{\mathrm{step}}(N)}`}
            summary="8→64 卡时，分母（通信）只微增 22%，分子（并发会话数 B_max）却靠摊薄 491.9 GB 稀疏权重暴涨 9.1×，所以吞吐飙升 7.38×；128→256 卡时分子几乎不动，分母持续膨胀，曲线开始掉头！"
          />
        </div>
      </MathDeepDive>

      {/* Default-Open Chapter 6 Ledger */}
      <MathDeepDive
        defaultOpen
        badge="默认展开 · 第 6 章收官双表"
        title="V4.1 Flash 超节点规模账本 & 六大并行策略选型总表"
      >
        <div className="svg-wrap wide-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>协作规模 N</th>
                <th>单卡权重</th>
                <th>剩余 KV 空间</th>
                <th>并发会话数</th>
                <th>单步耗时</th>
                <th>单卡吞吐</th>
                <th>诊断</th>
              </tr>
            </thead>
            <tbody>
              {V41_FLASH_SCALING.map((r) => (
                <tr key={r.gpus}>
                  <td><strong>{`${r.gpus} 卡`}</strong></td>
                  <td className="mono">{`${r.weightGB.toFixed(1)} GB`}</td>
                  <td className="mono">{`${r.freeKvGB.toFixed(1)} GB`}</td>
                  <td className="mono">{`${r.sessions} 路`}</td>
                  <td className="mono">{`${r.stepMs} ms`}</td>
                  <td className="mono" style={{ color: r.gpus === 64 || r.gpus === 128 ? '#63d48c' : undefined }}>{`${r.tpsPerGpu.toLocaleString()}`}</td>
                  <td style={{ color: 'var(--ink-muted)' }}>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>并行策略</th>
                <th>切分维度</th>
                <th>通信原语</th>
                <th>Nested BSP 位置</th>
              </tr>
            </thead>
            <tbody>
              {SIX_PARALLELISMS.map((p) => (
                <tr key={p.id}>
                  <td><strong style={{ color: p.color }}>{p.name}</strong></td>
                  <td>{p.slice}</td>
                  <td className="mono">{p.comm}</td>
                  <td>{p.ring}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ch4-next-bridge">
          <div>
            <strong>下一站 · 第 7 章《数据中心网络》</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              走出单机柜和超节点，几千张卡跨机房铺线怎么连才不堵车？Clos 胖树、多轨拓扑、RDMA 绕过 CPU 与拥塞丢包雪崩即将登场。
            </div>
          </div>
          <button type="button" className="capsule-btn" onClick={() => onJumpChapter('ch7')}>
            <span>前往第 7 章</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
