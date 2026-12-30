import { useContext, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import SystemModelAnchor, { HardwareLensContext } from './SystemModelAnchor.jsx';

/**
 * Slim single-row step navigator with golden reading order:
 * 1) Unified step pills (auto-centered on mobile) + compact Prev/Next buttons
 * 2) Default-collapsed 1-line SystemModelAnchor hardware lens
 * 3) Top takeaway conclusion + optional shape badges
 * 4) Optional reading guide right above the interactive stage canvas
 */
export default function StepControls({
  steps,
  stepIndex,
  onStepChange,
  shapes = [],
  locatorId,
  onJumpChapter,
  onStepVisited,
  children,
}) {
  const pillsRef = useRef(null);
  const visitedRef = useRef(false);
  const { setStepIndex } = useContext(HardwareLensContext);

  useEffect(() => {
    setStepIndex(stepIndex);
  }, [stepIndex, setStepIndex]);

  useEffect(() => {
    visitedRef.current = false;
  }, [locatorId]);

  useEffect(() => {
    if (stepIndex >= steps.length - 1 && !visitedRef.current) {
      visitedRef.current = true;
      onStepVisited?.();
    }
  }, [stepIndex, steps.length, onStepVisited]);

  useEffect(() => {
    const activeEl = pillsRef.current?.querySelector('.step-pill.active');
    if (activeEl && pillsRef.current.scrollWidth > pillsRef.current.clientWidth) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [stepIndex]);

  const current = steps[stepIndex] || steps[0];
  const goPrev = () => onStepChange(Math.max(0, stepIndex - 1));
  const goNext = () => onStepChange(Math.min(steps.length - 1, stepIndex + 1));

  return (
    <div className="step-shell">
      <div className="step-nav-bar">
        <div className="step-pills" ref={pillsRef} role="tablist" aria-label="本章小节切换">
          {steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              className={`step-pill ${idx === stepIndex ? 'active' : idx < stepIndex ? 'visited' : ''}`}
              onClick={() => onStepChange(idx)}
            >
              <span className="mono">{idx + 1}.</span>
              <span>{s.short || s.title}</span>
            </button>
          ))}
        </div>

        <div className="step-nav-actions">
          <span className="mono step-counter">
            {stepIndex + 1} / {steps.length}
          </span>
          <button
            type="button"
            className="step-arrow-btn"
            onClick={goPrev}
            disabled={stepIndex === 0}
            aria-label="上一节"
          >
            <ChevronLeft size={14} />
            <span>上一节</span>
          </button>
          <button
            type="button"
            className="step-arrow-btn is-next"
            onClick={goNext}
            disabled={stepIndex === steps.length - 1}
            aria-label="下一节"
          >
            <span>下一节</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {locatorId && (
        <SystemModelAnchor
          activeChId={locatorId}
          stepIndex={stepIndex}
          onJumpChapter={onJumpChapter}
        />
      )}

      <div className="step-explain">
        <div className="step-explain-text">
          {current.takeaway ? (
            <>
              <div className="step-takeaway-line">
                <span className="step-takeaway-label mono">核心结论</span>
                <strong className="step-takeaway-text">{current.takeaway}</strong>
              </div>
              {current.desc && <p className="step-explain-desc">{current.desc}</p>}
            </>
          ) : (
            <>
              <h4 className="step-explain-title">{current.title}</h4>
              {current.desc && <p className="step-explain-desc">{current.desc}</p>}
            </>
          )}
        </div>
        {shapes.length > 0 && (
          <div className="shape-ribbon" aria-label="当前关键指标">
            {shapes.map((item) => (
              <span key={item.label} className={`shape-badge ${item.tone || ''}`}>
                {item.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="stage-canvas">
        {current.guide && (
          <div className="read-guide-bar">
            <Eye size={13} className="read-guide-icon" aria-hidden="true" />
            <span>
              <strong>怎么看：</strong>
              {current.guide}
            </span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
