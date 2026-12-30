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
  const zList = [0, 1, 2, 3].map((s) => calcZeroMemory({ stage: s, d, actBufGiB: 0, fp32Grad }));
  const zMaxBar = Math.max(140, ...zList.map((z) => z.persistentGiB));
  const cast = calcOffloadCast({ linkGBs });

  // SVG per-card memory curve vs d (live stage + 10 GiB buffer vs 22 GiB RTX 4090)
  const padL = 54;
  const padR = 24;
  const padT = 30;
  const padB = 34;
  const W = 740 - padL - padR;
  const H = 196 - padT - padB;
  const pts = D_CURVE.map((dv) => ({ dv, g: calcZeroMemory({ stage, d: dv, actBufGiB: 10, fp32Grad }).totalGiB }));
  const maxG = Math.max(44, ...pts.map((p) => p.g));
  const yMax = stage === 3 ? 44 : Math.ceil((maxG * 1.1) / 20) * 20;
  const yTicks = stage === 3 ? [0, 11, 22, 33, 44] : [0, Math.round(yMax * 0.25), Math.round(yMax * 0.5), Math.round(yMax * 0.75), yMax];
  const sx = (dv) => padL + ((dv - 4) / (64 - 4)) * W;
  const sy = (g) => padT + H - (Math.min(yMax, g) / yMax) * H;
  const pathZ = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.dv).toFixed(1)},${sy(p.g).toFixed(1)}`).join(' ');

  const shardLayers = [
    { id: 'w', label: 'BF16 权重 (2B)', sharded: stage >= 3, color: '#7ab3f8' },
    { id: 'g', label: `梯度 (${fp32Grad ? 4 : 2}B)`, sharded: stage >= 2, color: '#52d1a0' },
    { id: 'o', label: '优化器 (12B)', sharded: stage >= 1, color: '#b497f8' },
  ];

  return (
    <div className="stage-stack">
      <Ch10FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          普通 DP 每卡都背着 <strong>122.1 GiB</strong> 常驻状态，直接撑爆 22 GiB 的 RTX 4090；<code>ZeRO-3 / FSDP</code> 把权重、梯度、优化器全切给多卡（8 卡压到 <strong>15.3 GiB</strong>），但临时收集缓冲区不随卡数缩小，所以分片翻倍峰值并不会减半。实在装不下要卸载到主机内存时，链路低于 <strong>B* = 147.3 GB/s</strong>（含所有 PCIe 4/5）务必先传 BF16 再在 CPU 上转 FP32。
        </p>
        <div className="step-lead-meta">
          <span><code>ZeRO</code>（Zero Redundancy Optimizer，零冗余优化器）</span>
          <span><code>FSDP</code>（Fully Sharded Data Parallel，PyTorch 全分片数据并行）</span>
          <span><code>HSDP</code>（Hybrid Sharded Data Parallel，机内分片 + 跨机复制）</span>
        </div>
      </div>

      <div className="explain-grid">
        <div className="explain-card">
          <strong style={{ color: '#52d1a0' }}>底层原理：为什么要把同一份状态切给 d 张卡？</strong>
          <p>普通数据并行（DP）每张卡都完整复制一份权重、梯度和优化器状态，8 张卡就把同一份 <code>122.1 GiB</code> 存了 8 遍。ZeRO 的思路很直白：平时每张卡只保管自己的 <code>1/d</code> 分片，真正算到某一层前再临时向同伴借回整层 BF16 权重，算完立刻丢掉，用一点通信带宽换回成倍的显存空间。</p>
        </div>
        <div className="explain-card">
          <strong style={{ color: '#7ab3f8' }}>破局机制与工程代价</strong>
          <p><code>ZeRO-3</code> 把常驻显存压到 <code>16N/d</code>，但前向激活和单层临时拼装缓冲不随 <code>d</code> 缩小（所以总峰值不会随卡数无限趋近 0）；实在不够可再叠加选择性重计算（丢掉激活、反向时重算）或卸载到主机内存。卸载时一定要算清带宽：低于 <code>147.3 GB/s</code> 时，传 2 字节 BF16 再在 CPU 转成 4 字节 FP32，能省下一半 PCIe 流量。</p>
        </div>
      </div>

      {/* Lab A: ZeRO 0/1/2/3 & 22 GiB curve */}
      <div className="panel-box">
        <div className="mono panel-kicker">结构对照 · ZeRO-0/1/2/3 每卡显存分片（含 10 GiB 激活与缓冲区 · RTX 4090 上限 22 GiB）</div>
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
        <div className="sub-toolbar" style={{ marginTop: 4, marginBottom: 4 }}>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>{`分片卡数 d = ${d} 张：`}</span>
          {[4, 8, 16, 32, 64].map((v) => (
            <button key={v} type="button" className={`seg-btn ${d === v ? 'active' : ''}`} onClick={() => setD(v)}>
              {`${v} 卡`}
            </button>
          ))}
        </div>
        <div className="mono" style={{ fontSize: '0.74rem', color: mem.fits ? '#63d48c' : '#d4735e', marginBottom: 6 }}>
          {`常驻 ${mem.persistentGiB.toFixed(1)} GiB + 缓冲 10 GiB = ${mem.totalGiB.toFixed(1)} GiB ${mem.fits ? '✓ 可装下 22 GiB' : '✗ 超 22 GiB'}`}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 148" width="100%" role="img" aria-label="ZeRO-0到3四卡状态分片积木示意图">
            <g fontSize="9.8" fontFamily="var(--mono)">
              <text x="14" y="16" fill={stage === 3 ? '#52d1a0' : stage === 0 ? '#d4735e' : '#7ab3f8'} fontWeight="700">
                {`四卡示意 · 当前 ${stage === 0 ? '普通 DP' : `ZeRO-${stage}`}`}
              </text>
              <text x="726" y="16" textAnchor="end" fill="#a19f9a">
                {`每卡 ${mem.perParamB.toFixed(2)} B/参 · ${stage === 0 ? '3 层全复制' : `已切分 ${stage}/3 层 (按 1/d 保管)`}`}
              </text>
            </g>

            {shardLayers.map((layer, li) => (
              <text
                key={layer.id}
                x="14"
                y={66 + li * 25}
                fill={layer.sharded ? layer.color : '#d2d0cb'}
                fontSize="9.5"
                fontFamily="var(--mono)"
                fontWeight={layer.sharded ? '700' : '500'}
              >
                {layer.label}
              </text>
            ))}

            {[0, 1, 2, 3].map((gpuIdx) => {
              const cardX = 118 + gpuIdx * 156;
              const innerX = cardX + 9;
              return (
                <g key={gpuIdx}>
                  <rect
                    x={cardX}
                    y="26"
                    width="140"
                    height="102"
                    rx="7"
                    fill="rgba(255,255,255,0.03)"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="1"
                  />
                  <text
                    x={cardX + 70}
                    y="41"
                    textAnchor="middle"
                    fill="#e8e6e1"
                    fontSize="10"
                    fontFamily="var(--mono)"
                    fontWeight="700"
                  >
                    {`GPU ${gpuIdx}`}
                  </text>
                  <line x1={innerX} y1="47" x2={innerX + 122} y2="47" stroke="rgba(255,255,255,0.09)" />

                  {shardLayers.map((layer, li) => {
                    const ly = 53 + li * 25;
                    if (!layer.sharded) {
                      return (
                        <g key={layer.id}>
                          <rect
                            x={innerX}
                            y={ly}
                            width="122"
                            height="20"
                            rx="3"
                            fill={layer.color}
                            fillOpacity="0.22"
                            stroke={layer.color}
                            strokeWidth="1"
                          />
                          <text
                            x={innerX + 61}
                            y={ly + 13}
                            textAnchor="middle"
                            fill="#eceae5"
                            fontSize="8.8"
                            fontFamily="var(--mono)"
                          >
                            完整复制
                          </text>
                        </g>
                      );
                    }
                    return (
                      <g key={layer.id}>
                        {[0, 1, 2, 3].map((slot) => {
                          const sxSlot = innerX + slot * 31;
                          const owned = slot === gpuIdx;
                          return (
                            <g key={slot}>
                              <rect
                                x={sxSlot}
                                y={ly}
                                width="29"
                                height="20"
                                rx="3"
                                fill={owned ? layer.color : 'rgba(255,255,255,0.02)'}
                                fillOpacity={owned ? 0.92 : 1}
                                stroke={owned ? layer.color : 'rgba(255,255,255,0.22)'}
                                strokeWidth="1"
                                strokeDasharray={owned ? undefined : '3 2'}
                              />
                              {owned && (
                                <text
                                  x={sxSlot + 14.5}
                                  y={ly + 13}
                                  textAnchor="middle"
                                  fill="#0b0b0c"
                                  fontSize="8.5"
                                  fontFamily="var(--mono)"
                                  fontWeight="700"
                                >
                                  1/d
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            <text x="370" y="142" textAnchor="middle" fill="#8c8a85" fontSize="9.3" fontFamily="var(--mono)">
              实色块 = 本卡独享 1/4（真实按 1/d 切分） · 虚线空心 = 切给其他卡保管
            </text>
          </svg>
        </div>

        <div className="ch4-bar-list" style={{ marginTop: 10 }}>
          {zList.map((z) => (
            <div key={z.stage} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: z.stage === stage ? '#52d1a0' : '#a19f9a' }}>
                  {z.stage === 0 ? `普通 DP (d=${d})` : `ZeRO-${z.stage} (d=${d})`}
                </strong>
                <span className="mono ch4-bar-sub">{`${z.perParamB.toFixed(2)} B/参数`}</span>
              </div>
              <div className="ch4-bar-track">
                <div className="ch4-bar-fill" style={{ width: `${Math.min(100, (z.persistentGiB / zMaxBar) * 100)}%`, background: z.stage === 3 ? '#52d1a0' : z.stage === 0 ? '#d4735e' : '#7ab3f8' }} />
              </div>
              <div className="ch4-bar-val mono">
                <span>{`${z.persistentGiB.toFixed(1)}`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>GiB</span>
              </div>
            </div>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 196" width="100%" role="img" aria-label="ZeRO分片加上10 GiB缓冲后每卡显存随分片数下降曲线">
            <g fontSize="9.5" fontFamily="var(--mono)">
              <rect x={padL} y="8" width="12" height="3" fill="#52d1a0" />
              <text x={padL + 16} y="12" fill="#52d1a0">{`${stage === 0 ? '普通 DP' : `ZeRO-${stage}`} + 10 GiB 缓冲`}</text>
              <line x1={padL + 175} y1="9" x2={padL + 190} y2="9" stroke="#d4735e" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x={padL + 195} y="12" fill="#d4735e">RTX 4090 可用 22 GiB</text>
            </g>

            {yTicks.map((g) => (
              <g key={g}>
                <line x1={padL} y1={sy(g)} x2={740 - padR} y2={sy(g)} stroke={g === 22 ? '#d4735e' : 'rgba(255,255,255,0.08)'} strokeDasharray={g === 22 ? '5 4' : undefined} />
                <text x={padL - 8} y={sy(g) + 3} textAnchor="end" fill={g === 22 ? '#d4735e' : '#8c8a85'} fontSize="9.5" fontFamily="var(--mono)">{`${g}G`}</text>
              </g>
            ))}
            {stage !== 3 && (
              <g>
                <line x1={padL} y1={sy(22)} x2={740 - padR} y2={sy(22)} stroke="#d4735e" strokeDasharray="5 4" strokeWidth="1.2" />
                <text x={padL + 6} y={sy(22) - 4} fill="#d4735e" fontSize="8.5" fontFamily="var(--mono)">22G</text>
              </g>
            )}
            {D_CURVE.map((dv) => (
              <text key={dv} x={sx(dv)} y={196 - padB + 14} textAnchor="middle" fill="#8c8a85" fontSize="9.5" fontFamily="var(--mono)">{dv}</text>
            ))}

            <path d={pathZ} fill="none" stroke="#52d1a0" strokeWidth="2.4" />
            <circle cx={sx(Math.min(64, d))} cy={sy(mem.totalGiB)} r="5.5" fill="#eab354" stroke="#0b0b0c" strokeWidth="1.5" />
            <text x={padL + W / 2} y={190} textAnchor="middle" fill="#a19f9a" fontSize="10">分片参与卡数 d · 选择性重计算可再将 9 层激活从 135 压到 45 MiB/微批</text>
          </svg>
        </div>
      </div>

      {/* Lab B: Gradient Cast Offload Crossover */}
      <div className="panel-box">
        <div className="mono panel-kicker">物理权衡 · 卸载梯度格式转换对决（G = 96 MiB BF16 → 192 MiB FP32 · 拐点 B* = 147.3 GB/s）</div>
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
          >
            <FormulaDetailFold title="为什么常驻能除 d，但总峰值却不会等比例减半？" tag="分片边界" tone="#52d1a0" defaultOpen={false}>
              <ul>
                <li><strong>ZeRO 全称</strong>：Zero Redundancy Optimizer（零冗余优化器）——核心就是把 DP 里每张卡重复存的那份状态按 <code>1/d</code> 拆开保管。</li>
                <li><strong>12N / 14N / 16N 逐级拆账</strong>：BF16 权重 <code>2 B</code> + BF16 梯度 <code>2 B</code> + 优化器状态（FP32 主权重 <code>4</code> + 动量 <code>m: 4</code> + 方差 <code>v: 4</code> = <code>12 B</code>）。ZeRO-1 切优化器（<code>12N/d</code>），ZeRO-2 再切梯度（<code>14N/d</code>），ZeRO-3 连权重也切（<code>16N/d</code>）。</li>
                <li>计算当前层时，GPU 仍需临时拉回这一层的完整权重与前向激活（例如实验里固定的 <code>10 GiB</code> 缓冲），这部分不随分片数 <code>d</code> 变小。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge>
            如果显存还是不够，就把暂时不用的状态卸载到主机内存——但先算清楚跨链路多传一倍 FP32 值不值得。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="梯度转换位置分界带宽 B*"
            tone="#7ab3f8"
            shapeTex={String.raw`B^* = 147.3\text{ GB/s}`}
            tex={String.raw`\begin{aligned}
T_c &= \frac{G}{B} + \frac{3G}{C_c}, \quad T_g = \frac{3G}{C_g} + \frac{2G}{B} \\
B^* &= \frac{1}{3(1/C_c - 1/C_g)}
\end{aligned}`}
            summary="令 T_c = T_g，约去梯度大小 G，发现只要链路低于 147.3 GB/s（覆盖所有 PCIe 4/5），都应先传 BF16 到 CPU 再转！"
          >
            <FormulaDetailFold title="为什么转换一次要读+写 3G 字节？B* 怎么约掉 G？" tag="访存拆解" tone="#7ab3f8" defaultOpen={false}>
              <ul className="formula-sym-list">
                <li><strong><code>G</code> 与 <code>2G</code></strong>：原始 BF16 梯度每元素 2 B，记作 <code>G</code>；转成 FP32 后每元素 4 B，体积翻倍成 <code>2G</code>。</li>
                <li><strong><code>3G / C</code>（转换访存耗时）</strong>：无论是 CPU 还是 GPU，做精度转换都要读入 <code>1G</code> 再写出 <code>2G</code>，总访存 <code>3G</code>，除以本地内存带宽 <code>C_c</code> 或显存带宽 <code>C_g</code>。</li>
                <li><strong>令 <code>T_c = T_g</code></strong>：两边同时约去梯度大小 <code>G</code>，得到与模型大小无关的物理分界带宽 <code>B* = 147.3 GB/s</code>。此外 GPU 转换期间新旧格式共存，还会多占 <code>96 + 192 = 288 MiB</code> 峰值显存。</li>
              </ul>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
