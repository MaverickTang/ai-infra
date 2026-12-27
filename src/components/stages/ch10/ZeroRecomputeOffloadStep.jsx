import { useState } from 'react';
import {
  calcOffloadCast,
  calcZeroMemory,
} from '../../../data/ch10Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch10FormulaLadder from './Ch10FormulaLadder.jsx';

const D_CURVE = [4, 8, 12, 16, 24, 32, 48, 64];

export default function ZeroRecomputeOffloadStep() {
  const [stage, setStage] = useState(3);
  const [d, setD] = useState(8);
  const [fp32Grad, setFp32Grad] = useState(false);
  const [linkGBs, setLinkGBs] = useState(32);

  const mem = calcZeroMemory({ stage, d, actBufGiB: 10, fp32Grad, capGiB: 22 });
  const zList = [0, 1, 2, 3].map((s) => calcZeroMemory({ stage: s, d: 8, actBufGiB: 0, fp32Grad }));
  const cast = calcOffloadCast({ linkGBs });

  // SVG 16N/d + 10 GiB vs 22 GiB RTX 4090
  const padL = 54;
  const padR = 24;
  const padT = 30;
  const padB = 34;
  const W = 740 - padL - padR;
  const H = 196 - padT - padB;
  const sx = (dv) => padL + ((dv - 4) / (64 - 4)) * W;
  const sy = (g) => padT + H - (Math.min(44, g) / 44) * H;
  const pts = D_CURVE.map((dv) => ({ dv, g: calcZeroMemory({ stage: 3, d: dv, actBufGiB: 10, fp32Grad }).totalGiB }));
  const pathZ3 = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.dv).toFixed(1)},${sy(p.g).toFixed(1)}`).join(' ');

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={2} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① ZeRO-3 为什么能让常驻缩 8×？</strong>
          普通 DP 每卡都存一份 <strong>122.1 GiB</strong>；<strong>ZeRO-3 / FSDP</strong> 连权重、梯度和优化器全切给 8 卡，常驻暴降到 <strong>15.3 GiB</strong>（32/48 卡仅 <code>3.8 / 2.5 GiB</code>）！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 为什么“分片翻倍峰值不减半”？</strong>
          FSDP2 实测常驻从 <code>18 → 9 MiB</code>，峰值只从 <strong>39 → 30 MiB (-23%)</strong>——因为当前层收集权重和激活那 <code>21 MiB</code> 根本不会随卡数缩小！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#7ab3f8' }}>③ 卸载梯度该在 CPU 还是 GPU 转？</strong>
          FP32 体积翻倍！PCIe（<code>32 GB/s</code>）走 CPU 转只要 <strong>4.13 ms</strong>（赢 GPU 的 6.59 ms）；只有链路超过 <strong>B* = 147.3 GB/s</strong>（如 GH200 C2C 450 GB/s）才该在 GPU 转！
        </div>
      </div>

      {/* Lab A: ZeRO 0/1/2/3 & 22 GiB curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · ZeRO-0/1/2/3 每卡显存分片（含 10 GiB 激活与缓冲区 · RTX 4090 上限 22 GiB）</div>
        <div className="sub-toolbar">
          {[0, 1, 2, 3].map((s) => (
            <button key={s} type="button" className={`seg-btn ${stage === s ? 'active' : ''}`} onClick={() => setStage(s)}>
              {s === 0 ? '普通 DP' : `ZeRO-${s}`}
            </button>
          ))}
          <button type="button" className={`seg-btn ${fp32Grad ? 'active' : ''}`} onClick={() => setFp32Grad((v) => !v)}>
            {fp32Grad ? '梯度 FP32 (18 B/参)' : '梯度 BF16 (16 B/参)'}
          </button>
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`分片卡数 d = ${d} 张 · 常驻 ${mem.persistentGiB.toFixed(1)} GiB + 缓冲 10 GiB = ${mem.totalGiB.toFixed(1)} GiB ${mem.fits ? '✓ 可装下' : '✗ 超 22 GiB'}`}</span>
          <input type="range" min="4" max="64" step="4" value={d} onChange={(e) => setD(Number(e.target.value))} />
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 8 }}>
          {zList.map((z) => (
            <div key={z.stage} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: z.stage === stage ? '#52d1a0' : '#a19f9a' }}>
                  {z.stage === 0 ? '普通 DP (d=8)' : `ZeRO-${z.stage} (d=8)`}
                </strong>
                <span className="mono ch4-bar-sub">{`${z.perParamB.toFixed(2)} B/参数`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${Math.min(100, (z.persistentGiB / 140) * 100)}%`, background: z.stage === 3 ? '#52d1a0' : z.stage === 0 ? '#d4735e' : '#7ab3f8' }} />
              </div>
              <div className="ch4-bar-val mono">
                <span>{`${z.persistentGiB.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>GiB</span>
              </div>
            </div>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 196" width="100%" role="img" aria-label="ZeRO-3加上10 GiB缓冲后每卡显存随分片数下降曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 16} y="12" fill="#52d1a0">ZeRO-3 + 10 GiB 缓冲</text>
              <line x1={padL + 175} y1="9" x2={padL + 190} y2="9" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x={padL + 195} y="12" fill="#d4735e">RTX 4090 可用 22 GiB</text>
            </g>

            {[0, 11, 22, 33, 44].map((g) => (
              <g key={g}>
                <line x1={padL} y1={sy(g)} x2={740 - padR} y2={sy(g)} stroke={g === 22 ? '#d4735e' : 'rgba(255,255,255,0.08)'} strokeDasharray={g === 22 ? '5 4' : undefined} />
                <text x={padL - 8} y={sy(g) + 3} textAnchor="end" fill={g === 22 ? '#d4735e' : '#8c8a85'} fontSize="9.5" fontFamily="var(--mono)">{`${g}G`}</text>
              </g>
            ))}
            {D_CURVE.map((dv) => (
              <text key={dv} x={sx(dv)} y={196 - padB + 14} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{dv}</text>
            ))}

            <path d={pathZ3} fill="none" stroke="#52d1a0" strokeWidth="2.4" />
            <circle cx={sx(Math.min(64, d))} cy={sy(calcZeroMemory({ stage: 3, d, actBufGiB: 10, fp32Grad }).totalGiB)} r="5.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />
            <text x={padL + W / 2} y={190} textAnchor="middle" fill="#a19f9a" fontSize="10">分片参与卡数 d · 选择性重计算可再将 9 层激活从 135 压到 45 MiB/微批</text>
          </svg>
        </div>
      </div>

      {/* Lab B: Gradient Cast Offload Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 卸载梯度格式转换对决（G = 96 MiB BF16 → 192 MiB FP32 · 拐点 B* = 147.3 GB/s）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${linkGBs === 32 ? 'active' : ''}`} onClick={() => setLinkGBs(32)}>
            PCIe 4.0 (32 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 64 ? 'active' : ''}`} onClick={() => setLinkGBs(64)}>
            PCIe 5.0 (64 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 450 ? 'active' : ''}`} onClick={() => setLinkGBs(450)}>
            GH200 NVLink-C2C (450 GB/s)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">先传 BF16 再 CPU 转 T_c</div>
            <div className="vlm-kpi-val" style={{ color: cast.winner === 'cpu' ? '#63d48c' : '#a19f9a' }}>{`${cast.tCpuMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">GPU 转完再传 FP32 T_g</div>
            <div className="vlm-kpi-val" style={{ color: cast.winner === 'gpu' ? '#63d48c' : '#d4735e' }}>{`${cast.tGpuMs.toFixed(2)} ms`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">当前更优位置</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354', fontSize: '0.92rem' }}>
              {cast.winner === 'cpu' ? 'CPU 转换（省一半流量）' : 'GPU 转换（带宽充裕）'}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">GPU 转换额外峰值</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${cast.gpuPeakMiB} vs ${cast.cpuPathGpuMiB}M`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：ZeRO 分片公式与卸载转换拐点 B*">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="ZeRO 三阶段每卡常驻状态"
            tone="#52d1a0"
            shapeTex={String.raw`\text{bytes/param}`}
            tex={String.raw`\begin{aligned}
M_0 &= 16N, & M_1 &= 4N + 12N/d \\
M_2 &= 2N + 14N/d, & M_3 &= 16N/d
\end{aligned}`}
            summary="ZeRO-1 切优化器（12N），ZeRO-2 再切梯度（2N），ZeRO-3 连 BF16 权重（2N）也切掉；HSDP 则是机内分片、跨机复制以避开跨机 AllGather。"
            liveStrip={<span>{`当前 ZeRO-${stage} (d=${d})：${mem.persistentGiB.toFixed(1)} GiB 常驻，+10G 缓冲 = ${mem.totalGiB.toFixed(1)} GiB`}</span>}
          />
          <FormulaBridge>
            如果显存还是不够，就把暂时不用的状态卸载到主机内存——但先算清楚跨链路多传一倍 FP32 值不值得。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="梯度转换位置分界带宽 B*"
            tone="#7ab3f8"
            shapeTex={String.raw`B^* = 147.3\text{ GB/s}`}
            tex={String.raw`T_c = \frac{G}{B} + \frac{3G}{C_c}, \quad T_g = \frac{3G}{C_g} + \frac{2G}{B}, \quad B^* = \frac{1}{3(1/C_c - 1/C_g)}`}
            summary="令 T_c = T_g，约去梯度大小 G，发现只要链路低于 147.3 GB/s（覆盖所有 PCIe 4/5），都应先传 BF16 到 CPU 再转！"
          >
            <FormulaDetailFold label="为什么转换一次要读+写 3G 字节？">
              <p>读取原始 BF16 占 <code>1G</code>，写出 FP32 占 <code>2G</code>，合计访存流量正好 <code>3G</code>，因此 GPU 端转换期间还需要 <code>96 + 192 = 288 MiB</code> 峰值显存共存。</p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
