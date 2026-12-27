import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CH2_MYTHS,
  CONCURRENCY_PRESETS,
  FIVE_MODEL_LEDGER,
  calcMaxConcurrency,
  calcMaxParams,
} from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

export default function CapacityConcurrencyStep({ onJumpChapter }) {
  const [mode, setMode] = useState('forward'); // 'forward' | 'reverse'
  const [presetId, setPresetId] = useState('4090-qwen8b');
  const [ctx, setCtx] = useState(8192);
  const [wsGiB, setWsGiB] = useState(2);

  // Reverse calculation inputs (matching book Fig 2-34: 24GB 4090, 2GiB ws, 4 reqs @ 8K, BF16 -> 8.51B)
  const [revCapGB, setRevCapGB] = useState(24);
  const [revBatch, setRevBatch] = useState(4);
  const [revBw, setRevBw] = useState(2);

  const preset = CONCURRENCY_PRESETS.find((p) => p.id === presetId) || CONCURRENCY_PRESETS[0];

  const fwd = calcMaxConcurrency({
    capGB: preset.capGB,
    weightGB: preset.weightGB,
    workspaceGiB: wsGiB,
    kvKiBPerTok: preset.kvKiBPerTok,
    ctx,
  });

  const rev = calcMaxParams({
    capGB: revCapGB,
    workspaceGiB: 2,
    batch: revBatch,
    kvKiBPerTok: 144,
    ctx: 8192,
    bW: revBw,
  });

  const pickPreset = (p) => {
    setPresetId(p.id);
    setCtx(p.ctx);
    setWsGiB(p.workspaceGiB);
  };

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={5} />

      {/* Dual-mode Calculator */}
      <div className="panel-box">
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mode === 'forward' ? 'active' : ''}`} onClick={() => setMode('forward')}>
            正推模式：这张卡最多能并发几条请求？（B_max）
          </button>
          <button type="button" className={`seg-btn ${mode === 'reverse' ? 'active' : ''}`} onClick={() => setMode('reverse')}>
            反推模式：给定并发，最多能装多大参数模型？（N_max）
          </button>
        </div>

        {mode === 'forward' ? (
          <>
            <div className="sub-toolbar" style={{ marginBottom: 8 }}>
              {CONCURRENCY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`seg-btn ${presetId === p.id ? 'active' : ''}`}
                  onClick={() => pickPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="stage-grid-2">
              <div className="vlm-slider-row">
                <span className="mono">{`上下文长度 S：${ctx}`}</span>
                <input type="range" min="1024" max="32768" step="1024" value={ctx} onChange={(e) => setCtx(Number(e.target.value))} />
              </div>
              <div className="vlm-slider-row">
                <span className="mono">{`工作区预留：${wsGiB} GiB`}</span>
                <input type="range" min="1" max="8" step="1" value={wsGiB} onChange={(e) => setWsGiB(Number(e.target.value))} />
              </div>
            </div>

            <div className="vlm-kpi-grid">
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">扣固定占用后剩余空间</div>
                <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${fwd.freeGB.toFixed(2)} GB (${fwd.freeGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">单条请求状态占显存</div>
                <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${fwd.kvReqGB.toFixed(2)} GB (${fwd.kvReqGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">最大并发请求数 B_max</div>
                <div className="vlm-kpi-val" style={{ color: fwd.bMax >= 1 ? '#63d48c' : '#d4735e' }}>
                  {`${fwd.bMax} 条`}
                  <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)', marginLeft: 6 }}>
                    {`(⌊${fwd.rawRatio.toFixed(2)}⌋)`}
                  </span>
                </div>
              </div>
            </div>

            <div className="lens-explain" style={{ marginTop: 10 }}>
              <strong style={{ color: 'var(--accent)' }}>案例说明：</strong>
              <span>{preset.note}</span>
            </div>
          </>
        ) : (
          <>
            <div className="stage-grid-3">
              <div className="vlm-slider-row">
                <span className="mono">{`显卡容量 C：${revCapGB} GB`}</span>
                <input type="range" min="16" max="96" step="8" value={revCapGB} onChange={(e) => setRevCapGB(Number(e.target.value))} />
              </div>
              <div className="vlm-slider-row">
                <span className="mono">{`目标并发 B：${revBatch} 条`}</span>
                <input type="range" min="1" max="16" step="1" value={revBatch} onChange={(e) => setRevBatch(Number(e.target.value))} />
              </div>
              <div className="ctrl-pills">
                {[2, 1, 0.5].map((bw) => (
                  <button key={bw} type="button" className={`seg-btn ${revBw === bw ? 'active' : ''}`} onClick={() => setRevBw(bw)}>
                    {bw === 2 ? 'BF16 (2B)' : bw === 1 ? '8-bit (1B)' : '4-bit (0.5B)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="vlm-kpi-grid">
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">KV 预留（按 8K/条, 144 KiB）</div>
                <div className="vlm-kpi-val" style={{ color: '#4fd1c5' }}>{`${rev.kvAllGB.toFixed(2)} GB (${rev.kvAllGiB.toFixed(2)} GiB)`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">留给模型权重的余量</div>
                <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${rev.weightBudgetGB.toFixed(2)} GB`}</div>
              </div>
              <div className="vlm-kpi">
                <div className="vlm-kpi-label">单卡最大参数量 N_max</div>
                <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${rev.nMaxB.toFixed(2)}B 参数`}</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 双向容量公式"
        title="展开逐步数学式解析：B_max 为什么一定要向下取整 ⌊·⌋？"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="正推：单卡最多同时装几条请求？"
            tone="#63d48c"
            shapeTex={String.raw`\lfloor \cdot \rfloor = \text{向下取整}`}
            tex={String.raw`B_{\max} = \left\lfloor \frac{M_{\mathrm{device}} - M_{\mathrm{weight}} - M_{\mathrm{workspace}}}{M_{\mathrm{state/req}}} \right\rfloor`}
            summary="分子先用两个减号把固定占用（权重 + 工作区）扣掉，得到真正能分给聊天的“自由空间”；再除以单条请求的状态大小，最后向下取整——因为剩余空间装“0.53 条请求”没有任何意义！"
            liveStrip={<span className="mono">{`(${preset.capGB} − ${preset.weightGB.toFixed(2)} − ${(wsGiB * 1.07374).toFixed(2)}) ÷ ${fwd.kvReqGB.toFixed(2)} = ${fwd.rawRatio.toFixed(2)} → ${fwd.bMax} 条`}</span>}
          >
            <FormulaDetailFold title="混合注意力别忘了一件大事" tag="避坑" tone="#eab354">
              <p>
                对于 Qwen3.6 或 Kimi K3 这类混合注意力模型，<strong>固定递推矩阵（M_fixed）也是每条请求独享一份的</strong>，必须和 KV 缓存一起算进分母 <code>M_state/req</code> 里！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaStepCard
            step={2}
            total={2}
            title="反推：给定并发，最多能买多大参数模型？"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{Bytes} \div b_W \to \text{参数量}`}
            tex={String.raw`N_{\max} = \frac{C - M_0 - B \times K}{b_W}`}
            summary="把总显存 C 扣掉工作区 M_0 和全部 B 条请求的状态（B×K），剩下多少字节留给模型权重，再除以每个参数占几字节 b_W，就是能塞下的最大参数量！"
            liveStrip={<span className="mono">{`(${revCapGB} − 2.15 − ${rev.kvAllGB.toFixed(2)}) GB ÷ ${revBw} B = ${rev.nMaxB.toFixed(2)}B`}</span>}
          />
        </div>
      </MathDeepDive>

      {/* Default-Open Hardcore 5-Model Ledger & 4 Myths */}
      <MathDeepDive
        defaultOpen
        badge="硬核全景总账"
        title="五款现代旗舰模型横向对比表 + 第 2 章四大避坑误区"
      >
        <div className="attn-matrix-scroll" style={{ marginBottom: 14 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>模型（结构类型）</th>
                <th>逻辑参数</th>
                <th>BF16 权重</th>
                <th>8K Prefill</th>
                <th>8K Decode</th>
                <th>1M Decode</th>
                <th>8K 状态</th>
                <th>1M 状态</th>
              </tr>
            </thead>
            <tbody>
              {FIVE_MODEL_LEDGER.map((m) => (
                <tr key={m.name} className={m.name === 'DeepSeek V4.1 Flash' ? 'is-focus' : ''}>
                  <td>
                    <strong>{m.name}</strong>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-subtle)' }}>{m.type}</div>
                  </td>
                  <td className="mono">{m.params}</td>
                  <td className="mono">{m.bf16GB}</td>
                  <td className="mono">{m.prefill8K}</td>
                  <td className="mono">{m.dec8K}</td>
                  <td className="mono" style={{ color: '#4fd1c5' }}>{m.dec1M}</td>
                  <td className="mono">{m.state8K}</td>
                  <td className="mono" style={{ color: '#52d1a0' }}>{m.state1M}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mono panel-kicker">第 2 章四大常见认知误区（避坑总结）</div>
        <div className="assumption-grid">
          {CH2_MYTHS.map((item) => (
            <div key={item.myth} className="assumption-card" style={{ cursor: 'default' }}>
              <span className="assumption-old">{`✗ 误区：${item.myth}`}</span>
              <span style={{ fontSize: '0.8rem', color: '#63d48c', lineHeight: 1.6 }}>{`✓ 真相：${item.truth}`}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14 }}>
          <button type="button" className="ctrl-btn primary" onClick={() => onJumpChapter?.('ch3')}>
            接着看第 3 章：加上时间轴与排队（规划中） <ArrowRight size={14} />
          </button>
        </div>
      </MathDeepDive>
    </div>
  );
}
