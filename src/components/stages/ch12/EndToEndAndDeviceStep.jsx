import { useState } from 'react';
import {
  LOCAL_DEVICE_TIERS,
  PHONE_RAM_TABLE,
  calcAudioDrain,
  calcImageRetouch,
} from '../../../data/ch12Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaBridge, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch12FormulaLadder from './Ch12FormulaLadder.jsx';

export default function EndToEndAndDeviceStep() {
  const [upMbps, setUpMbps] = useState(20);
  const [bufMs, setBufMs] = useState(60);

  const img = calcImageRetouch({ upMbps });
  const aud = calcAudioDrain({ bufMs });

  return (
    <div className="stage-stack">
      <Ch12FormulaLadder activeStage={1} />

      <div className="amdahl-intro-grid">
        <div className="amdahl-intro-card">
          <strong style={{ color: '#d4735e' }}>① 模型 0.3s 为何总等 12.8s？</strong>
          30 MB 原图走 <code>20 Mbit/s</code> 上行要传 <strong>12.0 秒（占 94%）</strong>！模型就算提速 10 倍，总时间也只从 <code>12.80 → 12.53 s</code>；把原图压缩一半（+0.15s 编码）却能飙到 <strong>6.95 s！</strong>
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#eab354' }}>② 压缩何时反而拖后腿？</strong>
          当上行超过 <strong>800 Mbit/s</strong> 时，少传 15 MB 省的时间还不到 <code>0.15 s</code> 的编解码开销——带宽快了就该直接传原图！
        </div>
        <div className="amdahl-intro-card">
          <strong style={{ color: '#52d1a0' }}>③ 旗舰手机本地能跑多快？</strong>
          四条 x16 LPDDR5X = <strong>84.8 GB/s</strong>：Qwen3-8B BF16 上限仅 <strong>5.2 tok/s</strong>；量化到 <code>q4_0</code> 压到 <strong>64.4 ms / 15.5 tok/s</strong>，12 GB 手机仅剩 <code>3.39 GB</code> 留给 KV！
        </div>
      </div>

      {/* Lab A: Image Retouch Uplink Slider & Audio Buffer Drain */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 A · 图片精修（30 MB 原图 / 5 MB 成片 · RTT 0.1s · 模型 0.3s）</div>
        <div className="sub-toolbar">
          {[20, 100, 400, 800, 1000].map((b) => (
            <button key={b} type="button" className={`seg-btn ${upMbps === b ? 'active' : ''}`} onClick={() => setUpMbps(b)}>
              {`${b} Mbit/s`}
            </button>
          ))}
        </div>
        <div className="vlm-slider-row">
          <span className="mono">{`上行速率：${upMbps} Mbit/s（上传占 ${img.upSharePct.toFixed(1)}% · 压缩零收益拐点 800 Mbit/s）`}</span>
          <input type="range" min="10" max="1000" step="10" value={upMbps} onChange={(e) => setUpMbps(Number(e.target.value))} />
        </div>
        <div className="ch4-bar-list">
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#d4735e' }}>原图直传</strong><span className="mono ch4-bar-sub">{`上传 ${img.upTxS.toFixed(2)}s`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.serialS / 15) * 100)}%`, background: '#d4735e' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.serialS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#eab354' }}>模型提速 10×</strong><span className="mono ch4-bar-sub">计算 0.3→0.03s</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.fastModelS / 15) * 100)}%`, background: '#eab354' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.fastModelS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
          <div className="ch4-bar-row">
            <div className="ch4-bar-meta"><strong style={{ color: '#52d1a0' }}>无损压缩减半</strong><span className="mono ch4-bar-sub">{`净省 ${img.saveCompS.toFixed(2)}s`}</span></div>
            <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${Math.min(100, (img.compressS / 15) * 100)}%`, background: img.saveCompS >= 0 ? '#52d1a0' : '#8c8a85' }} /></div>
            <div className="ch4-bar-val mono"><span>{`${img.compressS.toFixed(2)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>s</span></div>
          </div>
        </div>

        <div className="vlm-slider-row" style={{ marginTop: 12 }}>
          <span className="mono">{`实时语音欠速耗尽（播放 256 / 接收 130 kbit/s）· 初始缓冲 ${bufMs} ms → ${aud.drainS.toFixed(3)} s 必断流`}</span>
          <input type="range" min="20" max="240" step="20" value={bufMs} onChange={(e) => setBufMs(Number(e.target.value))} />
        </div>
      </div>

      {/* Lab B: 3-Tier Local Device Decode Bounds */}
      <div className="panel-box">
        <div className="mono panel-kicker">实验 B · 三档本地设备 Qwen3-8B 单请求 8K decode 读取下界（16.345 GB）</div>
        <div className="ch4-bar-list">
          {LOCAL_DEVICE_TIERS.map((d) => (
            <div key={d.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: d.color }}>{d.name}</strong>
                <span className="mono ch4-bar-sub">{`${d.bwGBs} GB/s · ${d.note}`}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(d.stepMs / 200) * 100}%`, background: d.color }} /></div>
              <div className="ch4-bar-val mono"><span style={{ color: d.color }}>{`${d.maxTps.toFixed(1)}`}</span><span style={{ color: 'var(--ink-subtle)' }}>t/s</span></div>
            </div>
          ))}
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 12 }}>
          <table className="vlm-compare-table compact-ledger">
            <thead>
              <tr>
                <th>手机内存</th>
                <th>扣 4G 系统与 4.61G q4_0 权重后</th>
                <th>可容纳的 8K 请求 / 上下文</th>
              </tr>
            </thead>
            <tbody>
              {PHONE_RAM_TABLE.map((r) => (
                <tr key={r.ram}>
                  <td className="mono"><strong>{r.ram}</strong></td>
                  <td className="mono" style={{ color: r.ok ? '#63d48c' : '#d4735e' }}>{r.remain}</td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 2 步公式链" title="展开逐步数学式解析：串行交互耗时与压缩收益阈值">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={2}
            title="端到端串行完成时间"
            tone="#7ab3f8"
            shapeTex={String.raw`12.8\text{ s}`}
            tex={String.raw`T_{\mathrm{serial}} = \frac{S_u}{B_u} + R + T_c + \frac{S_d}{B_d}`}
            summary="文件大小 ÷ 网速 = 发送时间；距离决定往返传播 R；只有远端省下的计算时间大于新增上传+传播+下载，上云才划算。"
          />
          <FormulaBridge>
            既然上传字节才是最大元凶，下面判断压缩或把视觉编码搬到端侧到底是帮倒忙还是真提速。
          </FormulaBridge>
          <FormulaStepCard
            step={2}
            total={2}
            title="输入压缩净节省时间"
            tone="#52d1a0"
            shapeTex={String.raw`B^* = 800\text{ Mbit/s}`}
            tex={String.raw`\Delta T = \frac{S_u - S'_u}{B_u} - T_e`}
            summary="压缩减半省 120 Mbit 传输、花 0.15 s 编解码——当上行速率刚好等于 120 / 0.15 = 800 Mbit/s 时收益归零。"
          />
        </div>
      </MathDeepDive>
    </div>
  );
}
