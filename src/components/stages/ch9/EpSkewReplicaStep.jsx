import { useState } from 'react';
import {
  EP_PIPELINE_EX95,
  V41_PROD_CONFIG,
  calcEpSkew,
  calcReplicaPayback,
} from '../../../data/ch9Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch9FormulaLadder from './Ch9FormulaLadder.jsx';

export default function EpSkewReplicaStep() {
  const [ep, setEp] = useState(256);
  const [hotMult, setHotMult] = useState(4);
  const [copyMode, setCopyMode] = useState('nvlink');

  const sk = calcEpSkew({ ep, hotMult });
  const payNv = calcReplicaPayback({ bwGBs: 450 });
  const payNet = calcReplicaPayback({ bwGBs: 50 });
  const payCur = copyMode === 'nvlink' ? payNv : payNet;

  const epList = [8, 32, 64, 256];
  const epBars = epList.map((e) => calcEpSkew({ ep: e, hotMult }));

  return (
    <div className="stage-stack">
      <Ch9FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 为什么 EP 越大，热点越致命？</strong>
          每张卡只分 <code>1</code> 个专家（<code>EP256</code>）时，一个 <strong>4× 热点专家</strong>会直接让那张卡多干 <strong>4.0×</strong> 的活，其他平均卡干等空转 <strong>75%</strong>！同样热点在 <code>EP8</code> 上只多 <code>+8.2%</code>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 冗余副本几批能回本？</strong>
          复制 7 份热点专家（<code>252 MiB</code>）每批省 <code>0.240 ms</code>：机内 <strong>NVLink (450 GB/s)</strong> 只需 <code>0.622 ms</code> → <strong>3 批回本</strong>；跨机网卡 (50 GB/s) 要 <code>5.32 ms</code> → <strong>23 批回本</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ DeepSeek V4.1 生产怎么选？</strong>
          Prefill 和 Decode <strong>完全反过来</strong>：Prefill 用 <strong>EP2–8</strong> 保住批量省流量，Decode 用 <strong>EP64–128</strong> 砍小每卡权重！
        </div>
      </div>

      {/* Lab A: EP Skew Amplifier */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 大 EP 热点放大效应（n=1024, k=8, E=256 · 均值 32 行/专家）</div>
        <div className="sub-toolbar">
          {epList.map((e) => (
            <button key={e} type="button" className={`seg-btn ${ep === e ? 'active' : ''}`} onClick={() => setEp(e)}>
              {`EP${e} (${256 / e} 专家/卡)`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`最热单个专家的倍率：${hotMult}× 均值（${(hotMult * 32).toFixed(0)} 行）`}</span>
          <input type="range" min="1" max="8" step="0.5" value={hotMult} onChange={(e) => setHotMult(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          {epBars.map((b) => {
            const pct = Math.min(100, (b.moeLb / Math.max(4, hotMult)) * 100);
            const active = b.ep === ep;
            return (
              <div key={b.ep} className="ch4-bar-row">
                <div className="ch4-bar-meta">
                  <strong style={{ color: active ? '#d4735e' : '#a19f9a' }}>{`EP${b.ep} (${b.perCardExp} exp/卡)`}</strong>
                  <span className="mono ch4-bar-sub">{`纯随机抖动基线 ${b.randomBaseline.toFixed(2)}×`}</span>
                </div>
                <div className="ch4-bar-track">
                  <div
                    className="ch4-bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: b.moeLb >= 2 ? '#d4735e' : b.moeLb >= 1.3 ? '#eab354' : '#52d1a0',
                    }}
                  />
                </div>
                <div className="ch4-bar-val mono">
                  <span style={{ color: b.moeLb >= 2 ? '#d4735e' : '#f2efe9' }}>{`${b.moeLb.toFixed(2)}×`}</span>
                  <span style={{ color: 'var(--ink-subtle)' }}>{`+${b.extraPct.toFixed(0)}%`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">{`EP${ep} 最忙卡负载`}</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${Math.round(sk.hotCardRows)} / ${Math.round(sk.idealCardRows)} 行`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">moe_lb 均衡比</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${sk.moeLb.toFixed(3)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">均值卡干等比例</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${sk.idlePctAvg.toFixed(1)}%`}</div>
          </div>
        </div>
      </div>

      {/* Lab B: Ex 9.5 Pipeline & Ex 9.6 Replica Payback */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 例 9.5 通信计算流水 & 例 9.6 热点副本回本批数（7×36 = 252 MiB）</div>
        <div className="ch4-bar-list">
          {EP_PIPELINE_EX95.map((row) => (
            <div key={row.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: row.color }}>{row.label}</strong>
                <span className="mono ch4-bar-sub">{row.note}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${(row.totalMs / 2.1) * 100}%`, background: row.color }} />
              </div>
              <div className="ch4-bar-val mono">
                <span style={{ color: row.color }}>{`${row.totalMs.toFixed(3)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>ms</span>
              </div>
            </div>
          ))}
        </div>

        <div className="sub-toolbar" style={{ marginTop: 14 }}>
          <button type="button" className={`seg-btn ${copyMode === 'nvlink' ? 'active' : ''}`} onClick={() => setCopyMode('nvlink')}>
            机内 HGX NVLink (450 GB/s)
          </button>
          <button type="button" className={`seg-btn ${copyMode === 'cx7' ? 'active' : ''}`} onClick={() => setCopyMode('cx7')}>
            跨机 ConnectX-7 (50 GB/s)
          </button>
        </div>
        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">串行复制准备耗时</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${payCur.prepMs.toFixed(3)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每批稳态节省</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${payCur.savePerBatchMs.toFixed(3)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最少回本批数</div>
            <div className="vlm-kpi-val" style={{ color: copyMode === 'nvlink' ? '#63d48c' : '#d4735e' }}>
              {`第 ${payCur.paybackBatches} 批`}
            </div>
          </div>
        </div>
      </div>

      {/* V4.1 Production Contrast Table */}
      <div className="panel-box">
        <div className="mono panel-kicker">真实生产对照 · DeepSeek V4.1 的双时间尺度 EPLB（快统计 · 慢重排）</div>
        <div className="svg-wrap wide-scroll">
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>阶段</th>
                <th>并行度</th>
                <th>冗余副本</th>
                <th>EPLB 快慢窗口</th>
                <th>实测 moe_lb</th>
                <th>核心原因</th>
              </tr>
            </thead>
            <tbody>
              {V41_PROD_CONFIG.map((r) => (
                <tr key={r.stage}>
                  <td><strong style={{ color: r.color }}>{r.stage}</strong></td>
                  <td className="mono">{r.ep}</td>
                  <td className="mono">{r.redundant}</td>
                  <td className="mono">{r.window}</td>
                  <td className="mono" style={{ color: '#63d48c' }}>{r.lb}</td>
                  <td>{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：EP Skew 放大公式与副本回本批数">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="最忙卡负载比 moe_lb"
            tone="#d4735e"
            shapeTex={String.raw`\ge 1.0`}
            tex={String.raw`\mathrm{moe\_lb} = \frac{h \cdot \bar r + (E/\mathrm{EP} - 1) r_{\mathrm{other}}}{nk / \mathrm{EP}}`}
            summary="分母是每张卡的理想平均行数；当每卡专家数 E/EP 降到 1（如 EP256），热点再也没有同卡的冷门专家帮忙平均摊薄！"
            liveStrip={<span>{`当前 EP${ep}, ${hotMult}× 热点 → moe_lb = ${sk.moeLb.toFixed(3)}（均值卡等待 ${sk.idlePctAvg.toFixed(1)}%）`}</span>}
          />
          <FormulaBridge>
            既然单卡不能再靠冷专家对冲，工程上就给热点多放几份副本——用“一次拷贝”换“后续每批省时”。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="副本复制成本回本条件"
            tone="#eab354"
            shapeTex={String.raw`\text{batches}`}
            tex={String.raw`N_{\mathrm{pay}} = \left\lceil \frac{c\alpha + (c W_e / B_{\mathrm{link}})}{\Delta t_{\mathrm{batch}}} \right\rceil`}
            summary="先核查每卡是否装得下冗余权重；再看热点能持续多少批——若热点 10 批就飘走，跨机 23 批才回本的做法反而亏本！"
            liveStrip={<span>{`当前 ${copyMode === 'nvlink' ? 'NVLink' : 'CX-7'}：${payCur.prepMs.toFixed(3)} ms ÷ ${payCur.savePerBatchMs.toFixed(3)} ms → ${payCur.paybackBatches} 批`}</span>}
          >
            <FormulaDetailFold label="为什么必须把“统计窗口”和“重排周期”拆开？">
              <ul>
                <li>统计窗口短（<code>100</code> 或 <code>1,000</code> 步）：负载刚漂移就能立刻察觉。</li>
                <li>重排周期长（<code>1,000</code> 或 <code>10,000</code> 步）：把搬运权重的开销摊薄到足够多批里，避免来回折腾抖动。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
