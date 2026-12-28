import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookMarked, CheckCircle2, ExternalLink, Map } from 'lucide-react';
import { CHAPTERS, CHAPTER_MAP, HERO_CONTENT, INFRA_ACTS, SITE_META } from './data/siteContent.js';
import { GlobalPipelineMap } from './components/PipelineMap.jsx';
import ChapterQuiz from './components/ChapterQuiz.jsx';
import GlossaryModal from './components/GlossaryModal.jsx';
import UpcomingChapterCard from './components/UpcomingChapterCard.jsx';
import Ch1IntroStage from './components/stages/Ch1IntroStage.jsx';
import Ch2ArchStage from './components/stages/Ch2ArchStage.jsx';
import Ch3WorkloadStage from './components/stages/Ch3WorkloadStage.jsx';
import Ch4AcceleratorStage from './components/stages/Ch4AcceleratorStage.jsx';
import Ch5KernelStage from './components/stages/Ch5KernelStage.jsx';
import Ch6SupernodeStage from './components/stages/Ch6SupernodeStage.jsx';
import Ch7NetworkStage from './components/stages/Ch7NetworkStage.jsx';
import Ch8InferenceOptStage from './components/stages/Ch8InferenceOptStage.jsx';
import Ch9DistInfStage from './components/stages/Ch9DistInfStage.jsx';
import Ch10TrainingStage from './components/stages/Ch10TrainingStage.jsx';
import Ch11SchedEnvStage from './components/stages/Ch11SchedEnvStage.jsx';
import Ch12EdgeCloudStage from './components/stages/Ch12EdgeCloudStage.jsx';

const COMPLETED_STORAGE_KEY = 'ai-infra-completed-v1';

function readCompleted() {
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function readInitialChapter() {
  try {
    const hash = window.location.hash.replace('#', '');
    if (hash && CHAPTER_MAP[hash]) return hash;
  } catch {
    // ignore
  }
  return 'ch1';
}

export default function App() {
  const [completed, setCompleted] = useState(readCompleted);
  const [activeChId, setActiveChId] = useState(readInitialChapter);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // ignore storage quota errors
    }
  }, [completed]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && CHAPTER_MAP[hash]) setActiveChId(hash);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleDone = useCallback((id) => {
    setCompleted((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  }, []);

  const markVisited = useCallback((id) => {
    setCompleted((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const jumpToChapter = useCallback((id) => {
    if (!CHAPTER_MAP[id]) return;
    setActiveChId(id);
    try {
      window.history.replaceState(null, '', `#${id}`);
    } catch {
      // ignore
    }
    requestAnimationFrame(() => {
      const el = document.getElementById('chapter-focus-anchor');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const activeIdx = CHAPTERS.findIndex((c) => c.id === activeChId);
  const activeCh = CHAPTERS[activeIdx] || CHAPTERS[0];
  const prevCh = activeIdx > 0 ? CHAPTERS[activeIdx - 1] : null;
  const nextCh = activeIdx < CHAPTERS.length - 1 ? CHAPTERS[activeIdx + 1] : null;

  const liveCount = CHAPTERS.filter((c) => c.status === 'live').length;
  const doneCount = CHAPTERS.filter((c) => Boolean(completed[c.id])).length;
  const progressPct = Math.round((doneCount / CHAPTERS.length) * 100);
  const isDone = Boolean(completed[activeCh.id]);

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-inner">
          <a href={SITE_META.homeUrl} className="brand-link">
            <span className="brand-name">{SITE_META.brand}</span>
            <span className="brand-sep">/</span>
            <span className="brand-sub">{SITE_META.product}</span>
          </a>

          <div className="nav-right">
            <nav className="nav-ext-links" aria-label="主站与系列导航">
              <a href={SITE_META.atlasUrl} className="nav-ext-link">AI 星图 ↗</a>
              <a href={SITE_META.dlUrl} className="nav-ext-link">DL 地基 ↗</a>
              <a href={SITE_META.llmUrl} className="nav-ext-link">LLM 底座 ↗</a>
              <a href={SITE_META.vlmUrl} className="nav-ext-link">VLM 视觉 ↗</a>
              <a href={SITE_META.bookUrl} className="nav-ext-link" target="_blank" rel="noreferrer">原书 ↗</a>
            </nav>

            <button
              type="button"
              className="capsule-btn"
              onClick={() => setMapExpanded((v) => !v)}
            >
              <Map size={13} />
              <span>{mapExpanded ? '收起地图' : '12 章地图'}</span>
            </button>

            <button
              type="button"
              className="capsule-btn"
              onClick={() => setGlossaryOpen(true)}
            >
              <BookMarked size={13} />
              <span>术语速查</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile horizontal chapter pill bar */}
      <nav className="mobile-nav" aria-label="章节导航">
        <button
          type="button"
          className="mobile-pill"
          onClick={() => setGlossaryOpen(true)}
        >
          <BookMarked size={13} />
          <span>术语</span>
        </button>
        <button
          type="button"
          className={`mobile-pill ${mapExpanded ? 'active' : ''}`}
          onClick={() => setMapExpanded((v) => !v)}
        >
          <Map size={13} />
          <span>地图</span>
        </button>
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            className={`mobile-pill ${activeChId === ch.id ? 'active' : ''} ${ch.status === 'live' ? 'is-live-pill' : ''}`}
            onClick={() => jumpToChapter(ch.id)}
          >
            <span className="mono">{ch.id.replace('ch', '').padStart(2, '0')}</span>
            <span>{ch.short}</span>
          </button>
        ))}
      </nav>

      <div className="main-layout">
        <aside className="sidebar" aria-label="学习路线">
          <div className="sidebar-title">
            <span>学习路线 · 单章专注</span>
            <span className="mono">{doneCount}/{CHAPTERS.length}</span>
          </div>
          <div className="sidebar-progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="mono sidebar-live-hint">{`已上线 ${liveCount} / 12 章交互实验`}</div>

          <div className="sidebar-act-list">
            {INFRA_ACTS.map((act) => {
              const isGroupActive = act.chapters.some((c) => c.chId === activeChId);
              return (
                <div
                  key={act.id}
                  className={`sidebar-act-group tone-${act.tone} ${isGroupActive ? 'is-active' : ''}`}
                >
                  <div className="sidebar-act-head">
                    <span className="sidebar-act-code mono">{act.shortCode}</span>
                    <span className="sidebar-act-title">{act.title}</span>
                  </div>

                  <div className="sidebar-ch-tree">
                    {act.chapters.map((ch) => {
                      const isActive = activeChId === ch.chId;
                      const chDone = Boolean(completed[ch.chId]);
                      const isLive = ch.status === 'live';
                      return (
                        <button
                          key={ch.chId}
                          type="button"
                          className={`sidebar-ch-item ${isActive ? 'active' : ''} ${!isLive ? 'is-upcoming' : ''}`}
                          onClick={() => jumpToChapter(ch.chId)}
                        >
                          <span className="sidebar-ch-num mono">{ch.num}</span>
                          <span className="sidebar-ch-text">
                            <span className="sidebar-ch-label">{ch.label}</span>
                          </span>
                          {chDone ? (
                            <CheckCircle2 size={14} className="sidebar-ch-done" />
                          ) : isLive ? (
                            <span className="sidebar-live-dot" title="已上线" />
                          ) : (
                            <span className="sidebar-plan-tag mono">待</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <main className="content-col">
          {/* Compact Hero + Five Questions strip */}
          <section className="hero infra-hero" id="hero-top">
            <div className="hero-eyebrow">
              <span className="eyebrow-dot" />
              <span className="mono">{HERO_CONTENT.eyebrow}</span>
            </div>
            <h1 className="hero-title">{HERO_CONTENT.title}</h1>
            <p className="hero-sub">{HERO_CONTENT.subtitle}</p>

            <div className="five-q-strip" aria-label="贯穿全书的五问法则">
              <span className="mono five-q-lead">五问法则</span>
              {HERO_CONTENT.fiveQuestions.map((q, i) => (
                <div key={q.key} className="five-q-item" title={q.hint}>
                  <span className="mono five-q-num">{i + 1}</span>
                  <strong>{q.label}</strong>
                  <span className="five-q-hint">{q.hint}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Always visible by default on Ch1 too; toggleable from top navbar */}
          {mapExpanded && (
            <GlobalPipelineMap
              activeChId={activeChId}
              completed={completed}
              onJumpChapter={jumpToChapter}
            />
          )}

          {/* Option A: Single-Chapter Focus Stage */}
          <section className="chapter-section infra-focus-stage" id="chapter-focus-anchor">
            <div className="chapter-head">
              <div className="chapter-head-left">
                <span className="chapter-code mono">{activeCh.code}</span>
                <h2 className="chapter-title">{`${activeCh.num} · ${activeCh.title}`}</h2>
                <p className="chapter-lead">{activeCh.lead}</p>
              </div>
              {activeCh.status === 'live' && (
                <button
                  type="button"
                  className={`done-toggle-btn ${isDone ? 'done' : ''}`}
                  onClick={() => toggleDone(activeCh.id)}
                >
                  <CheckCircle2 size={14} />
                  <span>{isDone ? '已完成本章' : '标记已学完'}</span>
                </button>
              )}
            </div>

            {activeCh.analogy && activeCh.status === 'live' && (
              <div className="analogy-bar">
                <strong>生活直觉：</strong>
                <span>{activeCh.analogy}</span>
              </div>
            )}

            {activeCh.id === 'ch1' ? (
              <>
                <Ch1IntroStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch1')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch2' ? (
              <>
                <Ch2ArchStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch2')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch3' ? (
              <>
                <Ch3WorkloadStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch3')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch4' ? (
              <>
                <Ch4AcceleratorStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch4')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch5' ? (
              <>
                <Ch5KernelStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch5')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch6' ? (
              <>
                <Ch6SupernodeStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch6')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch7' ? (
              <>
                <Ch7NetworkStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch7')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch8' ? (
              <>
                <Ch8InferenceOptStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch8')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch9' ? (
              <>
                <Ch9DistInfStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch9')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch10' ? (
              <>
                <Ch10TrainingStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch10')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch11' ? (
              <>
                <Ch11SchedEnvStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch11')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : activeCh.id === 'ch12' ? (
              <>
                <Ch12EdgeCloudStage
                  onJumpChapter={jumpToChapter}
                  onStepVisited={() => markVisited('ch12')}
                />
                {activeCh.quiz && <ChapterQuiz quiz={activeCh.quiz} />}
              </>
            ) : (
              <UpcomingChapterCard chapter={activeCh} onJumpChapter={jumpToChapter} />
            )}

            {/* Clear Previous / Next Chapter bar */}
            <nav className="infra-chapter-pager" aria-label="上一章与下一章">
              {prevCh ? (
                <button
                  type="button"
                  className="pager-btn"
                  onClick={() => jumpToChapter(prevCh.id)}
                >
                  <ArrowLeft size={15} />
                  <span className="pager-btn-meta">
                    <span className="mono pager-dir">上一章</span>
                    <span className="pager-name">{`${prevCh.num} · ${prevCh.short}`}</span>
                  </span>
                </button>
              ) : (
                <span />
              )}

              {nextCh ? (
                <button
                  type="button"
                  className="pager-btn is-next"
                  onClick={() => jumpToChapter(nextCh.id)}
                >
                  <span className="pager-btn-meta" style={{ textAlign: 'right' }}>
                    <span className="mono pager-dir">下一章</span>
                    <span className="pager-name">{`${nextCh.num} · ${nextCh.short}`}</span>
                  </span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <span />
              )}
            </nav>
          </section>

          <footer className="site-footer">
            <span>{SITE_META.footerLeft}</span>
            <div className="footer-links">
              <a href={SITE_META.bookUrl} target="_blank" rel="noreferrer">
                参考原书：ai-infra-book <ExternalLink size={11} style={{ display: 'inline', verticalAlign: '-1px' }} />
              </a>
              <a href={SITE_META.atlasUrl}>返回 AI 星图</a>
            </div>
          </footer>
        </main>
      </div>

      <GlossaryModal
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        onJumpChapter={jumpToChapter}
      />
    </div>
  );
}
