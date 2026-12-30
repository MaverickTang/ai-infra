import { useId, useMemo, useState } from 'react';
import { ArrowRight, Map, Maximize2 } from 'lucide-react';
import { CHAPTERS, CHAPTER_MAP, INFRA_ACTS, KNOWLEDGE_EDGES } from '../data/siteContent.js';

// Generous inter-column gutters inside viewBox="0 0 980 374" so arrows & labels never collide with boxes
const ACT_COLUMNS = [
  { id: 'act1', x: 14, w: 256, y: 12, label: 'PART 01 · 模型与负载', sub: '先算清需求', tone: '#7ab3f8', bg: 'rgba(122,179,248,0.05)' },
  { id: 'act2', x: 336, w: 264, y: 12, label: 'PART 02 · 芯片与集群', sub: '再看懂硬件怎么扛', tone: '#eab354', bg: 'rgba(234,179,84,0.05)' },
  { id: 'act3', x: 670, w: 274, y: 12, label: 'PART 03 · 训推与部署', sub: '最后落地省钱提速', tone: '#52d1a0', bg: 'rgba(82,209,160,0.05)' },
];

const NODE_LAYOUT = {
  ch1: { x: 26, y: 68, w: 232, h: 66 },
  ch2: { x: 26, y: 170, w: 232, h: 66 },
  ch3: { x: 26, y: 272, w: 232, h: 66 },

  ch4: { x: 348, y: 68, w: 240, h: 50 },
  ch5: { x: 348, y: 142, w: 240, h: 50 },
  ch6: { x: 348, y: 216, w: 240, h: 50 },
  ch7: { x: 348, y: 290, w: 240, h: 50 },

  ch8: { x: 682, y: 68, w: 250, h: 42 },
  ch9: { x: 682, y: 124, w: 250, h: 42 },
  ch10: { x: 682, y: 184, w: 250, h: 42 },
  ch11: { x: 682, y: 240, w: 250, h: 42 },
  ch12: { x: 682, y: 296, w: 250, h: 42 },
};

const ACT_COLOR = {
  act1: '#7ab3f8',
  act2: '#eab354',
  act3: '#52d1a0',
};

function computeEdgeGeometry(fromId, toId) {
  const a = NODE_LAYOUT[fromId];
  const b = NODE_LAYOUT[toId];
  if (!a || !b) return { d: '', lx: 0, ly: 0 };

  // Non-adjacent right-side arcs inside col3 (ch9 -> ch11, ch9 -> ch12)
  if (fromId === 'ch9' && toId === 'ch11') {
    const x1 = a.x + a.w;
    const y1 = a.y + a.h * 0.62;
    const x2 = b.x + b.w;
    const y2 = b.y + b.h * 0.5;
    const arcX = 958;
    return {
      d: `M ${x1} ${y1} C ${arcX} ${y1}, ${arcX} ${y2}, ${x2 + 2} ${y2}`,
      lx: 954,
      ly: (y1 + y2) / 2,
      pillShiftX: -32,
    };
  }
  if (fromId === 'ch9' && toId === 'ch12') {
    const x1 = a.x + a.w;
    const y1 = a.y + a.h * 0.82;
    const x2 = b.x + b.w;
    const y2 = b.y + b.h * 0.5;
    const arcX = 972;
    return {
      d: `M ${x1} ${y1} C ${arcX} ${y1}, ${arcX} ${y2}, ${x2 + 2} ${y2}`,
      lx: 966,
      ly: y2 - 22,
      pillShiftX: -34,
    };
  }

  // Same-column adjacent vertical arrows
  if (a.x === b.x) {
    const x = a.x + a.w / 2;
    const y1 = a.y + a.h;
    const y2 = b.y - 2;
    return {
      d: `M ${x} ${y1} L ${x} ${y2}`,
      lx: x + 46,
      ly: (y1 + y2) / 2,
    };
  }

  // Cross-column smooth cubic bezier through inter-column gutters
  const x1 = a.x + a.w;
  const y1 = a.y + a.h / 2;
  const x2 = b.x - 2;
  const y2 = b.y + b.h / 2;
  const dx = Math.max(24, (x2 - x1) * 0.5);

  return {
    d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
    lx: (x1 + x2) / 2,
    ly: (y1 + y2) / 2 + (fromId === 'ch6' && toId === 'ch10' ? -10 : 0),
  };
}

export function GlobalPipelineMap({ activeChId, completed, onJumpChapter }) {
  const [hoverId, setHoverId] = useState(null);
  const arrowMuted = useId().replace(/:/g, '');
  const arrowHot = useId().replace(/:/g, '');

  const focusedId = hoverId || activeChId || 'ch1';
  const focusedCh = CHAPTER_MAP[focusedId] || CHAPTERS[0];

  const { actTone, relatedNodes, relatedEdges, upstreamList, downstreamList } = useMemo(() => {
    const rNodes = new Set([focusedId]);
    const rEdges = new Set();
    const up = [];
    const down = [];
    KNOWLEDGE_EDGES.forEach((e) => {
      if (e.from === focusedId) {
        rEdges.add(e.id);
        rNodes.add(e.to);
        down.push(e);
      }
      if (e.to === focusedId) {
        rEdges.add(e.id);
        rNodes.add(e.from);
        up.push(e);
      }
    });
    return {
      actTone: ACT_COLOR[focusedCh.actId] || '#7ab3f8',
      relatedNodes: rNodes,
      relatedEdges: rEdges,
      upstreamList: up,
      downstreamList: down,
    };
  }, [focusedId, focusedCh]);

  return (
    <section className="roadmap-box" aria-label="12 章 AI Infra 因果知识地图">
      <div className="roadmap-head">
        <div>
          <h3 className="roadmap-title">全站 12 章因果知识地图 · 跟着「搬数据 + 做算术」走完三幕</h3>
          <p className="roadmap-sub">悬停任意章节高亮它的上下游联系 · 点击切换学习（绿色为已上线交互实验）</p>
        </div>
        <span className="mono roadmap-focus-tag" style={{ color: actTone }}>
          {`当前查看：${focusedCh.num} ${focusedCh.short}`}
        </span>
      </div>

      {/* Desktop 3-Act SVG Map with full directed edges */}
      <div className="roadmap-svg-desktop">
        <svg viewBox="0 0 980 374" width="100%" role="img" aria-label="AI Infra 三幕十二章因果关联图">
          <defs>
            <marker id={`m-${arrowMuted}`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="rgba(255,255,255,0.34)" />
            </marker>
            <marker id={`m-${arrowHot}`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#d4735e" />
            </marker>
          </defs>

          {/* Column backdrops */}
          {ACT_COLUMNS.map((col) => (
            <g key={col.id}>
              <rect
                x={col.x}
                y={col.y}
                width={col.w}
                height={346}
                fill={col.bg}
                stroke="rgba(255,255,255,0.11)"
                strokeWidth="1"
              />
              <text x={col.x + 12} y={32} fill={col.tone} fontSize="11.2" fontFamily="var(--mono)" fontWeight="600">
                {col.label}
              </text>
              <text x={col.x + 12} y={50} fill="#a19f9a" fontSize="10.8">
                {col.sub}
              </text>
            </g>
          ))}

          {/* Edges (drawn below nodes) */}
          {KNOWLEDGE_EDGES.map((edge) => {
            const { d } = computeEdgeGeometry(edge.from, edge.to);
            const active = relatedEdges.has(edge.id);
            const isJump = edge.from === 'ch9' && (edge.to === 'ch11' || edge.to === 'ch12');
            return (
              <path
                key={edge.id}
                d={d}
                fill="none"
                stroke={active ? '#d4735e' : 'rgba(255,255,255,0.24)'}
                strokeWidth={active ? 1.9 : 1.1}
                strokeDasharray={isJump ? '4 3' : undefined}
                opacity={active ? 1 : 0.3}
                markerEnd={`url(#m-${active ? arrowHot : arrowMuted})`}
                style={{ transition: 'opacity 0.18s ease, stroke 0.18s ease' }}
              />
            );
          })}

          {/* Chapter Nodes */}
          {CHAPTERS.map((ch) => {
            const box = NODE_LAYOUT[ch.id];
            if (!box) return null;
            const isActive = ch.id === activeChId;
            const isHover = ch.id === hoverId;
            const isRelated = relatedNodes.has(ch.id);
            const isDone = Boolean(completed?.[ch.id]);
            const isLive = ch.status === 'live';
            const accent = ACT_COLOR[ch.actId];
            const compact = box.h <= 44;

            return (
              <g
                key={ch.id}
                style={{ cursor: 'pointer', opacity: isRelated ? 1 : 0.4, transition: 'opacity 0.18s ease' }}
                onClick={() => onJumpChapter?.(ch.id)}
                onMouseEnter={() => setHoverId(ch.id)}
                onMouseLeave={() => setHoverId(null)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onJumpChapter?.(ch.id);
                  }
                }}
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  fill={isActive ? '#1e1615' : isLive ? '#101d15' : '#121216'}
                  stroke={isActive ? '#d4735e' : isHover ? accent : isLive ? 'rgba(99,212,140,0.58)' : 'rgba(255,255,255,0.16)'}
                  strokeWidth={isActive ? 1.8 : 1}
                />
                {compact ? (
                  <>
                    <text x={box.x + 11} y={box.y + 25.5} fill={isActive ? '#d4735e' : accent} fontSize="11" fontFamily="var(--mono)" fontWeight="600">
                      {ch.id.replace('ch', '').padStart(2, '0')}
                    </text>
                    <text x={box.x + 34} y={box.y + 25.5} fill="#f2efe9" fontSize="12" fontWeight="500">
                      {ch.short}
                    </text>
                    <text x={box.x + box.w - 10} y={box.y + 24.5} textAnchor="end" fill={isLive ? '#63d48c' : '#6c6a66'} fontSize="9.8" fontFamily="var(--mono)">
                      {isDone ? '✓ 已学' : isLive ? '● 可玩' : '待更'}
                    </text>
                  </>
                ) : (
                  <>
                    <text x={box.x + 11} y={box.y + 19} fill={isActive ? '#d4735e' : accent} fontSize="10.5" fontFamily="var(--mono)" fontWeight="600">
                      {`CH ${ch.id.replace('ch', '').padStart(2, '0')}`}
                    </text>
                    <text x={box.x + box.w - 10} y={box.y + 19} textAnchor="end" fill={isLive ? '#63d48c' : '#6c6a66'} fontSize="9.6" fontFamily="var(--mono)">
                      {isDone ? '✓ 已学' : isLive ? '● 可交互' : '规划中'}
                    </text>
                    <text x={box.x + 11} y={box.y + (box.h >= 60 ? 41 : 38)} fill="#f2efe9" fontSize="13" fontWeight="500">
                      {ch.short}
                    </text>
                    {box.h >= 60 && (
                      <text x={box.x + 11} y={box.y + 57} fill="#8c8a85" fontSize="9.8">
                        {ch.coreQuestion.slice(0, 17)}
                        {ch.coreQuestion.length > 17 ? '…' : ''}
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}

          {/* Active edge pill labels (rendered on top of nodes so never clipped) */}
          {KNOWLEDGE_EDGES.map((edge) => {
            if (!relatedEdges.has(edge.id)) return null;
            const { lx, ly, pillShiftX = 0 } = computeEdgeGeometry(edge.from, edge.to);
            const approxW = [...edge.label].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 127 ? 9.6 : 5.6), 0);
            const pillW = Math.max(54, Math.ceil(approxW + 12));
            const px = Math.max(8, Math.min(972 - pillW, lx - pillW / 2 + pillShiftX));
            const py = Math.max(6, Math.min(350, ly - 9));
            return (
              <g key={`${edge.id}-lbl`} style={{ pointerEvents: 'none' }}>
                <rect x={px} y={py} width={pillW} height="18" rx="9" fill="#0b0b0c" stroke="rgba(212,115,94,0.72)" />
                <text x={px + pillW / 2} y={py + 12.2} textAnchor="middle" fill="#f2efe9" fontSize="9" fontFamily="sans-serif">
                  {edge.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile clean card list with relation hints */}
      <div className="roadmap-mobile-cards">
        {INFRA_ACTS.map((act) => (
          <div key={act.id} className={`roadmap-m-group tone-${act.tone}`}>
            <div className="roadmap-m-head">
              <span className="mono">{act.shortCode}</span>
              <strong>{act.title}</strong>
            </div>
            <div className="roadmap-m-list">
              {act.chapters.map((c) => {
                const isActive = c.chId === activeChId;
                const isLive = c.status === 'live';
                return (
                  <button
                    key={c.chId}
                    type="button"
                    className={`infra-m-chip ${isActive ? 'active' : ''} ${isLive ? 'is-live' : ''}`}
                    onClick={() => onJumpChapter?.(c.chId)}
                  >
                    <span className="mono">{c.num}</span>
                    <span>{c.label}</span>
                    <span className="infra-m-dot">{isLive ? '可玩' : '预告'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Upstream / Current / Downstream Summary Bar */}
      <div className="roadmap-summary">
        <div className="roadmap-sum-group">
          <span className="roadmap-sum-k mono">上游前置</span>
          {upstreamList.length === 0 ? (
            <span className="roadmap-sum-empty">全书起点</span>
          ) : (
            upstreamList.map((e) => (
              <button key={e.id} type="button" className="locator-chip" onClick={() => onJumpChapter?.(e.from)}>
                <span>{`${CHAPTER_MAP[e.from]?.short} (${e.label})`}</span>
              </button>
            ))
          )}
        </div>

        <div className="roadmap-sum-mid mono" style={{ color: actTone }}>
          <span>{`当前：${focusedCh.num} ${focusedCh.short}`}</span>
        </div>

        <div className="roadmap-sum-group">
          <span className="roadmap-sum-k mono">下游衔接</span>
          {downstreamList.length === 0 ? (
            <span className="roadmap-sum-empty">收官章节</span>
          ) : (
            downstreamList.map((e) => (
              <button key={e.id} type="button" className="locator-chip active" onClick={() => onJumpChapter?.(e.to)}>
                <span>{`${CHAPTER_MAP[e.to]?.short} (${e.label})`}</span>
                <ArrowRight size={10} />
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export function ChapterPipelineLocator({ activeId, onJumpChapter }) {
  const ch = CHAPTER_MAP[activeId];
  const act = INFRA_ACTS.find((a) => a.id === ch?.actId);

  return (
    <div className="locator-bar" aria-label="章节快速定位">
      <span className="locator-pillar-tag mono">{act?.shortCode || 'PART 01'}</span>
      <div className="infra-locator-chips">
        {CHAPTERS.map((item) => {
          const isActive = item.id === activeId;
          const isLive = item.status === 'live';
          return (
            <button
              key={item.id}
              type="button"
              className={`locator-chip ${isActive ? 'active' : ''} ${isLive ? 'is-live' : ''}`}
              onClick={() => onJumpChapter?.(item.id)}
              title={`${item.num} · ${item.short}`}
            >
              <span className="mono">{item.id.replace('ch', '').padStart(2, '0')}</span>
            </button>
          );
        })}
      </div>
      <span className="locator-label">{ch ? `${ch.num} · ${ch.short}` : ''}</span>
    </div>
  );
}

const MINI_COLS = [
  {
    id: 'act1',
    x: 4,
    w: 70,
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.06)',
    border: 'rgba(122,179,248,0.28)',
    label: 'P1 负载',
    items: [
      { id: 'ch1', num: '01', name: '初识' },
      { id: 'ch2', num: '02', name: '架构' },
      { id: 'ch3', num: '03', name: '负载' },
    ],
    y0: 21,
    h: 23,
    gap: 6,
  },
  {
    id: 'act2',
    x: 85,
    w: 70,
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.06)',
    border: 'rgba(234,179,84,0.28)',
    label: 'P2 硬件',
    items: [
      { id: 'ch4', num: '04', name: '芯片' },
      { id: 'ch5', num: '05', name: '算子' },
      { id: 'ch6', num: '06', name: '超节点' },
      { id: 'ch7', num: '07', name: '网络' },
    ],
    y0: 21,
    h: 17,
    gap: 4.3,
  },
  {
    id: 'act3',
    x: 166,
    w: 70,
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.06)',
    border: 'rgba(82,209,160,0.28)',
    label: 'P3 训推',
    items: [
      { id: 'ch8', num: '08', name: '推理' },
      { id: 'ch9', num: '09', name: '分布' },
      { id: 'ch10', num: '10', name: '训练' },
      { id: 'ch11', num: '11', name: '调度' },
      { id: 'ch12', num: '12', name: '端云' },
    ],
    y0: 21,
    h: 13.6,
    gap: 3.2,
  },
];

/**
 * Compact Scheme-C mini 12-chapter roadmap engineered for the sticky desktop sidebar.
 * Highlights current chapter and completed dots; clicking opens full GlobalPipelineMap modal.
 */
export function MiniInfraMap({ activeChId, completed, onOpenModal }) {
  const uid = useId().replace(/:/g, '');
  const mArr = `mim-arr-${uid}`;
  const activeCh = CHAPTER_MAP[activeChId] || CHAPTERS[0];

  return (
    <button
      type="button"
      className="mini-map-card"
      onClick={onOpenModal}
      aria-label="展开 12 章全景地图"
      title="点击放大查看完整 12 章因果知识地图"
    >
      <div className="mini-map-head">
        <span className="mini-map-title">
          <Map size={12} />
          <span>12 章全景</span>
        </span>
        <span className="mini-map-zoom mono">
          <Maximize2 size={10} />
          <span>放大</span>
        </span>
      </div>

      <svg viewBox="0 0 240 118" className="mini-map-svg" aria-hidden="true">
        <defs>
          <marker id={mArr} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0,0.5 L5.5,3 L0,5.5 z" fill="rgba(255,255,255,0.42)" />
          </marker>
        </defs>

        {/* Cross-act connectors */}
        <line x1="74" y1="60" x2="84" y2="60" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" markerEnd={`url(#${mArr})`} />
        <line x1="155" y1="60" x2="165" y2="60" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" markerEnd={`url(#${mArr})`} />

        {MINI_COLS.map((col) => (
          <g key={col.id}>
            <rect
              x={col.x}
              y="4"
              width={col.w}
              height="104"
              rx="4"
              fill={col.bg}
              stroke={col.border}
              strokeWidth="0.8"
            />
            <text
              x={col.x + col.w / 2}
              y="14.5"
              textAnchor="middle"
              fontSize="7.4"
              fontWeight="700"
              fontFamily="var(--mono)"
              fill={col.tone}
            >
              {col.label}
            </text>

            {col.items.map((item, idx) => {
              const isActive = item.id === activeChId;
              const isDone = Boolean(completed?.[item.id]);
              const ry = col.y0 + idx * (col.h + col.gap);
              const cy = ry + col.h / 2 + 2.6;
              return (
                <g key={item.id}>
                  <rect
                    x={col.x + 4}
                    y={ry}
                    width={col.w - 8}
                    height={col.h}
                    rx="2.5"
                    fill={isActive ? '#2b1816' : '#131317'}
                    stroke={isActive ? '#d4735e' : isDone ? 'rgba(99,212,140,0.45)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth={isActive ? 1.6 : 0.8}
                  />
                  <text
                    x={col.x + 8}
                    y={cy}
                    fontSize={col.h < 15 ? '6.9' : '7.4'}
                    fontFamily="var(--mono)"
                    fontWeight={isActive ? '700' : '600'}
                    fill={isActive ? '#d4735e' : col.tone}
                  >
                    {item.num}
                  </text>
                  <text
                    x={col.x + 21}
                    y={cy}
                    fontSize={col.h < 15 ? '7.0' : '7.6'}
                    fontWeight={isActive ? '700' : '500'}
                    fill={isActive ? '#f2efe9' : '#c9c6be'}
                  >
                    {item.name}
                  </text>
                  {isDone && (
                    <circle
                      cx={col.x + col.w - 8.5}
                      cy={ry + col.h / 2}
                      r="2.1"
                      fill="#63d48c"
                    />
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>

      <div className="mini-map-caption">
        <span className="mini-map-dot" aria-hidden="true" />
        <span className="mini-map-caption-text">{`当前：${activeCh.num} · ${activeCh.short}`}</span>
      </div>
    </button>
  );
}
