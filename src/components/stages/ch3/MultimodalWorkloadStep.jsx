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

  return (
    <div className="stage-stack">
      <Ch3FormulaLadder activeStage={3} />

      {/* Beginner 3-card intro */}
      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#b497f8' }}>① 看图问答走三段流水</strong>
          图片不是直接塞给 LLM 的：先过<strong>视觉编码器（E）</strong>切成特征块，再进语言模型做<strong>预填充（P）</strong>，最后才逐字<strong>解码（D）</strong>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>② 同一张图会膨胀 70 倍！</strong>
          硬盘上压缩图只有 <strong>0.8 MB</strong>，编成特征缓存（EC）变 <strong>7.81 MiB</strong>，进 36 层语言模型变成 KV 后暴涨到 <strong>56.25 MiB</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 排布顺序决定能不能复用</strong>
          EC 只要图片不变就能复用；语言 KV 娇贵得多，必须<strong>把图片放最前面、问题放后面</strong>，连问 5 个问题才能省掉 5 次 E+P！
        </div>
      </div>

      {/* Main Interactive VLM 3-State Lab */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 · Qwen3-VL-4B 三种图片形态体积对比（patch=16, 2×2 合并, 4 层 DeepStack, c_KV=144 KiB）</div>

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
          <div className="vlm-slider-row">
            <span className="mono">{`配套文本：${textToks} tok`}</span>
            <input type="range" min="0" max="1600" step="200" value={textToks} onChange={(e) => setTextToks(Number(e.target.value))} />
          </div>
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
            tex={String.raw`n_v = \frac{H_{\mathrm{img}} \times W_{\mathrm{img}}}{p_{\mathrm{patch}}^2 \times r^2}`}
            summary="先按 p×p 像素切成基础方块（Patch），再把相邻 r×r 个小块合并成 1 个视觉 Token 送进语言模型。"
            liveStrip={<span className="mono">{`640×640, p=16, r=2 → (40×40) ÷ 4 = 400 个视觉 Token`}</span>}
          />
          <FormulaBridge from="得到 n_v 个视觉 Token" to="算编码缓存 EC 有多大">
            DeepStack 把 3 个中间层和最终层（共 4 组特征）全拼起来，所以总宽度是 4 × d_v。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={3}
            title="编码器缓存（EC）字节数"
            tone="#eab354"
            shapeTex={String.raw`\text{BF16} = 2\text{ B}`}
            tex={String.raw`M_{\mathrm{EC}} = n_v \times (4 \times d_v) \times 2\text{ B}`}
            summary="4 个数用乘法串起来再除以 1024² 换成 MiB。"
            liveStrip={<span className="mono">{`单图 640×640：400 × 10,240 × 2 B = 8,192,000 B = 7.8125 MiB`}</span>}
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
            tex={String.raw`F_{\mathrm{total}} = n_s \times n_b \times F_{\mathrm{step}}(n_v)`}
            summary="去噪步数 n_s × CFG 分支数 n_b（开引导时为 2）× 每步全图前向计算量。"
            liveStrip={<span className="mono">{`Qwen-Image-2512: 50 × 2 × 78.30 T = 7,830 TFLOPs`}</span>}
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
