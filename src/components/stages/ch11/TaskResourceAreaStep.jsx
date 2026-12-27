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

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① CPU 空着 18 核为啥已经爆内存？</strong>
          每秒 10 项任务、每项 3 轮（9s 等模型 + 1s 跑工具）：CPU 只占 <strong>30/48 核 (62.5%)</strong>，但沙箱一直干等模型，按 Little 定律平均常驻 <strong>300 个环境 × 2 GiB = 600 GiB &gt; 358 GiB！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 模型变慢还会拖爆工具机？</strong>
          如果单次模型调用从 <code>9s</code> 拖慢到 <strong>12s</strong>，工具一核没多算（仍 30 核），但环境驻留时间拉长到 39s，内存直接炸到 <strong>780 GiB (218%!)</strong>，模型并发也冲破 320 槽！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 怎么一口气把 600 GiB 砍到 180 GiB？</strong>
          把目录放持久存储里，改成<strong>每轮重建（2s 准备 + 1s 工具）</strong>——内存面积从 <code>60 → 18 GiB·s</code>，只多花 <strong>3 个 CPU 核</strong>（30→33 核）！
        </div>
      </div>

      {/* Lab A: Interactive 3-Round Task Timeline & Memory Area */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 单项任务三轮时间线与环境内存驻留面积（m5d.metal · 48 核 / 358 GiB）</div>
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
            tex={String.raw`\overline N_{\mathrm{env}} = \lambda_{\mathrm{env}} \cdot \overline T_{\mathrm{env}} = 10 \times 30 = 300`}
            summary="每秒进来 10 个任务、每个占环境 30 秒，稳态下机器里就同时躺着 300 个环境（600 GiB）！"
            liveStrip={<span>{`当前：每项任务 ${cur.envAreaGiBS} GiB·s × 10/s = ${cur.memGiB.toFixed(0)} GiB`}</span>}
          />
          <FormulaBridge>
            既然内存被等待期吃光，第 2 步拆开沙箱内部看看怎么“少加载 + 按需重建”把 600 GiB 压平。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="串行任务总时长"
            tone="#eab354"
            shapeTex={String.raw`21\text{ vs }30\text{ s}`}
            tex={String.raw`T_{\mathrm{task}} = T_{\mathrm{queue}} + T_{\mathrm{prepare}} + \sum_{r=1}^{R}(T_{\mathrm{model},r} + T_{\mathrm{tool},r}) + T_{\mathrm{commit}}`}
            summary="三轮工具总共才 3 秒，把准备工作藏进模型调用里之后，决定能否卡进 24 秒期限的只剩模型速度。"
          >
            <FormulaDetailFold label="为什么 DSec 敢给 CPU 做超卖？">
              <p>DeepSeek DSec 线上统计发现，90% 的沙箱平均 CPU 利用率不到 5%（大部分时间干等模型），所以单台机器才能稳跑 3,200 个容器或 800 个 microVM——真正的天花板是内存！</p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
