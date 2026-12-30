import { useState } from 'react';
import {
  PAGED_SCENARIOS,
  calcPrefixCapacity,
} from '../../../data/ch8Benchmarks.js';
import MathDeepDive from '../../MathDeepDive.jsx';
import { FormulaDetailFold, FormulaStepCard } from '../../FormulaFlow.jsx';
import Ch8FormulaLadder from './Ch8FormulaLadder.jsx';

export default function PagedPrefixStep() {
  const [pagedMode, setPagedMode] = useState('shared'); // 'paged' | 'shared' | 'cow'
  const [batch, setBatch] = useState(16);
  const [kvBudgetGiB, setKvBudgetGiB] = useState(12);

  const pref = calcPrefixCapacity({ batch, kvBudgetGiB });

  // Logical block table mapping data for Lab A SVG
  const logicalA = [
    { id: 'A0', range: 'tok 0..3', target: 'P0', tone: pagedMode === 'paged' ? '#7ab3f8' : '#52d1a0' },
    { id: 'A1', range: 'tok 4..7', target: pagedMode === 'paged' ? 'P2' : 'P1', tone: pagedMode === 'shared' ? '#52d1a0' : '#7ab3f8' },
    { id: 'A2', range: 'tok 8', target: pagedMode === 'paged' ? 'P4' : 'P2', tone: '#7ab3f8' },
  ];
  const logicalB = [
    { id: 'B0', range: 'tok 0..3', target: pagedMode === 'paged' ? 'P1' : 'P0', tone: pagedMode === 'paged' ? '#eab354' : '#52d1a0' },
    { id: 'B1', range: 'tok 4..7', target: pagedMode === 'paged' ? 'P3' : pagedMode === 'cow' ? 'P5' : 'P1', tone: pagedMode === 'shared' ? '#52d1a0' : '#eab354' },
    { id: 'B2', range: 'tok 8..11', target: pagedMode === 'paged' ? 'P5' : 'P3', tone: '#eab354' },
    { id: 'B3', range: 'tok 12', target: pagedMode === 'paged' ? 'P6' : 'P4', tone: '#eab354' },
  ];

  const getPhysicalFrames = () => {
    if (pagedMode === 'paged') {
      return [
        { id: 'P0', slots: ['A', 'A', 'A', 'A'], tone: '#7ab3f8', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P1', slots: ['B', 'B', 'B', 'B'], tone: '#eab354', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P2', slots: ['A', 'A', 'A', 'A'], tone: '#7ab3f8', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P3', slots: ['B', 'B', 'B', 'B'], tone: '#eab354', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P4', slots: ['A', 'W', 'W', 'W'], tone: '#7ab3f8', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
        { id: 'P5', slots: ['B', 'B', 'B', 'B'], tone: '#eab354', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P6', slots: ['B', 'W', 'W', 'W'], tone: '#eab354', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
        { id: 'P7', slots: ['E', 'E', 'E', 'E'], tone: '#5e5d59', ref: '空闲', badgeTone: '#6f6e69', label: '' },
      ];
    }
    if (pagedMode === 'shared') {
      return [
        { id: 'P0', slots: ['S', 'S', 'S', 'S'], tone: '#52d1a0', ref: 'ref=2', badgeTone: '#52d1a0', label: '' },
        { id: 'P1', slots: ['S', 'S', 'S', 'S'], tone: '#52d1a0', ref: 'ref=2', badgeTone: '#52d1a0', label: '' },
        { id: 'P2', slots: ['A', 'W', 'W', 'W'], tone: '#7ab3f8', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
        { id: 'P3', slots: ['B', 'B', 'B', 'B'], tone: '#eab354', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
        { id: 'P4', slots: ['B', 'W', 'W', 'W'], tone: '#eab354', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
        { id: 'P5', slots: ['E', 'E', 'E', 'E'], tone: '#52d1a0', ref: '省下!', badgeTone: '#52d1a0', saved: true },
        { id: 'P6', slots: ['E', 'E', 'E', 'E'], tone: '#52d1a0', ref: '省下!', badgeTone: '#52d1a0', saved: true },
        { id: 'P7', slots: ['E', 'E', 'E', 'E'], tone: '#5e5d59', ref: '空闲', badgeTone: '#6f6e69', label: '' },
      ];
    }
    // cow mode
    return [
      { id: 'P0', slots: ['S', 'S', 'S', 'S'], tone: '#52d1a0', ref: 'ref=2', badgeTone: '#52d1a0', label: '' },
      { id: 'P1', slots: ['A', 'A', 'A', 'A'], tone: '#7ab3f8', ref: '2→1', badgeTone: '#7ab3f8', label: '' },
      { id: 'P2', slots: ['A', 'W', 'W', 'W'], tone: '#7ab3f8', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
      { id: 'P3', slots: ['B', 'B', 'B', 'B'], tone: '#eab354', ref: 'ref=1', badgeTone: '#a19f9a', label: '' },
      { id: 'P4', slots: ['B', 'W', 'W', 'W'], tone: '#eab354', ref: 'ref=1', badgeTone: '#d4735e', label: '' },
      { id: 'P5', displayId: "P5'", slots: ['B', 'M', 'B', 'B'], tone: '#eab354', ref: 'CoW新', badgeTone: '#eab354', highlight: true },
      { id: 'P6', slots: ['E', 'E', 'E', 'E'], tone: '#5e5d59', ref: '空闲', badgeTone: '#6f6e69', label: '' },
      { id: 'P7', slots: ['E', 'E', 'E', 'E'], tone: '#5e5d59', ref: '空闲', badgeTone: '#6f6e69', label: '' },
    ];
  };

  const frames = getPhysicalFrames();
  const frameY = (idx) => 28 + idx * 25;
  const frameCenterY = (id) => {
    const idx = frames.findIndex((f) => f.id === id);
    return frameY(idx) + 10.5;
  };

  const logicalAY = (idx) => 51 + idx * 21;
  const logicalBY = (idx) => 142 + idx * 21;

  // Budget bar SVG geometry for Lab B
  const bPadL = 104;
  const bPadR = 116;
  const bPlotW = 740 - bPadL - bPadR;
  const bScaleMax = Math.max(kvBudgetGiB * 1.25, pref.indepGiB, 16);
  const bx = (gib) => bPadL + (gib / bScaleMax) * bPlotW;
  const bMid = Math.round(bScaleMax / 2);
  const bEnd = Math.round(bScaleMax * 10) / 10;

  return (
    <div className="stage-stack">
      <Ch8FormulaLadder activeStage={2} />

      <div className="step-lead" style={{ '--lead-tone': '#52d1a0' }}>
        <p>
          请求拼成批后显存立刻吃紧：<strong>PagedAttention</strong> 像活页册一样用“块表”消除整段预留碎片（尾块浪费最多 <code>p−1</code> 槽）；再把连续匹配的稳定系统提示词（从第 1 个字算起）做<strong>前缀共享 + 写时复制（CoW）</strong>，16 条 8K 请求就能从 <strong>18.56 GiB 压到 5.91 GiB</strong>，12 GiB 预算里的并发上限直接从 <strong>10 条跳升到 35 条</strong>。
        </p>
      </div>

      {/* Lab A: 4-Request Paged & Prefix Slots + Interactive Block Table */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 活页块表 → 物理帧引用计数与 CoW 分叉（A=9, B=13 · 共享前 8 token）</div>
        <div className="sub-toolbar">
          <button type="button" className={`seg-btn ${pagedMode === 'paged' ? 'active' : ''}`} onClick={() => setPagedMode('paged')}>
            普通分页 (p=4)
          </button>
          <button type="button" className={`seg-btn ${pagedMode === 'shared' ? 'active' : ''}`} onClick={() => setPagedMode('shared')}>
            前缀共享 (ref=2)
          </button>
          <button type="button" className={`seg-btn ${pagedMode === 'cow' ? 'active' : ''}`} onClick={() => setPagedMode('cow')}>
            B 写入触发 CoW
          </button>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 8, marginBottom: 10 }}>
          <svg viewBox="0 0 740 232" width="100%" role="img" aria-label="PagedAttention 逻辑块表到物理帧的映射与写时复制示意">
            {/* Column titles */}
            <text x={14} y={17} fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              逻辑块表（A=9 tok · B=13 tok）
            </text>
            <text x={320} y={17} textAnchor="middle" fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              页表指针映射
            </text>
            <text x={414} y={17} fill="#a19f9a" fontSize="9.5" fontFamily="var(--mono)">
              显存物理块池 P0..P7（每帧 p=4 槽）
            </text>

            {/* Request A container */}
            <rect x={12} y={28} width={218} height={82} rx="6" fill="rgba(122,179,248,0.06)" stroke="rgba(122,179,248,0.35)" />
            <text x={22} y={41} fill="#7ab3f8" fontSize="9" fontFamily="var(--mono)" fontWeight="600">
              请求 A（长度 9 · 3 块）
            </text>
            {logicalA.map((blk, i) => {
              const cy = logicalAY(i);
              return (
                <g key={blk.id}>
                  <rect x={20} y={cy - 6} width={202} height={18} rx="3" fill="rgba(14,15,18,0.75)" stroke={blk.tone} strokeWidth="0.9" />
                  <text x={27} y={cy + 6} fill={blk.tone} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                    {blk.id}
                  </text>
                  <text x={50} y={cy + 6} fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
                    {blk.range}
                  </text>
                  <text x={215} y={cy + 6} textAnchor="end" fill={blk.tone} fontSize="8.8" fontFamily="var(--mono)">
                    {`→ ${blk.target}`}
                  </text>
                </g>
              );
            })}

            {/* Request B container */}
            <rect x={12} y={118} width={218} height={106} rx="6" fill="rgba(234,179,84,0.06)" stroke="rgba(234,179,84,0.35)" />
            <text x={22} y={131} fill="#eab354" fontSize="9" fontFamily="var(--mono)" fontWeight="600">
              请求 B（长度 13 · 4 块）
            </text>
            {logicalB.map((blk, i) => {
              const cy = logicalBY(i);
              const targetDisp = pagedMode === 'cow' && blk.id === 'B1' ? "P5'" : blk.target;
              return (
                <g key={blk.id}>
                  <rect x={20} y={cy - 6} width={202} height={18} rx="3" fill="rgba(14,15,18,0.75)" stroke={blk.tone} strokeWidth={pagedMode === 'cow' && blk.id === 'B1' ? '1.4' : '0.9'} />
                  <text x={27} y={cy + 6} fill={blk.tone} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                    {blk.id}
                  </text>
                  <text x={50} y={cy + 6} fill="#a19f9a" fontSize="8.8" fontFamily="var(--mono)">
                    {blk.id === 'B1' && pagedMode === 'cow' ? '改写 tok5' : blk.range}
                  </text>
                  <text x={215} y={cy + 6} textAnchor="end" fill={blk.tone} fontSize="8.8" fontFamily="var(--mono)">
                    {`→ ${targetDisp}`}
                  </text>
                </g>
              );
            })}

            {/* Pointer curves (mid column) */}
            {logicalA.map((blk, i) => {
              const y1 = logicalAY(i) + 3;
              const y2 = frameCenterY(blk.target);
              return (
                <g key={`ptr-${blk.id}`}>
                  <path d={`M 222 ${y1} C 300 ${y1}, 338 ${y2}, 414 ${y2}`} fill="none" stroke={blk.tone} strokeWidth="1.5" opacity="0.82" />
                  <circle cx={222} cy={y1} r="2.8" fill={blk.tone} />
                  <circle cx={414} cy={y2} r="2.8" fill={blk.tone} />
                </g>
              );
            })}
            {logicalB.map((blk, i) => {
              const y1 = logicalBY(i) + 3;
              const y2 = frameCenterY(blk.target);
              const isCowPtr = pagedMode === 'cow' && blk.id === 'B1';
              return (
                <g key={`ptr-${blk.id}`}>
                  <path
                    d={`M 222 ${y1} C 300 ${y1}, 338 ${y2}, 414 ${y2}`}
                    fill="none"
                    stroke={blk.tone}
                    strokeWidth={isCowPtr ? '2.1' : '1.5'}
                    strokeDasharray={isCowPtr ? '5 3' : undefined}
                    opacity="0.88"
                  />
                  <circle cx={222} cy={y1} r="2.8" fill={blk.tone} />
                  <circle cx={414} cy={y2} r="2.8" fill={blk.tone} />
                </g>
              );
            })}

            {/* Physical frames P0..P7 */}
            {frames.map((fr, idx) => {
              const fy = frameY(idx);
              const isIdle = fr.slots[0] === 'E';
              return (
                <g key={fr.id}>
                  <rect
                    x={414}
                    y={fy}
                    width={312}
                    height={21}
                    rx="4"
                    fill={fr.highlight ? 'rgba(234,179,84,0.16)' : fr.saved ? 'rgba(82,209,160,0.08)' : isIdle ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.04)'}
                    stroke={fr.highlight ? '#eab354' : fr.saved ? 'rgba(82,209,160,0.55)' : isIdle ? 'rgba(255,255,255,0.14)' : fr.tone}
                    strokeWidth={fr.highlight ? '1.6' : '1'}
                    strokeDasharray={isIdle ? '4 2' : undefined}
                  />
                  <text x={422} y={fy + 14} fill={isIdle && !fr.saved ? '#777570' : fr.tone} fontSize="9.2" fontFamily="var(--mono)" fontWeight="600">
                    {fr.displayId || fr.id}
                  </text>

                  {/* 4 token slots */}
                  {fr.slots.map((s, sIdx) => {
                    const sx = 454 + sIdx * 45;
                    const slotFill = s === 'S'
                      ? 'rgba(82,209,160,0.34)'
                      : s === 'A'
                        ? 'rgba(122,179,248,0.32)'
                        : s === 'B'
                          ? 'rgba(234,179,84,0.30)'
                          : s === 'M'
                            ? 'rgba(234,179,84,0.85)'
                            : s === 'W'
                              ? 'rgba(212,115,94,0.16)'
                              : 'rgba(255,255,255,0.025)';
                    const slotStroke = s === 'W'
                      ? 'rgba(212,115,94,0.65)'
                      : s === 'M'
                        ? '#f2efe9'
                        : s === 'E'
                          ? 'rgba(255,255,255,0.08)'
                          : fr.tone;
                    const slotTxt = s === 'S' ? '共享' : s === 'A' ? 'A词' : s === 'B' ? 'B词' : s === 'M' ? '改写' : s === 'W' ? '废' : '';
                    const txtColor = s === 'M' ? '#0b0b0c' : s === 'W' ? '#e69482' : '#f2efe9';
                    return (
                      <g key={`${fr.id}-s${sIdx}`}>
                        <rect
                          x={sx}
                          y={fy + 4}
                          width={41}
                          height={13}
                          rx="2"
                          fill={slotFill}
                          stroke={slotStroke}
                          strokeWidth="0.7"
                          strokeDasharray={s === 'W' ? '2 2' : undefined}
                        />
                        {slotTxt ? (
                          <text x={sx + 20.5} y={fy + 13.3} textAnchor="middle" fill={txtColor} fontSize="7.8" fontFamily="var(--mono)" fontWeight={s === 'M' ? '700' : '400'}>
                            {slotTxt}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}

                  {/* Ref count / CoW badge */}
                  <rect x={642} y={fy + 3.5} width={76} height={14} rx="3" fill="rgba(14,15,18,0.72)" stroke={fr.badgeTone} strokeWidth="0.75" />
                  <text x={680} y={fy + 13.5} textAnchor="middle" fill={fr.badgeTone} fontSize="8.3" fontFamily="var(--mono)" fontWeight="600">
                    {fr.ref}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lens-explain" style={{ marginBottom: 12 }}>
          <strong style={{ color: pagedMode === 'shared' ? '#52d1a0' : pagedMode === 'cow' ? '#eab354' : '#7ab3f8' }}>
            {pagedMode === 'paged'
              ? '普通分页：共占 7 帧（P0..P6），每帧 ref=1'
              : pagedMode === 'shared'
                ? '前缀共享：仅占 5 帧（P0..P4），省下 P5、P6 共 2 帧！'
                : "写时复制 (CoW)：原 P1 ref 降为 1 保留给 A，新开 P5' 给 B 写入（共 6 帧）"}
          </strong>
          <span>
            {pagedMode === 'paged'
              ? ' · A/B 各自独立持有前 8 token，仅尾块 P4/P6 各浪费 3 槽。'
              : pagedMode === 'shared'
                ? ' · A0/B0→P0、A1/B1→P1 引用计数均为 ref=2，物理上只存 1 份。'
                : ' · 仅复制被修改的那 1 帧，A 的上下文严格隔离零污染！'}
          </span>
        </div>

        <div className="ch4-bar-list">
          {PAGED_SCENARIOS.map((s) => (
            <div key={s.id} className="ch4-bar-row">
              <div className="ch4-bar-meta">
                <strong style={{ color: s.color }}>{s.name}</strong>
                <span className="mono ch4-bar-sub">{s.note}</span>
              </div>
              <div className="ch4-bar-track"><div className="ch4-bar-fill" style={{ width: `${(s.allocated / 64) * 100}%`, background: s.color }} /></div>
              <div className="ch4-bar-val mono">
                <span style={{ color: s.color }}>{`${s.allocated} 槽`}</span>
                <span style={{ color: 'var(--ink-subtle)' }}>{`浪 ${s.wasted}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab B: 16x 8K Requests Prefix Sharing Capacity */}
      <div className="panel-box">
        <div className="mono panel-kicker">机制拆解 · 8K+256 长请求（共享前 6144 token = 864 MiB，私有 324 MiB）</div>
        <div className="stage-grid-2">
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`同时并发长请求数 b：${batch} 条`}</span>
            <div className="ctrl-pills">
              {[8, 10, 16, 35].map((v) => (
                <button key={v} type="button" className={`seg-btn ${batch === v ? 'active' : ''}`} onClick={() => setBatch(v)}>
                  {`${v} 条`}
                </button>
              ))}
            </div>
          </div>
          <div className="ctrl-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
            <span className="mono ctrl-label">{`实例 KV 显存预算：${kvBudgetGiB} GiB`}</span>
            <div className="ctrl-pills">
              {[8, 12, 16, 24].map((v) => (
                <button key={v} type="button" className={`seg-btn ${kvBudgetGiB === v ? 'active' : ''}`} onClick={() => setKvBudgetGiB(v)}>
                  {`${v} GiB`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="svg-wrap wide-scroll" style={{ marginTop: 10 }}>
          <svg viewBox="0 0 740 86" width="100%" role="img" aria-label="独立保存与共享前缀的 KV 显存占用及预算上限对比">
            {/* Background bar tracks */}
            <rect x={bPadL} y={20} width={bPlotW} height={18} rx="3" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)" />
            <rect x={bPadL} y={46} width={bPlotW} height={18} rx="3" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)" />

            {/* Subtle grid ticks */}
            {[0, bMid, bEnd].map((g) => (
              <g key={`bg-${g}`}>
                <line x1={bx(g)} y1={17} x2={bx(g)} y2={68} stroke="rgba(255,255,255,0.07)" />
                <text x={bx(g)} y={80} textAnchor={g === 0 ? 'start' : g === bEnd ? 'end' : 'middle'} fill="#8c8a85" fontSize="8.8" fontFamily="var(--mono)">
                  {g === bEnd ? `${g} GiB` : `${g}`}
                </text>
              </g>
            ))}

            {/* Labels */}
            <text x={bPadL - 10} y={32.5} textAnchor="end" fill="#c9c6bf" fontSize="9.5" fontFamily="var(--mono)">
              独立保存
            </text>
            <text x={bPadL - 10} y={58.5} textAnchor="end" fill="#52d1a0" fontSize="9.5" fontFamily="var(--mono)" fontWeight="600">
              共享前缀
            </text>

            {/* Independent bar */}
            <rect
              x={bPadL}
              y={21}
              width={Math.max(2, bx(pref.indepGiB) - bPadL)}
              height={16}
              rx="2"
              fill={pref.indepFits ? 'rgba(122,179,248,0.82)' : 'rgba(212,115,94,0.85)'}
              stroke={pref.indepFits ? '#7ab3f8' : '#d4735e'}
              strokeWidth="0.9"
            />
            <text
              x={bx(pref.indepGiB) + 8}
              y={32.5}
              fill={pref.indepFits ? '#7ab3f8' : '#d4735e'}
              fontSize="9.2"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              {`${pref.indepGiB.toFixed(2)} GiB${pref.indepFits ? '' : ' OOM'}`}
            </text>

            {/* Shared bar */}
            <rect
              x={bPadL}
              y={47}
              width={Math.max(2, bx(pref.sharedGiB) - bPadL)}
              height={16}
              rx="2"
              fill={pref.sharedFits ? 'rgba(82,209,160,0.85)' : 'rgba(212,115,94,0.85)'}
              stroke={pref.sharedFits ? '#52d1a0' : '#d4735e'}
              strokeWidth="0.9"
            />
            <text
              x={bx(pref.sharedGiB) + 8}
              y={58.5}
              fill={pref.sharedFits ? '#52d1a0' : '#d4735e'}
              fontSize="9.2"
              fontFamily="var(--mono)"
              fontWeight="600"
            >
              {`${pref.sharedGiB.toFixed(2)} GiB${pref.sharedFits ? '' : ' OOM'}`}
            </text>

            {/* Budget limit red dashed line */}
            <line x1={bx(kvBudgetGiB)} y1={14} x2={bx(kvBudgetGiB)} y2={69} stroke="#d4735e" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x={bx(kvBudgetGiB)} y={11} textAnchor="middle" fill="#d4735e" fontSize="9" fontFamily="var(--mono)" fontWeight="600">
              {`预算上限 ${kvBudgetGiB} GiB`}
            </text>
          </svg>
        </div>

        <div className="vlm-kpi-grid" style={{ marginTop: 10 }}>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">独立保存（上限 {pref.maxIndep} 条）</div>
            <div className="vlm-kpi-val" style={{ color: pref.indepFits ? '#63d48c' : '#d4735e' }}>
              {`${pref.indepGiB.toFixed(2)} GiB ${pref.indepFits ? '✓' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">共享前缀（上限 {pref.maxShared} 条）</div>
            <div className="vlm-kpi-val" style={{ color: pref.sharedFits ? '#63d48c' : '#d4735e' }}>
              {`${pref.sharedGiB.toFixed(2)} GiB ${pref.sharedFits ? '✓' : '✗ OOM'}`}
            </div>
          </div>
          <div className="vlm-kpi">
            <div className="vlm-kpi-label">并发容量跃升</div>
            <div className="vlm-kpi-val" style={{ color: '#52d1a0' }}>{`${pref.maxIndep} → ${pref.maxShared} 条`}</div>
          </div>
        </div>
        <div className="lens-explain" style={{ marginTop: 10 }}>
          <strong style={{ color: '#b497f8' }}>工程提醒（取消与释放不是同一时刻）：</strong>
          <span>实测取消接口 <code>1.6 ms</code> 就返回了，但已提交 GPU 操作仍在读那 104 个物理块，直到 <strong>31 ms</strong> 后才能安全回收！另外在混合注意力模型（DeepSeek V4.1）中把 SWA 移出长期缓存并压全局 KV，长期存储降至原来的 <strong>1/8</strong>。</span>
        </div>
      </div>

      <MathDeepDive defaultOpen={false} badge="可折叠 · 1 步公式" title="展开逐步数学式解析：共享前缀后的整批 KV 占用">
        <div className="formula-flow">
          <FormulaStepCard
            step={1}
            total={1}
            title="公共前缀只存 1 份，私有后缀按 b 累加"
            tone="#52d1a0"
            shapeTex={String.raw`16\text{ 条 → }5.91\text{ GiB}`}
            tex={String.raw`M_{\mathrm{KV}}(b) = 864 + 324b\ \mathrm{MiB}`}
            summary="b=16 时只需 864 + 16×324 = 6,048 MiB ≈ 5.91 GiB（相比独立保存 18.56 GiB 狂省 68%），在 12 GiB 预算里上限从 10 条暴涨到 35 条！"
            liveStrip={
              <span className="mono">
                {`当前 b=${batch}, 预算=${kvBudgetGiB} GiB → 共享 ${pref.sharedGiB.toFixed(2)} GiB (${pref.sharedFits ? '✓' : '✗'}) vs 独立 ${pref.indepGiB.toFixed(2)} GiB (${pref.indepFits ? '✓' : '✗'})`}
              </span>
            }
          >
            <FormulaDetailFold title="逐符号拆解 + 864 与 324 MiB 怎么来的？" tag="前缀账本" tone="#52d1a0" defaultOpen={false}>
              <div className="formula-subgrid">
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#52d1a0' }}>864 MiB（公共前缀 · 只存 1 份）</div>
                  前 <code>6,144</code> 个共享 Token × <code>144 KiB/tok = 884,736 KiB = 864 MiB</code>。不管并发来几条请求，它永远只有固定的一份，不乘 <code>b</code>！
                </div>
                <div className="formula-subcard">
                  <div className="formula-subcard-title" style={{ color: '#7ab3f8' }}>324b MiB（每条请求私有后缀）</div>
                  每条请求后半段独有的 <code>2,048 + 256 = 2,304</code> 个 Token × <code>144 KiB/tok = 324 MiB</code>，必须每人独占，所以乘并发数 <code>b</code>。
                </div>
              </div>
              <p>
                <strong>当前代入（b = {batch}, 预算 = {kvBudgetGiB} GiB = {kvBudgetGiB * 1024} MiB）：</strong>
                独立保存 = <code>{batch} × (864 + 324) = {pref.indepMiB.toLocaleString()} MiB</code>（<strong>{pref.indepGiB.toFixed(2)} GiB</strong>，上限 <strong>{pref.maxIndep}</strong> 条）；
                共享前缀 = <code>864 + {batch} × 324 = {pref.sharedMiB.toLocaleString()} MiB</code>（<strong>{pref.sharedGiB.toFixed(2)} GiB</strong>，上限 <strong>{pref.maxShared}</strong> 条）。
              </p>
            </FormulaDetailFold>
          </FormulaStepCard>
        </div>
      </MathDeepDive>
    </div>
  );
}
