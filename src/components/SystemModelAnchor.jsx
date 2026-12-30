import { createContext, useEffect, useId, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, Cpu, Layers, Maximize2 } from 'lucide-react';
import {
  CHAPTER_ORDER,
  HARDWARE_ZONES,
  SYSTEM_LENSES,
  resolveSystemLens,
} from '../data/systemModelData.js';
import LlmFlowMiniDiagram from './LlmFlowMiniDiagram.jsx';

export const HardwareLensContext = createContext({
  activeChId: 'ch1',
  stepIndex: 0,
  setStepIndex: () => {},
  openModal: () => {},
});

/**
 * Compact dual-track hardware GPS engineered for the sticky desktop sidebar.
 * Upper track: 4-stage software/model flow; Lower track: 2-row hardware topology.
 * Updates live on every chapter/step switch; clicking opens the full dual-map modal.
 */
export function MiniHardwareDualMap({ activeChId, stepIndex = 0, onOpenModal }) {
  const uid = useId().replace(/:/g, '');
  const mArr = `mhdm-arr-${uid}`;
  const mHot = `mhdm-hot-${uid}`;

  const lens = resolveSystemLens(activeChId, stepIndex);
  const tone = lens.tone || '#7ab3f8';
  const hasZone = (z) => lens.activeZones.includes(z);
  const hasEdge = (e) => lens.activeEdges.includes(e);
  const hasSw = (id) => (lens.llmTrack || []).includes(id);

  const zFill = (z, base = '#131317') => (hasZone(z) ? `${tone}28` : base);
  const zStroke = (z) => (hasZone(z) ? tone : 'rgba(255,255,255,0.14)');
  const zText = (z) => (hasZone(z) ? '#f2efe9' : '#7a7873');
  const eColor = (e) => (hasEdge(e) ? tone : 'rgba(255,255,255,0.2)');

  const swPositions = [
    { id: 'sched', x: 4, w: 52, label: '输入/调度' },
    { id: 'attn', x: 64, w: 52, label: 'Attn/KV' },
    { id: 'ffn', x: 124, w: 52, label: 'FFN/MoE' },
    { id: 'comm', x: 184, w: 52, label: '通信/训推' },
  ];

  return (
    <button
      type="button"
      className="mini-map-card"
      onClick={onOpenModal}
      aria-label="展开硬件全景双图放大镜"
      title="点击放大查看完整软件↔硬件全景双图"
    >
      <div className="mini-map-head">
        <span className="mini-map-title">
          <Cpu size={12} style={{ color: tone }} />
          <span>硬件全景双图</span>
          <span className="mono mini-map-ch" style={{ color: tone }}>
            {`Ch${Number(lens.num)}·${stepIndex + 1}`}
          </span>
        </span>
        <span className="mini-map-zoom mono">
          <Maximize2 size={10} />
          <span>放大</span>
        </span>
      </div>

      <svg viewBox="0 0 240 116" className="mini-map-svg" aria-hidden="true">
        <defs>
          <marker id={mArr} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0,0.5 L5.5,3 L0,5.5 z" fill="rgba(255,255,255,0.28)" />
          </marker>
          <marker id={mHot} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4.2" markerHeight="4.2" orient="auto">
            <path d="M0,0.5 L5.5,3 L0,5.5 z" fill={tone} />
          </marker>
        </defs>

        {/* Upper Software / Model Track */}
        <text x="4" y="9" fontSize="6.4" fontFamily="var(--mono)" fill="#6c6a66">软件/模型</text>
        {swPositions.map((node, idx) => {
          const on = hasSw(node.id);
          return (
            <g key={node.id}>
              <rect
                x={node.x}
                y="12"
                width={node.w}
                height="16"
                rx="3"
                fill={on ? `${tone}28` : '#111115'}
                stroke={on ? tone : 'rgba(255,255,255,0.12)'}
                strokeWidth={on ? 1.3 : 0.7}
              />
              <text
                x={node.x + node.w / 2}
                y="22.3"
                textAnchor="middle"
                fontSize="6.9"
                fontWeight={on ? '700' : '500'}
                fill={on ? '#f2efe9' : '#7a7873'}
              >
                {node.label}
              </text>
              {idx < swPositions.length - 1 && (
                <line
                  x1={node.x + node.w}
                  y1="20"
                  x2={swPositions[idx + 1].x - 1}
                  y2="20"
                  stroke={on && hasSw(swPositions[idx + 1].id) ? tone : 'rgba(255,255,255,0.2)'}
                  strokeWidth="0.9"
                  markerEnd={`url(#${on && hasSw(swPositions[idx + 1].id) ? mHot : mArr})`}
                />
              )}
            </g>
          );
        })}

        {/* Divider */}
        <line x1="4" y1="33" x2="236" y2="33" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 2" />
        <text x="4" y="42" fontSize="6.4" fontFamily="var(--mono)" fill="#6c6a66">硬件路径</text>

        {/* Row 1: Edge -> Host -> HBM -> Bus -> Chip */}
        <rect x="4" y="46" width="32" height="26" rx="3" fill={zFill('edge')} stroke={zStroke('edge')} strokeWidth={hasZone('edge') ? 1.4 : 0.8} />
        <text x="20" y="61.5" textAnchor="middle" fontSize="7.4" fontWeight={hasZone('edge') ? '700' : '500'} fill={zText('edge')}>端侧</text>

        <line x1="36" y1="59" x2="43" y2="59" stroke={eColor('wan')} strokeWidth={hasEdge('wan') ? 1.5 : 0.9} markerEnd={`url(#${hasEdge('wan') ? mHot : mArr})`} />

        <rect x="44" y="46" width="44" height="26" rx="3" fill={zFill('host')} stroke={zStroke('host')} strokeWidth={hasZone('host') ? 1.4 : 0.8} />
        <text x="66" y="57.5" textAnchor="middle" fontSize="7.2" fontWeight={hasZone('host') ? '700' : '500'} fill={zText('host')}>Host</text>
        <text x="66" y="67" textAnchor="middle" fontSize="5.8" fontFamily="var(--mono)" fill={hasZone('host') ? tone : '#5f5d59'}>SSD·RAM·CPU</text>

        <line x1="88" y1="59" x2="96" y2="59" stroke={eColor('pcie')} strokeWidth={hasEdge('pcie') ? 1.5 : 0.9} markerEnd={`url(#${hasEdge('pcie') ? mHot : mArr})`} />

        <rect x="97" y="46" width="44" height="26" rx="3" fill={zFill('hbm')} stroke={zStroke('hbm')} strokeWidth={hasZone('hbm') ? 1.4 : 0.8} />
        <text x="119" y="57.5" textAnchor="middle" fontSize="7.2" fontWeight={hasZone('hbm') ? '700' : '500'} fill={zText('hbm')}>HBM</text>
        <text x="119" y="67" textAnchor="middle" fontSize="5.9" fontFamily="var(--mono)" fill={hasZone('hbm') ? tone : '#5f5d59'}>W · KV · 激活</text>

        <line x1="141" y1="59" x2="148" y2="59" stroke={eColor('bus')} strokeWidth={hasEdge('bus') ? 1.5 : 0.9} />

        <rect
          x="148"
          y="46"
          width="36"
          height="26"
          rx="3"
          fill={zFill('bus', '#0e0e12')}
          stroke={zStroke('bus')}
          strokeWidth={hasZone('bus') ? 1.5 : 0.8}
          strokeDasharray="3 2"
        />
        <text x="166" y="57.5" textAnchor="middle" fontSize="7.0" fontWeight={hasZone('bus') ? '700' : '500'} fill={zText('bus')}>公路β</text>
        <text x="166" y="67" textAnchor="middle" fontSize="5.8" fontFamily="var(--mono)" fill={hasZone('bus') ? tone : '#5f5d59'}>带宽墙</text>

        <line x1="184" y1="59" x2="191" y2="59" stroke={eColor('sram-core')} strokeWidth={hasEdge('sram-core') ? 1.5 : 0.9} markerEnd={`url(#${hasEdge('sram-core') ? mHot : mArr})`} />

        <rect x="192" y="46" width="44" height="26" rx="3" fill={zFill('chip')} stroke={zStroke('chip')} strokeWidth={hasZone('chip') ? 1.4 : 0.8} />
        <text x="214" y="57.5" textAnchor="middle" fontSize="7.2" fontWeight={hasZone('chip') ? '700' : '500'} fill={zText('chip')}>片上</text>
        <text x="214" y="67" textAnchor="middle" fontSize="5.8" fontFamily="var(--mono)" fill={hasZone('chip') ? tone : '#5f5d59'}>SRAM · Core</text>

        {/* Connector Chip down to Row 2 Supernode */}
        <path
          d="M 214 72 L 214 79 L 82 79 L 82 85"
          fill="none"
          stroke={eColor('nvlink')}
          strokeWidth={hasEdge('nvlink') ? 1.4 : 0.85}
          markerEnd={`url(#${hasEdge('nvlink') ? mHot : mArr})`}
        />
        <text x="148" y="77.8" textAnchor="middle" fontSize="5.5" fontFamily="var(--mono)" fill={hasEdge('nvlink') ? tone : '#5f5d59'}>
          NVLink / UB 互联
        </text>

        {/* Row 2: Supernode -> RDMA -> Cluster */}
        <rect x="44" y="86" width="76" height="24" rx="3" fill={zFill('supernode')} stroke={zStroke('supernode')} strokeWidth={hasZone('supernode') ? 1.4 : 0.8} />
        <text x="82" y="100.5" textAnchor="middle" fontSize="7.3" fontWeight={hasZone('supernode') ? '700' : '500'} fill={zText('supernode')}>
          超节点 · 多卡域
        </text>

        <line x1="120" y1="98" x2="152" y2="98" stroke={eColor('rdma')} strokeWidth={hasEdge('rdma') ? 1.5 : 0.9} markerEnd={`url(#${hasEdge('rdma') ? mHot : mArr})`} />
        <text x="136" y="94.5" textAnchor="middle" fontSize="5.6" fontFamily="var(--mono)" fill={hasEdge('rdma') ? tone : '#5f5d59'}>RDMA</text>

        <rect x="154" y="86" width="82" height="24" rx="3" fill={zFill('cluster')} stroke={zStroke('cluster')} strokeWidth={hasZone('cluster') ? 1.4 : 0.8} />
        <text x="195" y="100.5" textAnchor="middle" fontSize="7.3" fontWeight={hasZone('cluster') ? '700' : '500'} fill={zText('cluster')}>
          多机集群 · 胖树
        </text>
      </svg>

      <div className="mini-map-caption">
        <span className="mini-map-dot" style={{ background: tone }} aria-hidden="true" />
        <span className="mini-map-caption-text">{lens.spotDetail || lens.shortTag}</span>
      </div>
    </button>
  );
}

export default function SystemModelAnchor({
  activeChId,
  stepIndex = 0,
  onJumpChapter,
  forceExpanded = false,
}) {
  const uid = useId().replace(/:/g, '');
  const mDim = `sma-dim-${uid}`;
  const mHot = `sma-hot-${uid}`;

  const [expanded, setExpanded] = useState(false);
  const [previewChId, setPreviewChId] = useState(null);

  useEffect(() => {
    setPreviewChId(null);
  }, [activeChId, stepIndex]);

  const activeOrderIdx = Math.max(0, CHAPTER_ORDER.indexOf(activeChId));
  const cumulativeIds = CHAPTER_ORDER.slice(0, activeOrderIdx + 1);

  const isPreviewing = Boolean(previewChId && previewChId !== activeChId);
  const lens = isPreviewing
    ? SYSTEM_LENSES[previewChId] || SYSTEM_LENSES.ch1
    : resolveSystemLens(activeChId, stepIndex);

  const isOpen = forceExpanded || expanded;
  const tone = lens.tone || '#7ab3f8';
  const tags = lens.nodeTags;
  const hasZone = (z) => lens.activeZones.includes(z);
  const hasEdge = (e) => lens.activeEdges.includes(e);

  const zoneStyle = (z, baseFill = '#121216') => {
    const active = hasZone(z);
    return {
      fill: active ? `${tone}18` : baseFill,
      stroke: active ? tone : 'rgba(255,255,255,0.14)',
      strokeWidth: active ? 1.8 : 1,
      opacity: active ? 1 : 0.42,
      transition: 'all 0.2s ease',
    };
  };

  const innerBoxStyle = (z) => {
    const active = hasZone(z);
    return {
      fill: active ? '#15151b' : '#0f0f12',
      stroke: active ? `${tone}78` : 'rgba(255,255,255,0.1)',
      strokeWidth: active ? 1.1 : 0.8,
      transition: 'all 0.2s ease',
    };
  };

  const edgeStyle = (e) => {
    const active = hasEdge(e);
    return {
      stroke: active ? tone : '#44444c',
      strokeWidth: active ? 2 : 1.1,
      className: active ? 'sys-flow-line' : '',
      markerEnd: `url(#${active ? mHot : mDim})`,
      opacity: active ? 1 : 0.45,
    };
  };

  const txtMain = (z, activeFill = '#f2efe9') => (hasZone(z) ? activeFill : '#8c8a85');
  const txtTag = (z) => (hasZone(z) ? tone : '#6c6a66');

  return (
    <HardwareLensContext.Consumer>
      {({ openModal }) => (
        <section
          className={`sys-anchor ${isPreviewing ? 'is-preview' : ''} ${isOpen ? 'is-expanded' : 'is-collapsed'}`}
          style={{ '--anchor-tone': tone }}
          aria-label="贯穿全站的软件↔硬件全景双图定位"
        >
          <div className="sys-anchor-head">
            <div className="sys-anchor-title-group">
              <Layers size={13} style={{ color: tone, flexShrink: 0 }} />
              <span className="mono sys-anchor-kicker">硬件定位</span>
              <div className="sys-zone-pills" role="list" aria-label="本节激活硬件部位">
                {HARDWARE_ZONES.map((z) => {
                  const on = hasZone(z.id);
                  return (
                    <span
                      key={z.id}
                      role="listitem"
                      className={`sys-zone-pill mono ${on ? 'is-on' : ''}`}
                      style={on ? { borderColor: tone, color: tone, background: `${tone}1a` } : undefined}
                    >
                      {on && <span className="sys-zone-dot" style={{ background: tone }} aria-hidden="true" />}
                      {z.short}
                    </span>
                  );
                })}
              </div>
              {!isOpen && (
                <span className="sys-spot-detail">{lens.spotDetail || lens.takeaway}</span>
              )}
            </div>

            {!forceExpanded && (
              <div className="sys-anchor-actions">
                <button
                  type="button"
                  className="sys-anchor-toggle mono"
                  aria-expanded={expanded}
                  onClick={() => setExpanded((v) => !v)}
                >
                  <span>{expanded ? '收起双图' : '展开双图'}</span>
                  {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
                <button
                  type="button"
                  className="sys-anchor-toggle mono"
                  onClick={() => openModal('hardware')}
                  title="居中放大查看硬件全景双图"
                >
                  <Maximize2 size={11} />
                  <span>放大</span>
                </button>
              </div>
            )}
          </div>

          {isOpen && (
            <>
              <div className="sys-anchor-subbar">
                <div className="sys-anchor-pills" role="tablist" aria-label="切换对照章节视角">
                  {cumulativeIds.map((cid) => {
                    const entry = SYSTEM_LENSES[cid];
                    const isSelected = (isPreviewing ? previewChId : activeChId) === cid;
                    const isCurrentCh = cid === activeChId;
                    return (
                      <button
                        key={cid}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        className={`sys-lens-btn mono ${isSelected ? 'active' : ''}`}
                        style={isSelected ? { borderColor: entry.tone, color: entry.tone, background: `${entry.tone}1c` } : undefined}
                        title={entry.shortTag}
                        onClick={() => setPreviewChId(isCurrentCh ? null : cid)}
                      >
                        {`${isCurrentCh && !isPreviewing ? '★ ' : ''}Ch${Number(entry.num)}`}
                      </button>
                    );
                  })}
                  {activeChId !== 'ch1' && onJumpChapter && (
                    <button
                      type="button"
                      className="sys-lens-jump mono"
                      onClick={() => onJumpChapter('ch1')}
                      title="回到第 1 章第 2 节查看完整 7 步动画底图"
                    >
                      Ch1 双图原图 <ArrowUpRight size={11} />
                    </button>
                  )}
                </div>
              </div>

              <div className="sys-dual-llm-box">
                <LlmFlowMiniDiagram
                  activeNodes={lens.llmNodes || []}
                  flowPrimary={lens.llmPrimary || ''}
                  flowLabel={lens.llmFlowLabel || lens.spotDetail || lens.shortTag}
                  interactive={false}
                  compactBottom
                />
              </div>

              <div className="sys-dual-bridge mono">
                <span className="sys-dual-bridge-arrow" style={{ color: tone }}>↓ 1:1 对应到下方计算机硬件路径</span>
                <span className="sys-dual-bridge-detail" style={{ color: tone }}>
                  {lens.spotDetail || lens.shortTag}
                </span>
              </div>

              <div className="svg-wrap wide-scroll sys-anchor-scroll">
                <svg
                  viewBox="0 0 960 112"
                  className="sys-anchor-svg"
                  role="img"
                  aria-label="大模型在计算机系统中的运行路径：端侧、主机、显存、带宽公路、片上核心、超节点与集群"
                >
                  <defs>
                    <marker id={mDim} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#52525b" />
                    </marker>
                    <marker id={mHot} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                      <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={tone} />
                    </marker>
                  </defs>

                  <g>
                    <rect x="6" y="18" width="76" height="82" rx="4" style={zoneStyle('edge')} />
                    <text x="44" y="47" textAnchor="middle" fontSize="10" fontWeight="600" fill={txtMain('edge')}>端侧入口</text>
                    <text x="44" y="66" textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fill={txtTag('edge')}>{tags.edgeSub}</text>
                    <text x="44" y="83" textAnchor="middle" fontSize="8" fill="#6c6a66">Ch3/12</text>
                  </g>

                  <line x1="82" y1="59" x2="105" y2="59" {...edgeStyle('wan')} />
                  <text x="94" y="51" textAnchor="middle" fontSize="7.8" fontFamily="var(--mono)" fill={hasEdge('wan') ? tone : '#6c6a66'}>WAN</text>

                  <g>
                    <rect x="108" y="8" width="136" height="100" rx="4" style={zoneStyle('host')} />
                    <text x="176" y="21" textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fontWeight="600" fill={txtMain('host', '#d4d1c9')}>HOST 主机</text>

                    <rect x="114" y="27" width="124" height="22" rx="2" style={innerBoxStyle('host')} />
                    <text x="120" y="41" fontSize="8.8" fill={txtMain('host')}>SSD</text>
                    <text x="232" y="41" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('host')}>{tags.ssdTag}</text>

                    <rect x="114" y="53" width="124" height="22" rx="2" style={innerBoxStyle('host')} />
                    <text x="120" y="67" fontSize="8.8" fill={txtMain('host')}>RAM</text>
                    <text x="232" y="67" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('host')}>{tags.ramTag}</text>

                    <rect x="114" y="79" width="124" height="22" rx="2" style={innerBoxStyle('host')} />
                    <text x="120" y="93" fontSize="8.8" fill={txtMain('host')}>CPU</text>
                    <text x="232" y="93" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('host')}>{tags.cpuTag}</text>
                  </g>

                  <line x1="244" y1="59" x2="279" y2="59" {...edgeStyle('pcie')} />
                  <text x="262" y="49" textAnchor="middle" fontSize="8" fontFamily="var(--mono)" fill={hasEdge('pcie') ? tone : '#6c6a66'}>PCIe</text>
                  <text x="262" y="72" textAnchor="middle" fontSize="7.4" fontFamily="var(--mono)" fill={hasEdge('pcie') ? tone : '#6c6a66'}>{tags.pcieTag}</text>

                  <g>
                    <rect x="282" y="8" width="154" height="100" rx="4" style={zoneStyle('hbm')} />
                    <text x="359" y="21" textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fontWeight="600" fill={txtMain('hbm', '#d4d1c9')}>GPU 显存 (HBM)</text>

                    <rect x="288" y="27" width="142" height="22" rx="2" style={innerBoxStyle('hbm')} />
                    <text x="294" y="41" fontSize="8.8" fill={txtMain('hbm')}>权重 W</text>
                    <text x="424" y="41" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('hbm')}>{tags.wTag}</text>

                    <rect x="288" y="53" width="142" height="22" rx="2" style={innerBoxStyle('hbm')} />
                    <text x="294" y="67" fontSize="8.8" fill={txtMain('hbm')}>KV 缓存</text>
                    <text x="424" y="67" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('hbm')}>{tags.kvTag}</text>

                    <rect x="288" y="79" width="142" height="22" rx="2" style={innerBoxStyle('hbm')} />
                    <text x="294" y="93" fontSize="8.8" fill={txtMain('hbm')}>激活/状态</text>
                    <text x="424" y="93" textAnchor="end" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('hbm')}>{tags.actTag}</text>
                  </g>

                  <g>
                    <rect x="442" y="18" width="78" height="82" rx="4" strokeDasharray="4 3" style={zoneStyle('bus', '#0f0f12')} />
                    <text x="481" y="34" textAnchor="middle" fontSize="8.4" fontWeight="600" fill={txtMain('bus', tone)}>显存公路 β</text>
                    <line x1="448" y1="53" x2="514" y2="53" {...edgeStyle('bus')} />
                    <text x="481" y="71" textAnchor="middle" fontSize="9.4" fontFamily="var(--mono)" fontWeight="700" fill={hasZone('bus') ? '#f2efe9' : '#8c8a85'}>
                      {tags.busMain}
                    </text>
                    <text x="481" y="88" textAnchor="middle" fontSize="8" fontFamily="var(--mono)" fill={txtTag('bus')}>
                      {tags.busSub}
                    </text>
                  </g>

                  <g>
                    <rect x="526" y="8" width="184" height="100" rx="4" style={zoneStyle('chip')} />
                    <text x="618" y="21" textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fontWeight="600" fill={txtMain('chip', '#d4d1c9')}>GPU 芯片内部（片上）</text>

                    <rect x="533" y="29" width="76" height="70" rx="3" style={innerBoxStyle('chip')} />
                    <text x="571" y="47" textAnchor="middle" fontSize="8.8" fontWeight="600" fill={txtMain('chip')}>L2 / SRAM</text>
                    <text x="571" y="66" textAnchor="middle" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('chip')}>{tags.sramTag1}</text>
                    <text x="571" y="83" textAnchor="middle" fontSize="7.8" fill="#8c8a85">{tags.sramTag2}</text>

                    <line x1="609" y1="64" x2="625" y2="64" {...edgeStyle('sram-core')} />

                    <rect x="627" y="29" width="76" height="70" rx="3" style={innerBoxStyle('chip')} />
                    <text x="665" y="47" textAnchor="middle" fontSize="8.8" fontWeight="600" fill={txtMain('chip')}>SM / Core</text>
                    <text x="665" y="66" textAnchor="middle" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('chip')}>{tags.coreTag1}</text>
                    <text x="665" y="83" textAnchor="middle" fontSize="7.8" fontFamily="var(--mono)" fill="#a19f9a">{tags.coreTag2}</text>
                  </g>

                  <line x1="710" y1="59" x2="747" y2="59" {...edgeStyle('nvlink')} />
                  <text x="728" y="49" textAnchor="middle" fontSize="7.6" fontFamily="var(--mono)" fill={hasEdge('nvlink') ? tone : '#6c6a66'}>NVL/UB</text>
                  <text x="728" y="72" textAnchor="middle" fontSize="7.3" fontFamily="var(--mono)" fill={hasEdge('nvlink') ? tone : '#6c6a66'}>{tags.nvlinkTag}</text>

                  <g>
                    <rect x="750" y="18" width="84" height="82" rx="4" style={zoneStyle('supernode')} />
                    <text x="792" y="47" textAnchor="middle" fontSize="9.8" fontWeight="600" fill={txtMain('supernode')}>超节点</text>
                    <text x="792" y="66" textAnchor="middle" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('supernode')}>{tags.snodeTag}</text>
                    <text x="792" y="83" textAnchor="middle" fontSize="8" fill="#6c6a66">Ch6/9</text>
                  </g>

                  <line x1="834" y1="59" x2="869" y2="59" {...edgeStyle('rdma')} />
                  <text x="852" y="49" textAnchor="middle" fontSize="7.6" fontFamily="var(--mono)" fill={hasEdge('rdma') ? tone : '#6c6a66'}>RDMA</text>
                  <text x="852" y="72" textAnchor="middle" fontSize="7.3" fontFamily="var(--mono)" fill={hasEdge('rdma') ? tone : '#6c6a66'}>{tags.rdmaTag}</text>

                  <g>
                    <rect x="872" y="18" width="82" height="82" rx="4" style={zoneStyle('cluster')} />
                    <text x="913" y="47" textAnchor="middle" fontSize="9.8" fontWeight="600" fill={txtMain('cluster')}>多机集群</text>
                    <text x="913" y="66" textAnchor="middle" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('cluster')}>{tags.clusterTag}</text>
                    <text x="913" y="83" textAnchor="middle" fontSize="8" fill="#6c6a66">Ch7/10</text>
                  </g>
                </svg>
              </div>

              <div className="sys-anchor-foot">
                <span>{lens.takeaway}</span>
              </div>
            </>
          )}
        </section>
      )}
    </HardwareLensContext.Consumer>
  );
}
