import { useState } from 'react';
import {
  KV_QUANT_FORMATS,
  calcKvQuantNetSave,
  calcOffloadCost,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function KvQuantOffloadStep() {
  const [dequantMs, setDequantMs] = useState(0.2);
  const [linkGBs, setLinkGBs] = useState(64);
  const [doubleBuf, setDoubleBuf] = useState(true);

  const kvNet = calcKvQuantNetSave({ dequantMs, bwTBps: 1.16, savedMiB: 540 });
  const off = calcOffloadCost({ linkGBs, doubleBuf });

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={3} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>① q8_0 为什么平均占 8.5 bit 而不是 8 bit？</strong>
          每 32 个数值必须额外配 <strong>2 字节 scale 缩放因子</strong>！所以每组占 <code>32 + 2 = 34 B</code>（<code>8.5 bit/值</code>），16 条独立长请求从 <code>18.56 → 9.86 GiB</code>。
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 少读 540 MiB 一定更快吗？</strong>
          不一定！按 1.16 TB/s 有效带宽省 <strong>0.488 ms</strong>；如果反量化花了 <code>0.8 ms</code>，<strong>反而慢了 0.312 ms</strong>！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>③ 卸载 9 份 FFN 走 PCIe 会怎样？</strong>
          每步要搬 <code>2.72 GB</code>：PCIe Gen5 (<code>64 GB/s</code>) 光搬运就 <strong>42.5 ms</strong>（255 步 <code>10.8 s > 7s</code> 违约！）；GH200 <code>NVLink-C2C</code> (<code>450 GB/s</code>) 只需 <strong>6.0 ms</strong>！
        </div>
      </div>

      {/* Lab A: KV Quant byte layout & Net save */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 32 个数值的字节布局 & q8_0 净省时 ΔT = ΔD/β − T_c</div>
        <div className="ch4-bar-list">
          {KV_QUANT_FORMATS.map((f) => (
            <div key={f.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: f.color }}>{f.name}</strong>
                <span className="mono ch4-bar-sub">{`${f.dataBytes} B 数据 + ${f.scaleBytes} B scale = ${f.bytesPer32} B (${f.bitsAvg} bit)`}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(f.bytesPer32 / 64) * 100}%`, background: f.color }} /></div>
              <div className="ch4-bar-val mono">
                <span style={{ color: f.color }}>{`${f.kv8kMiB} MiB`}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 14 }}>
          <span className="mono">{`q8_0 反量化额外开销 T_c：${dequantMs.toFixed(2)} ms（少读 540 MiB 省 ${kvNet.readSaveMs.toFixed(3)} ms）`}</span>
          <input type="range" min="0" max="1.0" step="0.05" value={dequantMs} onChange={(e) => setDequantMs(Number(e.target.value))} />
        </div>
        <div className="lens-explain" style={{ marginTop: 8 }}>
          <strong style={{ color: kvNet.faster ? '#63d48c' : '#d4735e' }}>
            {`净省时 ΔT = ${kvNet.netSaveMs >= 0 ? '+' : ''}${kvNet.netSaveMs.toFixed(3)} ms`}
          </strong>
          <span>
            {kvNet.faster ? '（确实变快了！）' : '（转换开销吃光带宽红利，反而变慢！）'}
            {' · 质量实测（32 次生成）：BF16 KV 28/32 → 原 FP8 26/32 → 只把 Q 恢复 BF16 又回到 28/32！'}
          </span>
        </div>
      </div>

      {/* Lab B: Weight Offload & Decompression Threshold */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 卸载 9 份 FFN（2,592 MiB = 2.72 GB）的链路与缓冲账本</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${linkGBs === 64 ? 'active' : ''}`} onClick={() => setLinkGBs(64)}>
            PCIe Gen5 x16 (64 GB/s)
          </button>
          <button type="button" className={`seg-btn ${linkGBs === 450 ? 'active' : ''}`} onClick={() => setLinkGBs(450)}>
            GH200 NVLink-C2C (450 GB/s)
          </button>
          <button type="button" className={`seg-btn ${!doubleBuf ? 'active' : ''}`} onClick={() => setDoubleBuf(false)}>
            单缓冲 (扣 288 MiB)
          </button>
          <button type="button" className={`seg-btn ${doubleBuf ? 'active' : ''}`} onClick={() => setDoubleBuf(true)}>
            双缓冲 (扣 576 MiB)
          </button>
        </div>

        <div className="vlm-kpi-grid">
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">净释放显存</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${off.netFreedMiB.toLocaleString()} MiB`}</div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">每步搬运下界 T_copy</div>
            <div className="vlm-kpi-val" style={{ color: off.stepMs > 26.26 ? '#d4735e' : '#63d48c' }}>
              {`${off.stepMs.toFixed(1)} ms`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">255 步累计搬运</div>
            <div className="vlm-kpi-val" style={{ color: off.total255S > 7 ? '#d4735e' : '#63d48c' }}>
              {`${off.total255S.toFixed(2)} s`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">1/4 压缩传输解压门槛</div>
            <div className="vlm-kpi-val" style={{ color: '#eab354' }}>{`> ${off.minDecompGBs.toFixed(1)} GB/s`}</div>
          </div>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式" title="展开逐步数学式解析：压缩净省时与解压吞吐门槛">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="KV 压缩端到端净节省时间"
            tone="#eab354"
            shapeTex={String.raw`\Delta T > 0 \text{ 才划算}`}
            tex={String.raw`\Delta T = \frac{\Delta D}{\beta} - T_c`}
            summary="只有少读字节省下来的传输时间 ΔD/β，大于反量化/转换额外花掉的时间 T_c，KV 压缩才真的能提速。"
          />
          <FormulaBridge fromLabel="压缩后搬运更快" toLabel="但接收端解压跟不上照样白搭" reason="链路越快，留给解压器的时间越短！" tone="#d4735e" />
          <FormulaStepCard
            step={2}
            total={2}
            title="压缩卸载最低解压吞吐"
            tone="#d4735e"
            shapeTex={String.raw`64\text{ GB/s} \to >85.3\text{ GB/s}`}
            tex={String.raw`R_{\mathrm{dec}} > \frac{B_{\mathrm{link}}}{1 - r}`}
            summary="压缩到 1/4（r=0.25）时，PCIe Gen5 64 GB/s 要求解压吞吐必须大于 85.3 GB/s（原始输出计）。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
