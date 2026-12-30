import { Fragment, useState } from 'react';
import {
  SPLIT_K_COMPARE,
  bankOf,
  calcBankConflictStats,
} from '../../../data/ch5Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch5FormulaLadder from './Ch5FormulaLadder.jsx';

export default function BankConflictSplitStep() {
  const [mode, setMode] = useState('naive'); // 'naive' | 'padding' | 'swizzle'
  const [accessDir, setAccessDir] = useState('col'); // 'row' | 'col'
  const [fixedIdx, setFixedIdx] = useState(0);
  const [splitId, setSplitId] = useState('split8');

  const stats = calcBankConflictStats(mode, accessDir, fixedIdx);
  const splitItem = SPLIT_K_COMPARE.find((s) => s.id === splitId) || SPLIT_K_COMPARE[1];

  // Build 8x8 visual preview slice of the 32x32 matrix
  const rows = [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = [0, 1, 2, 3, 4, 5, 6, 7];
  const visitedBanks = new Map();
  for (let i = 0; i < 8; i++) {
    const r = accessDir === 'row' ? fixedIdx : i;
    const c = accessDir === 'row' ? i : fixedIdx;
    const b = bankOf(mode, r, c);
    visitedBanks.set(b, (visitedBanks.get(b) || 0) + 1);
  }

  return (
    <div className="stage-stack">
      <Ch5FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          把小块搬进 Shared Memory 后，32 个并行访问通道（Bank）若撞进同一个窗口就会被迫排 <strong>32 轮长队</strong>；用 <strong>XOR Swizzle（<code>c ⊕ r</code>）</strong>零空间浪费即可 1 拍打通。另一方面，把归约切段（Split-K）虽然并行更高，却会因为浮点舍入触发微小的数值漂移。
        </p>
        <div className="step-lead-meta">
          <span><code>Bank Conflict</code>（存储体冲突：同拍多线撞进同一 SMEM 通道排队）</span>
          <span><code>ULP</code>（Unit in the Last Place，相邻浮点数最小刻度间距）</span>
          <span><code>Logprobs / KL 散度</code>（对数概率 / 衡量两分布差异的指标）</span>
        </div>
      </div>

      {/* Lab A: 32-Bank Shared Memory Visual Grid */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 32-Bank 共享内存冲突图解（展示左上 8×8 子块，统计全 32 线程）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mode === 'naive' ? 'active' : ''}`} onClick={() => setMode('naive')}>
            原始布局 (32r + c)
          </button>
          <button type="button" className={`seg-btn ${mode === 'padding' ? 'active' : ''}`} onClick={() => setMode('padding')}>
            Padding 行尾塞空 (+3.125%)
          </button>
          <button type="button" className={`seg-btn ${mode === 'swizzle' ? 'active' : ''}`} onClick={() => setMode('swizzle')}>
            XOR Swizzle (c ⊕ r)
          </button>
        </div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${accessDir === 'row' ? 'active' : ''}`} onClick={() => setAccessDir('row')}>
            按行访问 (row = {fixedIdx})
          </button>
          <button type="button" className={`seg-btn ${accessDir === 'col' ? 'active' : ''}`} onClick={() => setAccessDir('col')}>
            按列访问 (col = {fixedIdx})
          </button>
          <button type="button" className="seg-btn" onClick={() => setFixedIdx((v) => (v + 1) % 8)}>
            {`换一条${accessDir === 'row' ? '行' : '列'} (#${fixedIdx} → #${(fixedIdx + 1) % 8})`}
          </button>
        </div>

        <div className="ch5-bank-wrap">
          <div className="ch5-bank-grid">
            <div className="ch5-bank-hdr mono">r\c</div>
            {cols.map((c) => (
              <div key={`ch-${c}`} className="ch5-bank-hdr mono">{c}</div>
            ))}
            {rows.map((r) => (
              <Fragment key={`row-${r}`}>
                <div className="ch5-bank-hdr mono">{r}</div>
                {cols.map((c) => {
                  const b = bankOf(mode, r, c);
                  const isActive = (accessDir === 'row' && r === fixedIdx) || (accessDir === 'col' && c === fixedIdx);
                  const isConflict = isActive && (visitedBanks.get(b) || 0) > 1;
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`ch5-bank-cell mono ${isActive ? (isConflict ? 'is-conflict' : 'is-ok') : ''}`}
                      title={`元素 (${r}, ${c}) → Bank #${b}`}
                    >
                      {`B${b}`}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 12 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">全 32 线程同拍冲突路数</div>
            <div className="vlm-kpi-val" style={{ color: stats.maxWays > 1 ? '#d4735e' : '#63d48c' }}>
              {`${stats.maxWays} 路（需 ${stats.rounds} 轮）`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">额外共享内存浪费</div>
            <div className="vlm-kpi-val" style={{ color: stats.extraSpacePct > 0 ? '#eab354' : '#63d48c' }}>
              {`${stats.extraSpacePct.toFixed(3)}%`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">128B 向量对齐</div>
            <div className="vlm-kpi-val" style={{ color: stats.aligned128 ? '#63d48c' : '#eab354' }}>
              {stats.aligned128 ? '保持对齐 ✓' : '对齐被破坏'}
            </div>
          </div>
        </div>
      </div>

      {/* Lab B: Split-8 Reduction & 166 ULP */}
      <div className="panel-box">
        <div className="mono panel-kicker">数值漂移 · RMSNorm 行内归约切分（[1024, 4096] FP32）与浮点非结合律事故</div>
        <div className="sub-toolbar">
          {SPLIT_K_COMPARE.map((s) => (
            <button key={s.id} type="button" className={`seg-btn ${splitId === s.id ? 'active' : ''}`} onClick={() => setSplitId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">并行任务数</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{splitItem.tasks.toLocaleString()}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单任务片上缓存</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${splitItem.bufKiB} KiB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">HBM 总读写流量</div>
            <div className="vlm-kpi-val" style={{ color: splitItem.trafficMiB > 25 ? '#eab354' : '#63d48c' }}>
              {`${splitItem.trafficMiB.toFixed(1)} MiB`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">FP32 累加偏差</div>
            <div className="vlm-kpi-val" style={{ color: splitItem.ulpDiff > 0 ? '#d4735e' : '#63d48c' }}>
              {`${splitItem.ulpDiff} ULP`}
            </div>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{splitItem.note}</p>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#d4735e' }}>3 个数字秒懂浮点非结合律（改个括号答案就变）：</strong>
          <span className="mono">
            {`(1e16 + (−1e16)) + 1 = ${(1e16 + -1e16) + 1}   vs   1e16 + (−1e16 + 1) = ${1e16 + (-1e16 + 1)}`}
          </span>
          <span>——因为浮点数只有有限位小数，大数吃小数时会先把 <code>+1</code> 舍掉变成 <code>0</code>！</span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 2 步公式链"
        title="展开逐步数学式解析：Bank 映射函数与浮点非结合律"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="32-Bank 映射：为什么 c ⊕ r 神奇解堵？"
            tone="#b497f8"
            shapeTex={String.raw`\text{1 轮完成}`}
            tex={String.raw`\begin{aligned}
\mathrm{Bank}_{\mathrm{naive}}(r,c) &= (32r + c) \bmod 32 = c \\
\mathrm{Bank}_{\mathrm{pad}}(r,c) &= (33r + c) \bmod 32 = (r + c) \bmod 32 \\
\mathrm{Bank}_{\mathrm{swizzle}}(r,c) &= c \oplus r
\end{aligned}`}
            summary="异或（⊕）在固定任意一个输入时都是一一对应（双射）！所以固定 r 扫列 c 时，c ⊕ r 遍历全部 32 个 Bank；固定 c 扫行 r 时，c ⊕ r 同样遍历全部 32 个 Bank——零字节浪费！"
            liveStrip={<span className="mono">{`当前模式 ${mode} · ${accessDir === 'row' ? '按行' : '按列'}访问 → ${stats.maxWays} 路冲突`}</span>}
          >
            <FormulaDetailFold title="三种布局一行一列怎么算？" tag="符号 + 算例" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>Naive：只看列号 c</div>按列读（固定 <code>c=0</code>）时 32 个线程全挤进 <code>B0</code>，排队 <code>32 轮</code>！</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>Padding vs Swizzle</div>Padding 多插 1 列浪费 <code>3.125%</code> 且破坏 128B 对齐；<code>c ⊕ r</code> 靠异或把地址重新洗牌，零浪费实现行列全 1 轮。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>

          <FormulaBridge
            from="解决片上读写堵车后"
            to="注意跨段切分带来的数值漂移陷阱"
          >
            硬件为了榨满并行度常常改变加法树形状，但浮点数加法并不严格满足结合律。
          </FormulaBridge>

          <FormulaStepCard
            step={2}
            total={2}
            title="有限尾数浮点非结合律"
            tone="#d4735e"
            shapeTex={String.raw`\Delta = 166\text{ ULP}`}
            tex={String.raw`(a + b) + c \neq a + (b + c)`}
            summary="即使温度设为 0、权重完全不动，只要推理引擎在 B=1 选 Split-K、B=32 切回普通 GEMM，同一个 Prompt 的 Logprobs 仍可能微漂；在强化学习训推对齐里甚至会放大成 KL 爆炸。"
          >
            <FormulaDetailFold title="166 ULP 会造成多大实际影响？" tag="算例 + 影响" tone="#d4735e" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#d4735e' }}>3 数玩具对比</div><code>(1e16 + 1) − 1e16 = 0</code>（1 被大数吞掉），而 <code>1e16 + (1 − 1e16) = 1</code>——只是加的顺序换了！</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>为何 RL 训推对齐最怕？</div>哪怕单层只漂几百个最小刻度，叠过几十层再进 Softmax 和 KL 散度就会放大成策略崩溃或无法复现的评测波动。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
