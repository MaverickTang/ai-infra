import { useState } from 'react';
import { calcPlatformDemand } from '../../../data/ch11Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch11FormulaLadder from './Ch11FormulaLadder.jsx';

export default function TaskResourceAreaStep() {
  const [modelS, setModelS] = useState(9);
  const [rebuild, setRebuild] = useState(false);

  const cur = calcPlatformDemand({ modelS, rebuild });

  // 3-round timeline SVG
  const padL = 58;
  const padR = 20;
  const padT = 30;
  const W = 740 - padL - padR;
  const maxT = 40;
  const sx = (t) => padL + (t / maxT) * W;

  const rounds = [0, 1, 2];

  return (
    <div className="stage-stack">
      <Ch11FormulaLadder activeStage={1} />

      <div className="step-lead" style={{ '--lead-tone': '#7ab3f8' }}>
        <p>
          Agent 工具沙箱的瓶颈常出人意料：48 核机器 CPU 才用到 <strong>30 核（62.5%）</strong>，但因为每项任务大部分时间都在等模型回复，沙箱一直躺着白占内存——按 Little 定律稳态同时常驻 <strong>300 个环境 × 2 GiB = 600 GiB</strong>，直接爆穿 <code>358 GiB</code>。只要模型一变慢，工具一核没多算也会跟着爆内存；改成“每轮重建”就能一口气压回 <strong>180 GiB</strong>。
        </p>
        <div className="step-lead-meta">
          <span><code>Little 定律</code>（Little's Law：稳态平均数量 = 到达率 λ × 平均驻留时长 T）</span>
          <span><code>Sandbox</code>（隔离沙箱环境：运行 Agent 代码/工具的安全容器或微虚拟机）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>底层原理：为何 CPU 没满、内存却先爆？</strong>
          <p>每个任务只跑 3 秒工具，但要等 27 秒模型回复。如果不释放沙箱，一个 <code>2 GiB</code> 的环境就得白白躺满 <code>30 s</code>（占用面积 <code>60 GiB·s</code>）。按 Little 定律乘以到达率 <code>10/s</code>，机房里同时堆着 <code>300</code> 个“正在睡觉”的环境——模型只要一变慢，驻留时间拉长，沙箱内存立刻跟着炸锅。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>破局机制与工程代价</strong>
          <p>改用“每轮工具执行前提前 2 秒重建、用完立刻销毁”后，驻留面积从 <code>60</code> 砍到 <code>18 GiB·s</code>，总内存稳稳压回 <code>180 GiB</code>。代价是如果工具需要保留跨轮大状态（如启动好的数据库），就不能无脑销毁，要结合下一节的只读页共享与暂停恢复策略。</p>
        </div>
      </div>

      {/* Lab A: Interactive 3-Round Task Timeline & Memory Area */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 单项任务三轮时间线与环境内存驻留面积（m5d.metal · 48 核 / 358 GiB）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${modelS === 6 ? 'active' : ''}`} onClick={() => setModelS(6)}>
            快速服务 6 s/轮 (21 s)
          </button>
          <button type="button" className={`seg-btn ${modelS === 9 ? 'active' : ''}`} onClick={() => setModelS(9)}>
            普通服务 9 s/轮 (30 s)
          </button>
          <button type="button" className={`seg-btn ${modelS === 12 ? 'active' : ''}`} onClick={() => setModelS(12)}>
            变慢服务 12 s/轮 (39 s)
          </button>
          <button type="button" className={`seg-btn ${!rebuild ? 'active' : ''}`} onClick={() => setRebuild(false)}>
            始终驻留 (60 GiB·s)
          </button>
          <button type="button" className={`seg-btn ${rebuild ? 'active' : ''}`} onClick={() => setRebuild(true)}>
            每轮重建 (18 GiB·s)
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 138" width="100%" role="img" aria-label="三轮串行任务模型调用、工具执行与环境驻留时间线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="7" width="12" height="8" fill="#7ab3f8" />
              <text x={padL + 16} y="14" fill="#7ab3f8">{`模型调用 (${modelS}s/轮)`}</text>
              <rect x={padL + 148} y="7" width="12" height="8" fill="#eab354" />
              <text x={padL + 164} y="14" fill="#eab354">工具执行 (1s/轮)</text>
              <rect x={padL + 280} y="7" width="12" height="8" fill="rgba(82,209,160,0.45)" stroke="#52d1a0" />
              <text x={padL + 296} y="14" fill="#52d1a0">2 GiB 环境驻留期</text>
            </g>

            <text x={padL - 8} y="48" textAnchor="end" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">任务流</text>
            <text x={padL - 8} y="84" textAnchor="end" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)">环境内存</text>

            {rounds.map((r) => {
              const start = r * (modelS + 1);
              const toolStart = start + modelS;
              const prepStart = toolStart - 2;
              return (
                <g key={r}>
                  <rect x={sx(start)} y={34} width={Math.max(2, sx(modelS) - sx(0) - 1)} height={20} fill="#7ab3f8" opacity="0.82" />
                  <rect x={sx(toolStart)} y={34} width={Math.max(2, sx(1) - sx(0) - 1)} height={20} fill="#eab354" />
                  {rebuild && (
                    <rect x={sx(prepStart)} y={70} width={Math.max(2, sx(3) - sx(0) - 1)} height={20} fill="rgba(82,209,160,0.4)" stroke="#52d1a0" />
                  )}
                </g>
              );
            })}

            {!rebuild && (
              <rect x={sx(0)} y={70} width={sx(cur.taskS) - sx(0)} height={20} fill="rgba(212,115,94,0.3)" stroke="#d4735e" />
            )}

            {/* 24s deadline */}
            <line x1={sx(24)} y1={26} x2={sx(24)} y2={104} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.4" />
            <text x={sx(24)} y={118} textAnchor="middle" fill="#d4735e" fontSize="9.5" fontFamily="var(--mono)">24s 期限</text>

            {[0, 10, 20, 30, 40].map((t) => (
              <text key={t} x={sx(t)} y={132} textAnchor="middle" fill="#8c8a85" fontSize="9" fontFamily="var(--mono)">{`${t}s`}</text>
            ))}
          </svg>
        </div>

        {/* 3-resource capacity bars */}
        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#7ab3f8' }}>工具 CPU 核数</strong>
              <span className="mono ch4-bar-sub">{`${cur.cpuCores.toFixed(1)} / 48 核`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, cur.cpuPct)}%`, background: cur.meetsCpu ? '#52d1a0' : '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${cur.cpuPct.toFixed(1)}%`}</span><span style={{ color: 'var(--ink-subtle)' }}>✓</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: '#eab354' }}>模型并发调用</strong>
              <span className="mono ch4-bar-sub">{`${cur.modelConc} 槽（需 ${cur.reqReps} 副本）`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, cur.modelConcPct)}%`, background: cur.modelConc <= 320 ? '#eab354' : '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${cur.modelConc}`}</span><span style={{ color: 'var(--ink-subtle)' }}>/320</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta">
              <strong style={{ color: cur.meetsMem ? '#52d1a0' : '#d4735e' }}>平台环境内存</strong>
              <span className="mono ch4-bar-sub">{`${cur.memGiB.toFixed(0)} / 358 GiB`}</span>
            </div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, cur.memPct)}%`, background: cur.meetsMem ? '#52d1a0' : '#d4735e' }} /></div>
            <div className="ch4-bar-val mono">
              <span style={{ color: cur.meetsMem ? '#63d48c' : '#d4735e' }}>{`${cur.memPct.toFixed(0)}%`}</span>
              <span style={{ color: 'var(--ink-subtle)' }}>{cur.meetsMem ? '✓' : '爆!'}</span>
            </div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：Little 定律与资源需求率">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="平台常驻环境数（Little 定律）"
            tone="#7ab3f8"
            shapeTex={String.raw`300\text{ envs}`}
            tex={String.raw`\begin{aligned}
\overline N_{\mathrm{env}} &= \lambda_{\mathrm{env}} \cdot \overline T_{\mathrm{env}} \\
&= 10 \times 30 = 300
\end{aligned}`}
            summary="每秒进来 10 个任务、每个占环境 30 秒，稳态下机器里就同时躺着 300 个环境（600 GiB）！"
            liveStrip={<span>{`当前：每项任务 ${cur.envAreaGiBS} GiB·s × 10/s = ${cur.memGiB.toFixed(0)} GiB`}</span>}
          >
            <FormulaDetailFold title="符号逐项拆解：为何“GiB·s 面积”比单看内存大小更管用？" tag="面积直觉" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>λ_env</code>（到达率）</strong>：每秒新启动多少项 Agent 任务（本例为 <code>10 任务/秒</code>）。</li>
                <li><strong><code>T̄_env</code>（平均驻留时长）</strong>：一个环境从占内存到释放的秒数（始终驻留 <code>30 s</code>，每轮重建仅 <code>9 s</code>）。</li>
                <li><strong>面积 <code>M · T̄_env × λ_env</code></strong>：单个环境占 <code>2 GiB × 30 s = 60 GiB·s</code>；踢掉等模型那 21 秒后面积缩到 <code>18 GiB·s</code>，机器平均内存直接等比例降到 <strong><code>30%</code></strong>。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            既然内存被等待期吃光，第 2 步拆开沙箱内部看看怎么“少加载 + 按需重建”把 600 GiB 压平。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="串行任务总时长"
            tone="#eab354"
            shapeTex={String.raw`21\text{ vs }30\text{ s}`}
            tex={String.raw`\begin{aligned}
T_{\mathrm{task}} &= T_{\mathrm{queue}} + T_{\mathrm{prepare}} + T_{\mathrm{commit}} \\
&\quad + \sum_{r=1}^{R}(T_{\mathrm{model},r} + T_{\mathrm{tool},r})
\end{aligned}`}
            summary="三轮工具总共才 3 秒，把准备工作藏进模型调用里之后，决定能否卡进 24 秒期限的只剩模型速度。"
          >
            <FormulaDetailFold title="符号逐项拆解：为何 DSec 敢给 CPU 做高倍超卖？" tag="超卖逻辑" tone="#eab354" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>T_queue + T_prepare + T_commit</code></strong>：一次任务在真正循环之外的固定开支（排队、环境准备、结果提交）。</li>
                <li><strong><code>∑(T_model,r + T_tool,r)</code></strong>：共 <code>R=3</code> 轮“等模型 + 跑工具”之和。三轮工具加起来才 <code>3 s</code>，其余 <code>90%</code> 时间 CPU 都在睡觉。</li>
                <li><strong>工程启示</strong>：DeepSeek DSec 统计发现 90% 沙箱平均 CPU 利用率不到 <code>5%</code>，所以单机敢跑 <code>3,200</code> 容器或 <code>800</code> microVM——真正的天花板永远是内存面积！</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
