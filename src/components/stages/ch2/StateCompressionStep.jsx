import { useState } from 'react';
import { STATE_ARCHITECTURES, calcStateMiB } from '../../../data/ch2Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch2FormulaLadder from './Ch2FormulaLadder.jsx';

const CTX_STOPS = [1024, 4096, 8192, 32768, 131072, 1048576];
const CTX_LABELS = {
  1024: '1K',
  4096: '4K',
  8192: '8K',
  32768: '32K',
  131072: '128K',
  1048576: '1M',
};

function fmtSizeMiB(mib) {
  if (mib >= 1024) return `${(mib / 1024).toFixed(2)} GiB`;
  return `${mib.toFixed(1)} MiB`;
}

export default function StateCompressionStep() {
  const [ctxIdx, setCtxIdx] = useState(2); // Default 8K
  const [absorbMode, setAbsorbMode] = useState('absorb'); // 'expand' | 'absorb'
  const H = CTX_STOPS[ctxIdx];

  const rows = STATE_ARCHITECTURES.map((a) => ({ ...a, mib: calcStateMiB(a, H) }));
  const maxMiB = Math.max(...rows.map((r) => r.mib), 1);

  return (
    <div className="stage-stack">
      <Ch2FormulaLadder activeStage={3} />

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>路线一 · 少存几组（GQA / MQA）</strong>
          以前 32 个查询头各存一份 K/V；现在每 4 个甚至 32 个查询头<strong>共用 1 份</strong>，容量直接除以 4 或 32，斜率变平，但仍然随长度线性涨。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>路线二 · 压窄保存（MLA 潜变量）</strong>
          不存展开后的大 K/V，只存一个很瘦的压缩向量 <code>c</code>。查账时靠<strong>矩阵乘法结合律</strong>把放大矩阵吸收到当前 1 个新词 <code>q</code> 身上，8K 下直接省 <strong>53 倍</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>路线三 · 定长摘要 + 跨层共享</strong>
          用固定大小的记忆矩阵（Linear/KDA）取代越滚越长的列表，或像 V4.1 Flash 一样让 40 层<strong>共享仅 4 层全局 KV</strong>，1M 上下文依然极轻！
        </div>
      </div>

      {/* Main Interactive Comparison */}
      <div className="panel-box">
        <div className="mono panel-kicker">交互对比 · 同一篇对话长度 H 下，5 代架构的单请求状态显存占用</div>
        <div className="sub-toolbar">
          {CTX_STOPS.map((val, idx) => (
            <button
              key={val}
              type="button"
              className={`seg-btn ${ctxIdx === idx ? 'active' : ''}`}
              onClick={() => setCtxIdx(idx)}
            >
              {CTX_LABELS[val]}
            </button>
          ))}
        </div>

        <div className="kv-stair-rows">
          {rows.map((r) => {
            const pct = Math.max((r.mib / maxMiB) * 100, 1.5);
            return (
              <div key={r.id} className="state-bar-card">
                <div className="state-bar-top">
                  <div>
                    <strong style={{ color: r.color }}>{r.label}</strong>
                    <span className="state-bar-model">{` · ${r.model}`}</span>
                  </div>
                  <span className="mono" style={{ color: r.color, fontWeight: 600 }}>{fmtSizeMiB(r.mib)}</span>
                </div>
                <div className="vram-track" style={{ height: 14, marginTop: 4 }}>
                  <div className="vram-seg" style={{ width: `${pct}%`, background: r.color }} />
                </div>
                <div className="state-bar-note">{r.note}</div>
              </div>
            );
          })}
        </div>

        {/* Crossover insight callout */}
        <div className="lens-explain" style={{ marginTop: 12 }}>
          <strong style={{ color: '#52d1a0' }}>反直觉发现 · 混合线性注意力的交叉点 H*：</strong>
          <span>
            看 <code>1K</code> 时，Kimi K3（<code>{fmtSizeMiB(calcStateMiB(STATE_ARCHITECTURES[2], 1024))}</code>）反而比 Qwen3-8B（<code>144.0 MiB</code>）更占空间！因为它的 69 层 KDA 必须提前预留固定矩阵（<code>414 MiB</code>，另加约 <code>19 MiB</code> 缓冲）。
            直到对话长度跨过交叉点 <strong><code>H*</code>（Qwen3.6 约为 3,168 tok，Kimi K3 约为 16.4K tok）</strong>，定长矩阵的优势才彻底碾压传统 KV 列表。
          </span>
        </div>
      </div>

      {/* MLA Matrix Absorption Mini-Demo */}
      <div className="panel-box">
        <div className="mono panel-kicker">巧妙一招 · MLA 为什么要“吸收矩阵”（Kimi K3 24 层 MLA 省 53 倍）？</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${absorbMode === 'expand' ? 'active' : ''}`} onClick={() => setAbsorbMode('expand')}>
            笨办法：先还原成展开 K/V（8K 占 11.25 GiB）
          </button>
          <button type="button" className={`seg-btn ${absorbMode === 'absorb' ? 'active' : ''}`} onClick={() => setAbsorbMode('absorb')}>
            聪明办法：把 U_K 吸收进 q（8K 仅 216 MiB！）
          </button>
        </div>

        <div className="vlm-note-grid">
          <div className="vlm-note-card" style={absorbMode === 'expand' ? { borderColor: 'var(--hot-border)', background: 'rgba(212,115,94,0.08)' } : undefined}>
            <div className="vlm-note-card-title" style={{ color: '#d4735e' }}>笨办法 · 把 8,192 份压缩包全解压</div>
            <p style={{ margin: 0 }}>
              先算 <code>K = c × U_K</code>，把所有历史 <code>c</code> 还原成 64 个头的大矩阵再和 <code>q</code> 相乘——结果显存里得存 <strong><code>11,520 MiB (11.25 GiB)</code></strong>！
            </p>
          </div>
          <div className="vlm-note-card" style={absorbMode === 'absorb' ? { borderColor: 'var(--ok-border)', background: 'rgba(99,212,140,0.08)' } : undefined}>
            <div className="vlm-note-card-title" style={{ color: '#63d48c' }}>聪明办法 · 乘法结合律改括号位置</div>
            <p style={{ margin: 0 }}>
              <code>q · (c · U_K)ᵀ = (q · U_Kᵀ) · cᵀ</code>！只给当前<strong>那 1 个新词 q</strong> 乘一次 <code>U_Kᵀ</code>，显存里永远只存瘦瘦的 <code>c</code>——<strong><code>216 MiB</code>（小了 53 倍！）</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：混合状态公式 M_fixed + c×H 与交叉点 H*"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="混合注意力的状态体积通用公式"
            tone="#52d1a0"
            shapeTex={String.raw`\text{固定项} + \text{线性项}`}
            tex={String.raw`M_{\mathrm{state}}(H) = M_{\mathrm{fixed}} + c_{\mathrm{state}} \times H`}
            summary="不管你混搭了多少层线性递推和多少层传统注意力，总状态永远拆成两块相加：不随长度变的固定矩阵（M_fixed）+ 每多 1 词才增加的列表开销（c_state × H）。"
            liveStrip={
              <span className="mono">
                {`Qwen3.6 @ H=${CTX_LABELS[ctxIdx]}: 61.88 MiB + ${(20 * H / 1024).toFixed(1)} MiB = ${fmtSizeMiB(calcStateMiB(STATE_ARCHITECTURES[3], H))}`}
              </span>
            }
          >
            <FormulaDetailFold title="每个符号和 + / × 含义" tag="符号含义" tone="#52d1a0" defaultOpen>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#b497f8' }}>M_fixed（固定状态）</div>像线性注意力 / KDA 的二维递推矩阵，写 100 字还是 100 万字，大小都纹丝不动（Qwen3.6 为 <code>61.875 MiB</code>）。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#4fd1c5' }}>c_state × H（增长部分）</div>剩下的传统注意力层每词新增 <code>c_state</code> 字节（Qwen3.6 为 <code>20 KiB</code>），乘上总长度 <code>H</code>，两者用 <code>+</code> 相加。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge from="知道固定项与增长项" to="什么时候长文本优势才显现？">
            让“不动的固定项”刚好等于“随长度长出来的增长项”，就得到了交叉点 H*。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="固定状态与线性增长的交叉点 H*"
            tone="#b497f8"
            shapeTex={String.raw`\text{短文 vs 长文分水岭}`}
            tex={String.raw`H_* = \frac{M_{\mathrm{fixed}}}{c_{\mathrm{state}}}`}
            summary="用固定项除以每词斜率：当对话长度 H < H* 时，固定矩阵占大头；只有当 H > H* 时，线性增长部分才会反超固定项，混合架构的长文红利全面爆发。"
            liveStrip={<span className="mono">{`Qwen3.6: 61.875 MiB ÷ 20 KiB/tok = 3,168 tok`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
