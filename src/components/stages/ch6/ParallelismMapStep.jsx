import { useState } from 'react';
import {
  SIX_PARALLELISMS,
  calcQwen235bTp,
} from '../../../data/ch6Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch6FormulaLadder from './Ch6FormulaLadder.jsx';

export default function ParallelismMapStep() {
  const [parId, setParId] = useState('TP');
  const [tp, setTp] = useState(8);
  const [phase, setPhase] = useState('decode');

  const par = SIX_PARALLELISMS.find((p) => p.id === parId) || SIX_PARALLELISMS[1];
  const qwen = calcQwen235bTp(tp);

  return (
    <div className="stage-stack">
      <Ch6FormulaLadder activeStage={1} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>① 为什么一定要学“多卡分工”？</strong>
          Qwen3-235B 权重高达 <strong>470.2 GB</strong>，连 80 GB 的 H100 都差 6 倍装不下！把矩阵和层拆给多张卡，就像 8 个厨师共管一桌满汉全席。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 6 种并行是一回事还是 6 个工具？</strong>
          它们只是<strong>下刀的方向不同</strong>，而且像俄罗斯套娃（<strong>Nested BSP</strong>）一样嵌套：最内层 TP/SP（通信最密），中间层 CP/EP，最外层 PP/DP！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 拆给 8 张卡就简单除以 8 吗？</strong>
          <strong>小心 KV 头复制陷阱！</strong>Qwen3-235B 只有 <strong>4 个 KV 头</strong>，塞给 8 张卡没法再切，每 2 张卡必须重复存 1 份——所以每卡 KV 占 <strong>1/4</strong> 而非 1/8！
        </div>
      </div>

      {/* Lab A: 6 Parallelisms */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 六大并行策略切片浏览器（Nested BSP 由内向外嵌套）</div>
        <div className="sub-toolbar">
          {SIX_PARALLELISMS.map((p) => (
            <button key={p.id} type="button" className={`seg-btn ${parId === p.id ? 'active' : ''}`} onClick={() => setParId(p.id)}>
              {`${p.id}`}
            </button>
          ))}
        </div>

        <div className="three-pass-strip">
          <div className="pass-box" style={{ borderColor: par.color }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: par.color }}>策略与切分维度</span>
            <strong>{par.name}</strong>
            <span className="pass-sub">{par.slice}</span>
          </div>
          <div className="pass-box">
            <span className="mono" style={{ fontSize: '0.72rem', color: '#eab354' }}>核心集合通信原语</span>
            <strong style={{ fontSize: '0.84rem' }}>{par.comm}</strong>
            <span className="pass-sub">{par.ring}</span>
          </div>
          <div className="pass-box">
            <span className="mono" style={{ fontSize: '0.72rem', color: '#52d1a0' }}>工程定位</span>
            <span className="pass-sub" style={{ fontSize: '0.8rem', color: 'var(--ink)' }}>{par.note}</span>
          </div>
        </div>
      </div>

      {/* Lab B: Qwen3-235B TP8 & KV Head Replication */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · Qwen3-235B-A22B（470.2 GB）装进 H100 80 GB & 极性反转</div>
        <div className="sub-toolbar">
          {[1, 2, 4, 8].map((v) => (
            <button key={v} type="button" className={`seg-btn ${tp === v ? 'active' : ''}`} onClick={() => setTp(v)}>
              {`TP = ${v} 卡`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${phase === 'decode' ? 'active' : ''}`} onClick={() => setPhase('decode')}>
            Decode (m=1)
          </button>
          <button type="button" className={`seg-btn ${phase === 'prefill' ? 'active' : ''}`} onClick={() => setPhase('prefill')}>
            Prefill (m=8192)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡分摊权重</div>
            <div className="vlm-kpi-val" style={{ color: '#7ab3f8' }}>{`${qwen.weightPerCardGB.toFixed(2)} GB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡 8K KV（{qwen.kvHeadsPerCard} 头）</div>
            <div className="vlm-kpi-val" style={{ color: qwen.kvReplicated ? '#eab354' : '#52d1a0' }}>
              {`${qwen.kvPerCardGB.toFixed(3)} GB${qwen.kvReplicated ? ' (复制!)' : ''}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">单卡总占（上限 80 GB）</div>
            <div className="vlm-kpi-val" style={{ color: qwen.fitsH100 ? '#63d48c' : '#d4735e' }}>
              {`${qwen.singleTotalGB.toFixed(2)} GB ${qwen.fitsH100 ? '✓ 装下' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">最多 8K 并发会话</div>
            <div className="vlm-kpi-val" style={{ color: '#63d48c' }}>{`${qwen.maxSessions8K} 路`}</div>
          </div>
        </div>

        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: phase === 'decode' ? '#d4735e' : '#52d1a0' }}>
            {phase === 'decode' ? '单步 Decode (m=1)：' : '8K 序列 Prefill (m=8192)：'}
          </strong>
          <span>
            {phase === 'decode'
              ? '只激活 8 个专家（288 MiB），8 卡分摊 HBM 读取约 90.1 μs vs 算力 0.31 μs → MFU 仅 0.34%（99.6% 时间干等读权重）！'
              : '8192 个 Token 几乎激活全部 128 个专家（4.5 GiB，读 1.44 ms），计算暴涨到 2.47 TFLOPs（算 2.50 ms > 1.44 ms），瞬间翻转为算力受限！'}
          </span>
        </div>
      </div>

      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 1 步核心恒等式"
        title="展开逐步数学式解析：AllReduce ≡ ReduceScatter + AllGather"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="SP 序列并行不增流量的黄金恒等式"
            tone="#7ab3f8"
            shapeTex={String.raw`\text{通信量完全相等}`}
            tex={String.raw`\mathrm{AllReduce}(M) \equiv \mathrm{ReduceScatter}(M) + \mathrm{AllGather}(M)`}
            summary="AllReduce 本来就是先 ReduceScatter（求和后各拿 1/n 分片）再 AllGather（拼成完整 M）。SP 顺手在中间 1/n 分片状态把 LayerNorm 和残差做完，通信字节一分不多花，却把非矩阵激活显存砍到 1/n！"
          />
          <FormulaBridge
            fromLabel="看清怎么把模型拆上 8 张卡"
            toLabel="下一步算清跨卡通信的真实代价"
            reason="为什么加到 16 张卡跨机跑，延迟反而会恶化？"
            tone="#d4735e"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
