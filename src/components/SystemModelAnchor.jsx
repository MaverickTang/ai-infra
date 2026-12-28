import { useEffect, useId, useState } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import { CHAPTER_ORDER, SYSTEM_LENSES, resolveSystemLens } from '../data/systemModelData.js';

export default function SystemModelAnchor({ activeChId, stepIndex = 0, onJumpChapter }) {
  const uid = useId().replace(/:/g, '');
  const mDim = `sma-dim-${uid}`;
  const mHot = `sma-hot-${uid}`;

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
    <section
      className={`sys-anchor ${isPreviewing ? 'is-preview' : ''}`}
      style={{ '--anchor-tone': tone }}
      aria-label="贯穿全站的大模型计算机系统运行母模型"
    >
      <div className="sys-anchor-head">
        <div className="sys-anchor-title-group">
          <Layers size={13} style={{ color: tone, flexShrink: 0 }} />
          <span className="mono sys-anchor-kicker">系统母模型</span>
          <span className="sys-anchor-badge" style={{ color: tone, borderColor: `${tone}55`, background: `${tone}16` }}>
            {isPreviewing ? `对照视角：${lens.shortTag}` : lens.shortTag}
          </span>
        </div>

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
              title="回到第 1 章第 1 节查看完整 7 步动画底图"
            >
              Ch1 原图 <ArrowUpRight size={11} />
            </button>
          )}
        </div>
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

          {/* 1. Edge */}
          <g>
            <rect x="6" y="18" width="76" height="82" rx="4" style={zoneStyle('edge')} />
            <text x="44" y="47" textAnchor="middle" fontSize="10" fontWeight="600" fill={txtMain('edge')}>端侧入口</text>
            <text x="44" y="66" textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fill={txtTag('edge')}>{tags.edgeSub}</text>
            <text x="44" y="83" textAnchor="middle" fontSize="8" fill="#6c6a66">Ch3/12</text>
          </g>

          {/* WAN arrow */}
          <line x1="82" y1="59" x2="105" y2="59" {...edgeStyle('wan')} />
          <text x="94" y="51" textAnchor="middle" fontSize="7.8" fontFamily="var(--mono)" fill={hasEdge('wan') ? tone : '#6c6a66'}>WAN</text>

          {/* 2. Host */}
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

          {/* PCIe arrow */}
          <line x1="244" y1="59" x2="279" y2="59" {...edgeStyle('pcie')} />
          <text x="262" y="49" textAnchor="middle" fontSize="8" fontFamily="var(--mono)" fill={hasEdge('pcie') ? tone : '#6c6a66'}>PCIe</text>
          <text x="262" y="72" textAnchor="middle" fontSize="7.4" fontFamily="var(--mono)" fill={hasEdge('pcie') ? tone : '#6c6a66'}>{tags.pcieTag}</text>

          {/* 3. HBM */}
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

          {/* 4. Memory Bandwidth Bus */}
          <g>
            <rect
              x="442"
              y="18"
              width="78"
              height="82"
              rx="4"
              strokeDasharray="4 3"
              style={zoneStyle('bus', '#0f0f12')}
            />
            <text x="481" y="34" textAnchor="middle" fontSize="8.4" fontWeight="600" fill={txtMain('bus', tone)}>显存公路 β</text>
            <line x1="448" y1="53" x2="514" y2="53" {...edgeStyle('bus')} />
            <text x="481" y="71" textAnchor="middle" fontSize="9.4" fontFamily="var(--mono)" fontWeight="700" fill={hasZone('bus') ? '#f2efe9' : '#8c8a85'}>
              {tags.busMain}
            </text>
            <text x="481" y="88" textAnchor="middle" fontSize="8" fontFamily="var(--mono)" fill={txtTag('bus')}>
              {tags.busSub}
            </text>
          </g>

          {/* 5. GPU On-Chip */}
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

          {/* NVLink / UB */}
          <line x1="710" y1="59" x2="747" y2="59" {...edgeStyle('nvlink')} />
          <text x="728" y="49" textAnchor="middle" fontSize="7.6" fontFamily="var(--mono)" fill={hasEdge('nvlink') ? tone : '#6c6a66'}>NVL/UB</text>
          <text x="728" y="72" textAnchor="middle" fontSize="7.3" fontFamily="var(--mono)" fill={hasEdge('nvlink') ? tone : '#6c6a66'}>{tags.nvlinkTag}</text>

          {/* 6. Supernode */}
          <g>
            <rect x="750" y="18" width="84" height="82" rx="4" style={zoneStyle('supernode')} />
            <text x="792" y="47" textAnchor="middle" fontSize="9.8" fontWeight="600" fill={txtMain('supernode')}>超节点</text>
            <text x="792" y="66" textAnchor="middle" fontSize="8.3" fontFamily="var(--mono)" fill={txtTag('supernode')}>{tags.snodeTag}</text>
            <text x="792" y="83" textAnchor="middle" fontSize="8" fill="#6c6a66">Ch6/9</text>
          </g>

          {/* RDMA */}
          <line x1="834" y1="59" x2="869" y2="59" {...edgeStyle('rdma')} />
          <text x="852" y="49" textAnchor="middle" fontSize="7.6" fontFamily="var(--mono)" fill={hasEdge('rdma') ? tone : '#6c6a66'}>RDMA</text>
          <text x="852" y="72" textAnchor="middle" fontSize="7.3" fontFamily="var(--mono)" fill={hasEdge('rdma') ? tone : '#6c6a66'}>{tags.rdmaTag}</text>

          {/* 7. Cluster */}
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
    </section>
  );
}
