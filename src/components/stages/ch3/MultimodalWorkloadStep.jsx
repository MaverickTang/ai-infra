import { useState } from 'react';
import { DIT_BENCHMARK, calcVlmStates } from '../../../data/ch3Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch3FormulaLadder from './Ch3FormulaLadder.jsx';

export default function MultimodalWorkloadStep() {
  const [imgCount, setImgCount] = useState(1);
  const [res, setRes] = useState(640);
  const [textToks, setTextToks] = useState(0);
  const [mediaTab, setMediaTab] = useState('vlm'); // 'vlm' | 'dit' | 'codec'

  const st = calcVlmStates({ imgCount, res, textToks });
  const maxMiB = Math.max(st.kvTotalMiB, st.ecMiB, st.rawImgMB, 1);
  const gridSide = res / 16;
  const patchVisualN = res === 320 ? 4 : res === 640 ? 6 : 8;
  const mergeVisualN = patchVisualN / 2;
  const stackCopies = Math.min(imgCount, 4);
  const kvTotalSafe = Math.max(st.kvTotalMiB, 0.001);
  const kvVisPct = (st.kvVisMiB / kvTotalSafe) * 100;
  const kvTxtPct = (st.kvTxtMiB / kvTotalSafe) * 100;

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={3} />

      <div className="step-lead" style={{ '--lead-tone': '#b497f8' }}>
        <p>
          一张硬盘上只有 <strong>0.8 MB</strong> 的压缩图，经视觉编码器切成 Token 缓存（EC）后变成 <strong>7.81 MiB</strong>，再进 36 层语言模型变成 KV Cache 直接暴涨 <strong>70 倍到 56.25 MiB</strong>。想复用这份昂贵的语言 KV，必须把图片排在提问最前面。
        </p>
        <div className="step-lead-meta">
          <span><code>DeepStack</code>= 把视觉编码器多层特征（3 中间 + 1 最终）拼起来传给 LLM</span>
          <span><code>CFG（无分类器引导）</code>= 生图时每步同时跑“有提示”和“无提示”两条分支（2× 算力）</span>
          <span><code>为何也是 144 KiB？</code>= Qwen3-VL-4B 语言主干同样是 36 层 × 8 KV 头 × 128 维 BF16</span>
        </div>
      </div>

      {/* Main Interactive VLM 3-State Lab */}
      <div className="panel-box">
        <div className="mono panel-kicker">形态对照 · Qwen3-VL-4B 三种图片形态体积对比（patch=16, 2×2 合并, 4 层 DeepStack, c_KV=144 KiB）</div>

        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${imgCount === 1 && res === 640 && textToks === 0 ? 'active' : ''}`} onClick={() => { setImgCount(1); setRes(640); setTextToks(0); }}>
            原书单图（640×640）
          </button>
          <button type="button" className={`seg-btn ${imgCount === 4 && res === 640 && textToks === 400 ? 'active' : ''}`} onClick={() => { setImgCount(4); setRes(640); setTextToks(400); }}>
            原书练习：4 图 + 400 字
          </button>
          {[320, 640, 1280].map((r) => (
            <button key={r} type="button" className={`seg-btn ${res === r ? 'active' : ''}`} onClick={() => setRes(r)}>
              {`${r}×${r}`}
            </button>
          ))}
        </div>

        <div className="stage-grid-2">
          <div className="vlm-slider-row">
            <span className="mono">{`图片张数：${imgCount} 张`}</span>
            <input type="range" min="1" max="8" step="1" value={imgCount} onChange={(e) => setImgCount(Number(e.target.value))} />
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`配套文本：${textToks} tok`}</span>
            <div className="ctrl-pills">
              {[0, 400, 800, 1600].map((v) => (
                <button key={v} type="button" className={`seg-btn ${textToks === v ? 'active' : ''}`} onClick={() => setTextToks(v)}>
                  {`${v}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <svg viewBox="0 0 740 144" width="100%" role="img" aria-label="视觉 Patch 网格切块、2×2 合并与缓存体积缩放示意图">
            <defs>
              <marker id="ch3-vlm-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#8c8a85" />
              </marker>
            </defs>

            {/* Stage 1: Raw Pixels */}
            <rect x="8" y="10" width="112" height="124" fill="#0c0c0f" stroke="rgba(122,179,248,0.45)" strokeWidth="1" />
            <text x="64" y="25" textAnchor="middle" fill="#7ab3f8" fontSize="9.6" fontWeight="600">① 原始像素</text>
            <rect x="38" y="34" width="52" height="52" fill="rgba(122,179,248,0.14)" stroke="#7ab3f8" strokeWidth="1" />
            <path d="M38,74 L55,54 L67,67 L77,58 L90,74 L90,86 L38,86 Z" fill="rgba(122,179,248,0.34)" />
            <circle cx="77" cy="45" r="4.5" fill="rgba(234,179,84,0.75)" />
            <text x="64" y="104" textAnchor="middle" fill="#f2efe9" fontSize="9.6" fontFamily="var(--mono)">{`${res}×${res}`}</text>
            <text x="64" y="120" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">{`~${st.rawImgMB.toFixed(1)} MB`}</text>

            {/* Arrow 1 */}
            <line x1="122" y1="62" x2="143" y2="62" stroke="#8c8a85" strokeWidth="1.3" markerEnd="url(#ch3-vlm-arrow)" />
            <text x="133" y="54" textAnchor="middle" fill="#a19f9a" fontSize="8.4" fontFamily="var(--mono)">÷16</text>

            {/* Stage 2: Patch 16x16 */}
            <rect x="146" y="10" width="120" height="124" fill="#0c0c0f" stroke="rgba(122,179,248,0.38)" strokeWidth="1" />
            <text x="206" y="25" textAnchor="middle" fill="#7ab3f8" fontSize="9.6" fontWeight="600">② Patch (16×16)</text>
            <rect x="180" y="34" width="52" height="52" fill="rgba(122,179,248,0.10)" stroke="#7ab3f8" strokeWidth="1" />
            {Array.from({ length: patchVisualN - 1 }).map((_, idx) => {
              const step = 52 / patchVisualN;
              const offset = (idx + 1) * step;
              return (
                <g key={`p-${res}-${idx}`}>
                  <line x1={180 + offset} y1={34} x2={180 + offset} y2={86} stroke="rgba(122,179,248,0.45)" strokeWidth="0.7" />
                  <line x1={180} y1={34 + offset} x2={232} y2={34 + offset} stroke="rgba(122,179,248,0.45)" strokeWidth="0.7" />
                </g>
              );
            })}
            <text x="206" y="104" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">{`${gridSide}×${gridSide} 格`}</text>
            <text x="206" y="120" textAnchor="middle" fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">{`${st.basePatches.toLocaleString()} 块/图`}</text>

            {/* Arrow 2 */}
            <line x1="268" y1="62" x2="291" y2="62" stroke="#8c8a85" strokeWidth="1.3" markerEnd="url(#ch3-vlm-arrow)" />
            <text x="280" y="54" textAnchor="middle" fill="#b497f8" fontSize="8.2" fontFamily="var(--mono)">2×2合</text>

            {/* Stage 3: 2x2 Merged Tokens */}
            <rect x="294" y="10" width="122" height="124" fill="#0c0c0f" stroke="rgba(180,151,248,0.48)" strokeWidth="1" />
            <text x="355" y="25" textAnchor="middle" fill="#b497f8" fontSize="9.6" fontWeight="600">③ 2×2 合并 Token</text>
            <rect x="329" y="34" width="52" height="52" fill="rgba(180,151,248,0.12)" stroke="#b497f8" strokeWidth="1" />
            <rect x="329" y="34" width={52 / mergeVisualN} height={52 / mergeVisualN} fill="rgba(180,151,248,0.42)" stroke="#b497f8" strokeWidth="1" />
            {Array.from({ length: mergeVisualN - 1 }).map((_, idx) => {
              const step = 52 / mergeVisualN;
              const offset = (idx + 1) * step;
              return (
                <g key={`m-${res}-${idx}`}>
                  <line x1={329 + offset} y1={34} x2={329 + offset} y2={86} stroke="rgba(180,151,248,0.65)" strokeWidth="0.9" />
                  <line x1={329} y1={34 + offset} x2={381} y2={34 + offset} stroke="rgba(180,151,248,0.65)" strokeWidth="0.9" />
                </g>
              );
            })}
            <text x="355" y="104" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">{`${st.nvPerImg.toLocaleString()} Tok/图`}</text>
            <text x="355" y="120" textAnchor="middle" fill="#b497f8" fontSize="8.8" fontFamily="var(--mono)">4 块 → 1 Tok</text>

            {/* Arrow 3 */}
            <line x1="418" y1="62" x2="441" y2="62" stroke="#8c8a85" strokeWidth="1.3" markerEnd="url(#ch3-vlm-arrow)" />
            <text x="430" y="54" textAnchor="middle" fill="#eab354" fontSize="8.4" fontFamily="var(--mono)">{`×${imgCount}`}</text>

            {/* Stage 4: Multi-image Stack -> n_v Total */}
            <rect x="444" y="10" width="120" height="124" fill="#0c0c0f" stroke="rgba(234,179,84,0.45)" strokeWidth="1" />
            <text x="504" y="25" textAnchor="middle" fill="#eab354" fontSize="9.6" fontWeight="600">{`④ ×${imgCount} 图汇聚`}</text>
            {Array.from({ length: stackCopies }).map((_, i) => {
              const rev = stackCopies - 1 - i;
              const off = rev * 5;
              return (
                <rect
                  key={`st-${i}`}
                  x={482 + off - (stackCopies - 1) * 2.5}
                  y={38 + off - (stackCopies - 1) * 1.5}
                  width="44"
                  height="38"
                  fill={i === stackCopies - 1 ? 'rgba(180,151,248,0.28)' : 'rgba(180,151,248,0.12)'}
                  stroke={i === stackCopies - 1 ? '#b497f8' : 'rgba(180,151,248,0.55)'}
                  strokeWidth="1"
                />
              );
            })}
            <text
              x={504 - (stackCopies - 1) * 2.5}
              y={60 - (stackCopies - 1) * 1.5}
              textAnchor="middle"
              fill="#f2efe9"
              fontSize="8.8"
              fontFamily="var(--mono)"
            >
              {`n_v`}
            </text>
            <text x="504" y="104" textAnchor="middle" fill="#f2efe9" fontSize="9.5" fontFamily="var(--mono)">{`${st.nvTotal.toLocaleString()} 视觉`}</text>
            <text x="504" y="120" textAnchor="middle" fill="#7ab3f8" fontSize="8.6" fontFamily="var(--mono)">{`+ ${textToks} 文本`}</text>

            {/* Arrow 4 */}
            <line x1="566" y1="62" x2="589" y2="62" stroke="#8c8a85" strokeWidth="1.3" markerEnd="url(#ch3-vlm-arrow)" />
            <text x="578" y="54" textAnchor="middle" fill="#d4735e" fontSize="8.1" fontFamily="var(--mono)">入LLM</text>

            {/* Stage 5: EC & KV Cache Breakdown */}
            <rect x="592" y="10" width="140" height="124" fill="#0c0c0f" stroke="rgba(212,115,94,0.48)" strokeWidth="1" />
            <text x="662" y="25" textAnchor="middle" fill="#d4735e" fontSize="9.6" fontWeight="600">⑤ 缓存体积账本</text>

            {/* EC bar */}
            <rect x="602" y="36" width="120" height="20" fill="rgba(255,255,255,0.05)" stroke="rgba(234,179,84,0.35)" strokeWidth="0.8" />
            <rect x="602" y="36" width={Math.max(4, Math.min(120, (st.ecMiB / maxMiB) * 120))} height="20" fill="rgba(234,179,84,0.45)" />
            <text x="662" y="49" textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">{`EC ${st.ecMiB.toFixed(2)} MiB`}</text>

            {/* KV stacked bar (visual vs text) */}
            <rect x="602" y="64" width="120" height="20" fill="rgba(255,255,255,0.05)" stroke="rgba(212,115,94,0.42)" strokeWidth="0.8" />
            <rect x="602" y="64" width={(kvVisPct / 100) * 120} height="20" fill="rgba(212,115,94,0.62)" />
            {st.kvTxtMiB > 0 && (
              <rect x={602 + (kvVisPct / 100) * 120} y="64" width={(kvTxtPct / 100) * 120} height="20" fill="rgba(122,179,248,0.62)" />
            )}
            <text x="662" y="77" textAnchor="middle" fill="#f2efe9" fontSize="8.5" fontFamily="var(--mono)">{`KV ${st.kvTotalMiB.toFixed(2)} MiB`}</text>

            <text x="662" y="103" textAnchor="middle" fill="#d4735e" fontSize="8.5" fontFamily="var(--mono)">{`视觉 ${st.kvVisMiB.toFixed(2)} MiB`}</text>
            <text x="662" y="119" textAnchor="middle" fill="#7ab3f8" fontSize="8.5" fontFamily="var(--mono)">{`文本 ${st.kvTxtMiB.toFixed(2)} MiB`}</text>
          </svg>
        </div>

        <div className="race-bars">
          <div className="race-row">
            <span className="mono race-label">① 原始压缩图</span>
            <div className="race-track"><div className="race-fill" style={{ width: `${Math.max((st.rawImgMB / maxMiB) * 100, 1.5)}%`, background: '#7ab3f8' }} /></div>
            <span className="mono race-val" style={{ color: '#7ab3f8' }}>{`~${st.rawImgMB.toFixed(1)} MB`}</span>
          </div>
          <div className="race-row">
            <span className="mono race-label">② 编码缓存 EC</span>
            <div className="race-track"><div className="race-fill" style={{ width: `${Math.max((st.ecMiB / maxMiB) * 100, 2)}%`, background: '#eab354' }} /></div>
            <span className="mono race-val" style={{ color: '#eab354' }}>{`${st.ecMiB.toFixed(2)} MiB`}</span>
          </div>
          <div className="race-row">
            <span className="mono race-label">③ 语言 KV 缓存</span>
            <div className="race-track"><div className="race-fill" style={{ width: `${(st.kvTotalMiB / maxMiB) * 100}%`, background: '#d4735e' }} /></div>
            <span className="mono race-val" style={{ color: '#d4735e' }}>{`${st.kvTotalMiB.toFixed(2)} MiB`}</span>
          </div>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">视觉 Token 总数 n_v</div>
            <div className="vlm-kpi-val" style={{ color: '#b497f8' }}>{`${st.nvTotal} tok (${st.nvPerImg}/图)`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">视觉 KV ÷ EC 膨胀</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`${st.kvVsEc.toFixed(1)}×`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">视觉 KV ÷ 原图膨胀</div>
            <div className="vlm-kpi-val" style={{ color: '#d4735e' }}>{`${Math.round(st.kvVsRaw)}×`}</div>
          </div>
        </div>
      </div>

      {/* Modality Comparison Toggle: VLM vs DiT vs Codec */}
      <div className="panel-box">
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${mediaTab === 'vlm' ? 'active' : ''}`} onClick={() => setMediaTab('vlm')}>
            视觉问答 VLM（E→P→D）
          </button>
          <button type="button" className={`seg-btn ${mediaTab === 'dit' ? 'active' : ''}`} onClick={() => setMediaTab('dit')}>
            生图 DiT（Qwen-Image-2512）
          </button>
          <button type="button" className={`seg-btn ${mediaTab === 'codec' ? 'active' : ''}`} onClick={() => setMediaTab('codec')}>
            语音 Codec（Fish S2 Pro）
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 10 }}>
          <svg viewBox="0 0 740 132" width="100%" role="img" aria-label="VLM、DiT、Codec 三模态计算结构对比示意图">
            {/* Card 1: VLM */}
            <g
              onClick={() => setMediaTab('vlm')}
              style={{ cursor: 'pointer' }}
              opacity={mediaTab === 'vlm' ? 1 : 0.48}
            >
              <rect
                x="8"
                y="8"
                width="234"
                height="116"
                fill={mediaTab === 'vlm' ? 'rgba(180,151,248,0.08)' : '#0c0c0f'}
                stroke={mediaTab === 'vlm' ? '#b497f8' : 'rgba(255,255,255,0.14)'}
                strokeWidth={mediaTab === 'vlm' ? 1.5 : 1}
              />
              <text x="20" y="25" fill="#b497f8" fontSize="9.8" fontWeight="700">VLM · 视觉问答（E→P→D）</text>
              {/* [Img|Text] variable prefix */}
              <rect x="20" y="38" width="52" height="18" fill="rgba(180,151,248,0.34)" stroke="#b497f8" strokeWidth="1" />
              <text x="46" y="50" textAnchor="middle" fill="#f2efe9" fontSize="8.3" fontFamily="var(--mono)">Img</text>
              <rect x="72" y="38" width="38" height="18" fill="rgba(122,179,248,0.34)" stroke="#7ab3f8" strokeWidth="1" />
              <text x="91" y="50" textAnchor="middle" fill="#f2efe9" fontSize="8.3" fontFamily="var(--mono)">Text</text>
              <line x1="114" y1="47" x2="128" y2="47" stroke="#8c8a85" strokeWidth="1.2" />
              <polygon points="128,44 134,47 128,50" fill="#8c8a85" />
              {/* Growing KV trapezoid */}
              <polygon points="138,76 226,76 226,34 138,60" fill="rgba(212,115,94,0.36)" stroke="#d4735e" strokeWidth="1.1" />
              <text x="186" y="69" textAnchor="middle" fill="#f2efe9" fontSize="8.4" fontFamily="var(--mono)">KV 越滚越长</text>
              {/* Decode ticks */}
              {[0, 1, 2, 3, 4].map((d) => (
                <rect key={`vk-${d}`} x={144 + d * 16} y="82" width="12" height="6" fill="rgba(212,115,94,0.45)" />
              ))}
              <text x="125" y="108" textAnchor="middle" fill="#a19f9a" fontSize="8.9" fontFamily="var(--mono)">变长 [Img|Text] 前缀 + 自回归 KV</text>
            </g>

            {/* Card 2: DiT */}
            <g
              onClick={() => setMediaTab('dit')}
              style={{ cursor: 'pointer' }}
              opacity={mediaTab === 'dit' ? 1 : 0.48}
            >
              <rect
                x="253"
                y="8"
                width="234"
                height="116"
                fill={mediaTab === 'dit' ? 'rgba(82,209,160,0.08)' : '#0c0c0f'}
                stroke={mediaTab === 'dit' ? '#52d1a0' : 'rgba(255,255,255,0.14)'}
                strokeWidth={mediaTab === 'dit' ? 1.5 : 1}
              />
              <text x="265" y="25" fill="#52d1a0" fontSize="9.8" fontWeight="700">DiT · 生图去噪（原地迭代）</text>
              {/* Two CFG parallel grids */}
              <rect x="268" y="36" width="44" height="24" fill="rgba(82,209,160,0.22)" stroke="#52d1a0" strokeWidth="1" />
              <text x="290" y="51" textAnchor="middle" fill="#f2efe9" fontSize="8.0" fontFamily="var(--mono)">正提示</text>
              <rect x="268" y="66" width="44" height="24" fill="rgba(82,209,160,0.12)" stroke="rgba(82,209,160,0.6)" strokeWidth="1" strokeDasharray="3 2" />
              <text x="290" y="81" textAnchor="middle" fill="#a19f9a" fontSize="8.0" fontFamily="var(--mono)">空提示</text>
              {/* Constant-size iterative step frames */}
              {[0, 1, 2, 3, 4].map((s) => (
                <rect
                  key={`dt-${s}`}
                  x={328 + s * 27}
                  y="40"
                  width="20"
                  height="46"
                  fill={`rgba(82,209,160,${0.12 + s * 0.1})`}
                  stroke="#52d1a0"
                  strokeWidth="0.9"
                />
              ))}
              <text x="392" y="66" textAnchor="middle" fill="#f2efe9" fontSize="8.4" fontFamily="var(--mono)">×50 步原地</text>
              <text x="370" y="108" textAnchor="middle" fill="#a19f9a" fontSize="8.9" fontFamily="var(--mono)">恒定 n_v=4096 × 50 步 × CFG 双分支</text>
            </g>

            {/* Card 3: Codec */}
            <g
              onClick={() => setMediaTab('codec')}
              style={{ cursor: 'pointer' }}
              opacity={mediaTab === 'codec' ? 1 : 0.48}
            >
              <rect
                x="498"
                y="8"
                width="234"
                height="116"
                fill={mediaTab === 'codec' ? 'rgba(234,179,84,0.08)' : '#0c0c0f'}
                stroke={mediaTab === 'codec' ? '#eab354' : 'rgba(255,255,255,0.14)'}
                strokeWidth={mediaTab === 'codec' ? 1.5 : 1}
              />
              <text x="510" y="25" fill="#eab354" fontSize="9.8" fontWeight="700">Codec · 语音（双尺度阶梯）</text>
              {/* 1 slow backbone block */}
              <rect x="514" y="38" width="44" height="50" fill="rgba(234,179,84,0.36)" stroke="#eab354" strokeWidth="1.2" />
              <text x="536" y="60" textAnchor="middle" fill="#f2efe9" fontSize="8.4" fontFamily="var(--mono)">慢×1</text>
              <text x="536" y="73" textAnchor="middle" fill="#eab354" fontSize="7.6" fontFamily="var(--mono)">主码本</text>
              {/* Arrow */}
              <line x1="561" y1="63" x2="572" y2="63" stroke="#8c8a85" strokeWidth="1.1" />
              {/* 9 fast residual codebook bars forming dual-scale staircase */}
              {Array.from({ length: 9 }).map((_, idx) => {
                const bh = 36 - idx * 2.2;
                return (
                  <rect
                    key={`cd-${idx}`}
                    x={576 + idx * 15}
                    y={88 - bh}
                    width="11"
                    height={bh}
                    fill="rgba(79,209,197,0.38)"
                    stroke="#4fd1c5"
                    strokeWidth="0.9"
                  />
                );
              })}
              <text x="644" y="47" textAnchor="middle" fill="#4fd1c5" fontSize="8.2" fontFamily="var(--mono)">快×9 残差码本</text>
              <text x="615" y="108" textAnchor="middle" fill="#a19f9a" fontSize="8.9" fontFamily="var(--mono)">1 次慢主干 + 9 次快残差 / 帧</text>
            </g>
          </svg>
        </div>

        <div className="lens-explain">
          {mediaTab === 'vlm' && (
            <span><strong>特征：</strong>变长视觉 Token + 文本 Token 拼接进自回归 LLM。想复用 56.25 MiB 的语言 KV，<strong>务必把图片放提示词最前面</strong>；若只换图片顺序，则只能复用 7.81 MiB 的 EC。</span>
          )}
          {mediaTab === 'dit' && (
            <span><strong>特征（与聊天完全相反！）：</strong>1024×1024 图固定成 <strong>{`n_v = ${DIT_BENCHMARK.nv}`} 个潜空间位置</strong>，原地反复去噪 <strong>50 步</strong>（开 CFG 双分支 = 100 次全序列前向）。总算力高达 <strong>{`${DIT_BENCHMARK.totalTflops.toLocaleString()} TFLOPs`}</strong>——全程<strong>高度算力受限</strong>，不长 KV 列表！</span>
          )}
          {mediaTab === 'codec' && (
            <span><strong>特征：</strong>双尺度语音生成。每吐 1 个音频时间帧，先由大模型主干跑 <strong>1 次慢前向</strong>预测主码本，再由轻量解码器连跑 <strong>9 次快前向</strong>补全残差码本（合计每帧 <strong>10 次前向</strong>）。</span>
          )}
        </div>
      </div>

      {/* Collapsible FormulaFlow */}
      <MathDeepDive
        defaultOpen={false}
        badge="可折叠 · 3 步公式链"
        title="展开逐步数学式解析：视觉 Token 数 n_v · EC 大小 · DiT 总算力"
      >
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={3}
            title="一张图片切成多少个视觉 Token？"
            tone="#b497f8"
            shapeTex={String.raw`\text{面积} \div \text{合并面积}`}
            tex={String.raw`\begin{aligned}
n_v &= \frac{H_{\mathrm{img}} \times W_{\mathrm{img}}}{p_{\mathrm{patch}}^2 \times r^2}
\end{aligned}`}
            summary="先按 p×p 像素切成基础方块（Patch），再把相邻 r×r 个小块合并成 1 个视觉 Token 送进语言模型。"
            liveStrip={<span className="mono">{`${res}×${res}, p=16, r=2 → (${res / 16}×${res / 16}) ÷ 4 = ${st.nvPerImg} Token/图 × ${imgCount} 图 = ${st.nvTotal} 个视觉 Token（另加文本 ${textToks}）`}</span>}
          >
            <FormulaDetailFold title="每个符号含义与 640×640 切块手算" tag="符号 + 算例" tone="#b497f8" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#b497f8' }}>p_patch（切片边长）</div><code>640 ÷ 16 = 40</code>，整图先切成 <code>40 × 40 = 1,600</code> 个基础小方块。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>r（合并步长）</div>相邻 <code>2 × 2 = 4</code> 个小块合成 1 个 Token，所以 <code>1,600 ÷ 4 = 400</code> 个视觉 Token/图。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaBridge from="得到 n_v 个视觉 Token" to="算编码缓存 EC 有多大">
            DeepStack 把 3 个中间层和最终层（共 4 组特征）全拼起来，所以总宽度是 4 × d_v。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={3}
            title="编码器缓存（EC）字节数"
            tone="#eab354"
            shapeTex={String.raw`\text{BF16} = 2\text{ B}`}
            tex={String.raw`\begin{aligned}
M_{\mathrm{EC}} &= n_v \times (4 \times d_v) \times 2\text{ B}
\end{aligned}`}
            summary="4 个数用乘法串起来再除以 1024² 换成 MiB。"
            liveStrip={<span className="mono">{`${imgCount} 图 ${res}×${res}：${st.nvTotal} × 10,240 × 2 B = ${(st.nvTotal * 10240 * 2).toLocaleString()} B = ${st.ecMiB.toFixed(4)} MiB`}</span>}
          >
            <FormulaDetailFold title="为什么 EC 能跨顺序复用，语言 KV 却不行？" tag="直觉" tone="#eab354">
              <p>
                EC 只取决于图片本身和视觉编码器，前面加了什么提示词、图片排第几都影响不到它；而语言 KV 经过了因果注意力混合了前面所有字，只要前文改了 1 个字，后面全作废！
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
          <FormulaStepCard
            step={3}
            total={3}
            title="扩散 Transformer（DiT）生图总计算量"
            tone="#52d1a0"
            shapeTex={String.raw`\text{恒定序列长度}`}
            tex={String.raw`\begin{aligned}
F_{\mathrm{total}} &= n_s \times n_b \times F_{\mathrm{step}}(n_v)
\end{aligned}`}
            summary="去噪步数 n_s × CFG 分支数 n_b（开引导时为 2）× 每步全图前向计算量。"
            liveStrip={<span className="mono">{`Qwen-Image-2512: 50 × 2 × 78.30 T = 7,830 TFLOPs`}</span>}
          >
            <FormulaDetailFold title="为什么 DiT 与文本聊天完全相反？" tag="符号含义" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#52d1a0' }}>n_s, n_b（去噪步 × CFG 双分支）</div>50 步迭代 × 无分类器引导 2 条分支（正提示 + 空提示）= <code>100</code> 次完整前向。</div>
                <div className="formula-subcard"><div className="formula-subcard-title" style={{ color: '#eab354' }}>恒定 n_v（无 KV 膨胀）</div>每步都是整张潜空间图原地更新，没有越滚越长的历史 KV，全程高度算力受限。</div>
              </div>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
