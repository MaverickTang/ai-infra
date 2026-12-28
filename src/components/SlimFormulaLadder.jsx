import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import MathTex from './MathTex.jsx';

export default function SlimFormulaLadder({
  stages,
  activeStage,
  gridClass = 'ch1-ladder-grid ch2-ladder-grid',
}) {
  const [expanded, setExpanded] = useState(false);
  const current = stages.find((s) => s.id === activeStage) || stages[0];

  return (
    <div
      className="ch1-ladder"
      style={expanded ? undefined : { padding: 0, border: 'none', background: 'transparent' }}
    >
      <div className="ladder-slim-bar" style={{ '--ladder-tone': current.tone }}>
        <div className="ladder-slim-left">
          <span className="mono" style={{ color: current.tone, fontWeight: 600 }}>
            {`公式 · ${current.tag} ${current.name}`}
          </span>
          <span className="ladder-slim-tex">
            <MathTex tex={current.tex} />
          </span>
          <span className="mono" style={{ color: 'var(--ink-subtle)', fontSize: '0.7rem' }}>
            {current.shape}
          </span>
        </div>
        <button
          type="button"
          className="ladder-slim-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          <span>{expanded ? '收起公式卡' : `本章 ${stages.length} 条公式`}</span>
          {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>
      </div>

      {expanded && (
        <div className={gridClass} style={{ marginTop: 8 }}>
          {stages.map((st) => {
            const isDone = st.id < activeStage;
            const isCur = st.id === activeStage;
            return (
              <div
                key={st.id}
                className="ch1-ladder-card"
                style={{
                  background: isCur ? st.bg : isDone ? '#141418' : '#0f0f11',
                  borderColor: isCur ? st.border : isDone ? 'rgba(99,212,140,0.3)' : 'rgba(255,255,255,0.08)',
                  opacity: !isCur && !isDone ? 0.6 : 1,
                }}
              >
                <div className="ch1-ladder-card-top mono">
                  <span style={{ color: isCur ? st.tone : isDone ? '#63d48c' : 'var(--ink-subtle)', fontWeight: isCur ? 700 : 500 }}>
                    {`${st.tag} · ${st.name}`}
                  </span>
                  <span style={{ color: isCur ? st.tone : isDone ? '#63d48c' : 'var(--ink-subtle)', fontSize: '0.68rem' }}>
                    {isCur ? '当前' : isDone ? '✓' : '后续'}
                  </span>
                </div>
                <div className="formula-ladder-tex" style={{ color: isCur ? '#f2efe9' : 'var(--ink-muted)' }}>
                  <MathTex tex={st.tex} />
                </div>
                <div className="mono ch1-ladder-shape">{st.shape}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
