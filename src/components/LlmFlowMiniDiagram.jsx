import { useId } from 'react';

/**
 * Self-contained compact LLM end-to-end pipeline SVG ported from llm-explainer Ch7.
 * When interactive=true (default, used in Ch1 Step 2), clicking any module selects
 * the corresponding hardware microstep (0..6).
 * When interactive=false & compactBottom=true (used inside expanded SystemModelAnchor),
 * it renders as a slim synchronized upper algorithm track above the 7-stage hardware SVG.
 */
export default function LlmFlowMiniDiagram({
  activeNodes = [],
  flowPrimary = '',
  flowExtra = [],
  flowLabel = '',
  flowInputText = '“真”',
  flowOutputToken = '“好”',
  onSelectSubstep,
  interactive = true,
  compactBottom = false,
}) {
  const uid = useId().replace(/:/g, '');
  const mArrow = `llm-arr-${uid}`;
  const mTeal = `llm-teal-${uid}`;
  const mBlue = `llm-blue-${uid}`;
  const mAmber = `llm-amber-${uid}`;

  const isHit = (nodeId) => flowPrimary === nodeId || flowExtra.includes(nodeId);
  const isActive = (nodeId) => activeNodes.includes(nodeId);

  const nodeStyle = (nodeId, baseFill, activeFill, baseStroke, activeStroke) => {
    const active = isActive(nodeId) || isHit(nodeId);
    return {
      fill: active ? activeFill : '#111113',
      stroke: active ? activeStroke : '#26262b',
      strokeWidth: isHit(nodeId) ? 2.8 : active ? 2.4 : 1.3,
      transition: 'all 0.22s ease',
    };
  };

  const nodeClass = (nodeId) =>
    `pipeline-node ${isHit(nodeId) ? 'is-executing' : ''} ${
      isActive(nodeId) ? 'is-active' : 'is-dimmed'
    } ${interactive ? '' : 'is-static'}`;

  const blockActive = ['rmsnorm', 'attention', 'residual', 'kvcache', 'ffn'].some((id) =>
    activeNodes.includes(id),
  );

  const bindStep = (idx) => {
    if (!interactive) return {};
    return {
      role: 'button',
      tabIndex: 0,
      onClick: () => onSelectSubstep?.(idx),
      onKeyDown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectSubstep?.(idx);
        }
      },
    };
  };

  const viewBox = compactBottom ? '0 0 1000 296' : '0 0 1000 370';

  return (
    <div className={`global-pipeline-wrap compact${compactBottom ? ' is-anchor-track' : ''}`}>
      {flowLabel && (
        <div className="global-pipeline-header">
          <span className="flow-status-pill" aria-live="polite">
            <span className="flow-pulse-dot" aria-hidden="true" />
            <span>{flowLabel}</span>
          </span>
          <span className="mono" style={{ fontSize: 10.5, color: 'var(--ink-subtle)' }}>
            {interactive ? '点击算法模块可切换对应微步' : '上轨 · LLM 算法流（与下方硬件 1:1 联动）'}
          </span>
        </div>
      )}

      <div className="global-pipeline-scroll">
        <svg
          viewBox={viewBox}
          className="global-pipeline-svg is-compact"
          role="img"
          aria-label="大模型推理算法流程图（与下方计算机硬件架构 1:1 同步）"
        >
          <defs>
            <marker id={mArrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#7a7873" />
            </marker>
            <marker id={mTeal} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#4fd1c5" />
            </marker>
            <marker id={mBlue} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#7ab3f8" />
            </marker>
            <marker id={mAmber} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#eab354" />
            </marker>
          </defs>

          {/* Band 1: Autoregressive loop */}
          <text x="500" y="20" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#4fd1c5">
            自回归循环：每生成 1 个新词，拼回输入末尾继续猜下 1 个词
          </text>
          <path
            d="M 949 136 L 949 54 Q 949 46 941 46 L 194 46 Q 186 46 186 54 L 186 102"
            fill="none"
            stroke="#4fd1c5"
            strokeWidth={isHit('decode_loop') ? 2.6 : 1.7}
            strokeDasharray="6 4"
            className={isHit('decode_loop') ? 'sys-flow-line' : ''}
            markerEnd={`url(#${mTeal})`}
          />
          <g className={nodeClass('decode_loop')} {...bindStep(6)}>
            <rect
              x="457"
              y="32"
              width="220"
              height="28"
              rx="14"
              style={nodeStyle('decode_loop', '#0f2222', '#163333', '#24635f', '#4fd1c5')}
            />
            <text x="567" y="50" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#4fd1c5">
              ⑦ Decode 自回归回环
            </text>
          </g>

          {/* Input Text */}
          <g className={isHit('input') ? 'pipeline-node is-executing' : interactive ? '' : 'pipeline-node is-static'} {...bindStep(1)}>
            <rect
              x="14"
              y="124"
              width="80"
              height="72"
              rx="10"
              fill={isHit('input') ? '#222226' : '#17171a'}
              stroke={isHit('input') ? '#f2efe9' : '#2d2d33'}
              strokeWidth={isHit('input') ? 2.6 : 1.4}
              style={{ transition: 'all 0.22s ease' }}
            />
            <text x="54" y="148" textAnchor="middle" fontSize="12" fontWeight="700" fill="#f2efe9">原始文本</text>
            <text x="54" y="167" textAnchor="middle" fontSize="11" fill="#a19f9a">{flowInputText}</text>
            <text x="54" y="184" textAnchor="middle" fontSize="10" fill="#7a7873">用户提问</text>
          </g>

          <line x1="94" y1="160" x2="112" y2="160" stroke={isHit('tokenize') ? '#7ab3f8' : '#7a7873'} strokeWidth={isHit('tokenize') ? 2.2 : 1.5} markerEnd={`url(#${mArrow})`} />

          {/* Tokenize */}
          <g className={nodeClass('tokenize')} {...bindStep(1)}>
            <rect
              x="116"
              y="106"
              width="140"
              height="108"
              rx="12"
              style={nodeStyle('tokenize', '#131c2b', '#1b2940', '#355582', '#7ab3f8')}
            />
            <text x="186" y="131" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#7ab3f8">② 分词 &amp; 词向量</text>
            <text x="186" y="151" textAnchor="middle" fontSize="11" fill="#a19f9a">Token → ID → 查表</text>
            <text x="186" y="169" textAnchor="middle" fontSize="11" fill="#a19f9a">+ 位置编码</text>
            <text x="186" y="194" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7ab3f8">矩阵 X: [1, d]</text>
          </g>

          <line x1="256" y1="166" x2="300" y2="166" stroke={isHit('rmsnorm') ? '#7ab3f8' : '#7a7873'} strokeWidth={isHit('rmsnorm') ? 2.2 : 1.5} markerEnd={`url(#${mArrow})`} />

          {/* Transformer Block */}
          <rect
            x="282"
            y="76"
            width="490"
            height="186"
            rx="14"
            fill="#121214"
            fillOpacity="0.88"
            stroke={blockActive ? '#b497f8' : '#2d2d33'}
            strokeWidth={blockActive ? 1.8 : 1.4}
            strokeDasharray="6 4"
          />
          <text x="296" y="95" fontSize="11.5" fontWeight="700" fill="#a19f9a">
            Transformer Block × N 层堆叠（核心搬运与计算模块）
          </text>

          {/* Residual 1 */}
          <g className={nodeClass('residual')}>
            <path d="M 294 166 L 294 118 L 558 118 L 558 150" fill="none" stroke="#7ab3f8" strokeWidth="1.4" strokeDasharray="4 3" markerEnd={`url(#${mBlue})`} />
            <rect x="392" y="109" width="68" height="18" rx="9" style={nodeStyle('residual', '#121214', '#131c2b', '#355582', '#7ab3f8')} />
            <text x="426" y="121" textAnchor="middle" fontSize="10" fontWeight="700" fill="#7ab3f8">残差 (+x)</text>
          </g>

          {/* RMSNorm */}
          <g className={nodeClass('rmsnorm')} {...bindStep(2)}>
            <rect x="304" y="140" width="78" height="52" rx="9" style={nodeStyle('rmsnorm', '#17171a', '#1b2940', '#2d2d33', '#7ab3f8')} />
            <text x="343" y="162" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#f2efe9">RMSNorm</text>
            <text x="343" y="179" textAnchor="middle" fontSize="10" fill="#7a7873">+ QKV</text>
          </g>

          <line x1="382" y1="166" x2="396" y2="166" stroke={isHit('attention') ? '#b497f8' : '#7a7873'} strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />

          {/* Self-Attention */}
          <g className={nodeClass('attention')} {...bindStep(3)}>
            <rect x="400" y="134" width="132" height="64" rx="10" style={nodeStyle('attention', '#1b1629', '#271f3d', '#533e85', '#b497f8')} />
            <text x="466" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b497f8">Self-Attention</text>
            <text x="466" y="172" textAnchor="middle" fontSize="10.5" fill="#a796cf">Q·Kᵀ/√d → Mask</text>
            <text x="466" y="188" textAnchor="middle" fontSize="10" fill="#b497f8">Softmax · V</text>
          </g>

          <line x1="466" y1="201" x2="466" y2="215" stroke="#4fd1c5" strokeWidth={isHit('kvcache') ? 2.4 : 1.5} markerStart={`url(#${mTeal})`} markerEnd={`url(#${mTeal})`} />

          {/* KV Cache */}
          <g className={nodeClass('kvcache')} {...bindStep(3)}>
            <rect x="388" y="218" width="156" height="36" rx="9" style={nodeStyle('kvcache', '#0f2222', '#163333', '#24635f', '#4fd1c5')} />
            <text x="466" y="234" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#4fd1c5">KV Cache 历史缓存</text>
            <text x="466" y="248" textAnchor="middle" fontSize="10" fill="#7dbdb6">读历史 K/V + 追加 1 槽</text>
          </g>

          <line x1="532" y1="166" x2="543" y2="166" stroke="#7a7873" strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />
          <g className={nodeClass('residual')}>
            <circle cx="558" cy="166" r="12" style={nodeStyle('residual', '#131c2b', '#1b2940', '#355582', '#7ab3f8')} />
            <text x="558" y="171" textAnchor="middle" fontSize="14" fontWeight="800" fill="#7ab3f8">+</text>
          </g>
          <line x1="570" y1="166" x2="586" y2="166" stroke={isHit('ffn') ? '#eab354' : '#7a7873'} strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />

          {/* Residual 2 */}
          <g className={nodeClass('residual')}>
            <path d="M 580 166 L 580 118 L 742 118 L 742 150" fill="none" stroke="#eab354" strokeWidth="1.4" strokeDasharray="4 3" markerEnd={`url(#${mAmber})`} />
            <rect x="627" y="109" width="68" height="18" rx="9" style={nodeStyle('residual', '#121214', '#211b10', '#6e5222', '#eab354')} />
            <text x="661" y="121" textAnchor="middle" fontSize="10" fontWeight="700" fill="#eab354">残差 (+x)</text>
          </g>

          {/* FFN */}
          <g className={nodeClass('ffn')} {...bindStep(4)}>
            <rect x="590" y="134" width="124" height="64" rx="10" style={nodeStyle('ffn', '#211b10', '#2e2413', '#6e5222', '#eab354')} />
            <text x="652" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#eab354">⑤ FFN 前馈层</text>
            <text x="652" y="172" textAnchor="middle" fontSize="10.5" fill="#c9a566">占权重约 2/3</text>
            <text x="652" y="188" textAnchor="middle" fontSize="10" fill="#d4735e">最大带宽墙!</text>
          </g>

          <line x1="714" y1="166" x2="726" y2="166" stroke="#7a7873" strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />
          <g className={nodeClass('residual')}>
            <circle cx="742" cy="166" r="12" style={nodeStyle('residual', '#211b10', '#2e2413', '#6e5222', '#eab354')} />
            <text x="742" y="171" textAnchor="middle" fontSize="14" fontWeight="800" fill="#eab354">+</text>
          </g>

          <text x="656" y="234" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#7a7873">重复堆叠 32 ~ 80 层</text>
          <text x="656" y="249" textAnchor="middle" fontSize="10" fill="#7a7873">每层都得从显存搬一遍权重</text>

          <line x1="754" y1="166" x2="786" y2="166" stroke={isHit('lmhead') ? '#d4735e' : '#7a7873'} strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />

          {/* LM Head */}
          <g className={nodeClass('lmhead')} {...bindStep(5)}>
            <rect x="790" y="120" width="106" height="92" rx="11" style={nodeStyle('lmhead', '#261614', '#361d19', '#7a3f34', '#d4735e')} />
            <text x="843" y="144" textAnchor="middle" fontSize="12" fontWeight="700" fill="#d4735e">⑥ LM Head</text>
            <text x="843" y="163" textAnchor="middle" fontSize="11" fill="#c98c7e">词表打分</text>
            <text x="843" y="181" textAnchor="middle" fontSize="10.5" fill="#c98c7e">Logits → 概率</text>
            <text x="843" y="199" textAnchor="middle" fontSize="10" fontWeight="700" fill="#d4735e">选出 1 个词</text>
          </g>

          <line x1="896" y1="166" x2="908" y2="166" stroke={isHit('output') ? '#63d48c' : '#7a7873'} strokeWidth="1.5" markerEnd={`url(#${mArrow})`} />

          {/* Output */}
          <g className={isHit('output') ? 'pipeline-node is-executing' : interactive ? '' : 'pipeline-node is-static'} {...bindStep(5)}>
            <rect
              x="912"
              y="136"
              width="74"
              height="60"
              rx="12"
              fill={isHit('output') ? '#173322' : '#102217'}
              stroke="#63d48c"
              strokeWidth={isHit('output') ? 2.6 : 1.6}
            />
            <text x="949" y="160" textAnchor="middle" fontSize="11" fontWeight="700" fill="#63d48c">
              {flowOutputToken === '<EOS>?' ? '停止信号' : '输出新词'}
            </text>
            <text x="949" y="182" textAnchor="middle" fontSize={flowOutputToken.length > 3 ? 11.5 : 14} fontWeight="800" fill="#89c29e">
              {flowOutputToken}
            </text>
          </g>

          {compactBottom ? (
            <g className={nodeClass('foundation')}>
              <rect
                x="14"
                y="268"
                width="972"
                height="24"
                rx="10"
                style={nodeStyle('foundation', '#211b10', '#2e2413', '#6e5222', '#eab354')}
              />
              <text
                x="500"
                y="284"
                textAnchor="middle"
                fontSize="10.8"
                fontWeight="700"
                fill={isActive('foundation') || isHit('foundation') ? '#eab354' : '#8c8a85'}
              >
                权重 / 优化器状态 / 路由表底座（W · 参数常驻或分级存储，流经下方硬件执行）
              </text>
            </g>
          ) : (
            <>
              {/* Bottom supply arrows + foundation strip */}
              <line x1="340" y1="294" x2="340" y2="266" stroke="#eab354" strokeWidth="1.5" strokeDasharray="4 3" markerEnd={`url(#${mAmber})`} />
              <line x1="660" y1="294" x2="660" y2="266" stroke="#63d48c" strokeWidth="1.5" strokeDasharray="4 3" markerEnd={`url(#${mArrow})`} />
              <rect x="426" y="269" width="148" height="20" rx="10" fill="#121214" stroke="#2d2d33" />
              <text x="500" y="283" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#c9a566">
                提供全部冻结权重 W
              </text>

              <g className={nodeClass('foundation')} {...bindStep(0)}>
                <rect x="14" y="294" width="472" height="64" rx="12" style={nodeStyle('foundation', '#211b10', '#2e2413', '#6e5222', '#eab354')} />
                <text x="250" y="318" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#eab354">
                  ① 权重从哪来：启动时一次性装入 GPU 显存（HBM）
                </text>
                <text x="250" y="341" textAnchor="middle" fontSize="11" fill="#c9a566">
                  SSD 硬盘 → CPU 内存 → PCIe → 显存常驻（只做 1 次）
                </text>
              </g>

              <g className={nodeClass('foundation')}>
                <rect x="514" y="294" width="472" height="64" rx="12" style={nodeStyle('foundation', '#102217', '#173322', '#28633e', '#63d48c')} />
                <text x="750" y="318" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#63d48c">
                  核心矛盾：权重只读不改，但每吐 1 词都要重搬一遍
                </text>
                <text x="750" y="341" textAnchor="middle" fontSize="11" fill="#89c29e">
                  下面这张硬件架构图会精确亮起“数据此刻正从哪搬到哪”
                </text>
              </g>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
