import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  ExternalLink,
  Map,
  X,
} from 'lucide-react';
import { CHAPTERS, CHAPTER_MAP, HERO_CONTENT, INFRA_ACTS, SITE_META } from './data/siteContent.js';
import { GlobalPipelineMap } from './components/PipelineMap.jsx';
import SystemModelAnchor, {
  HardwareLensContext,
  MiniHardwareDualMap,
} from './components/SystemModelAnchor.jsx';
import ChapterQuiz from './components/ChapterQuiz.jsx';
import GlossaryModal from './components/GlossaryModal.jsx';
import UpcomingChapterCard from './components/UpcomingChapterCard.jsx';

const STAGE_MAP = {
  ch1: lazy(() => import('./components/stages/Ch1IntroStage.jsx')),
  ch2: lazy(() => import('./components/stages/Ch2ArchStage.jsx')),
  ch3: lazy(() => import('./components/stages/Ch3WorkloadStage.jsx')),
  ch4: lazy(() => import('./components/stages/Ch4AcceleratorStage.jsx')),
  ch5: lazy(() => import('./components/stages/Ch5KernelStage.jsx')),
  ch6: lazy(() => import('./components/stages/Ch6SupernodeStage.jsx')),
  ch7: lazy(() => import('./components/stages/Ch7NetworkStage.jsx')),
  ch8: lazy(() => import('./components/stages/Ch8InferenceOptStage.jsx')),
  ch9: lazy(() => import('./components/stages/Ch9DistInfStage.jsx')),
  ch10: lazy(() => import('./components/stages/Ch10TrainingStage.jsx')),
  ch11: lazy(() => import('./components/stages/Ch11SchedEnvStage.jsx')),
  ch12: lazy(() => import('./components/stages/Ch12EdgeCloudStage.jsx')),
};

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
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('hardware');
  const [fiveQOpen, setFiveQOpen] = useState(false);

  useEffect(() => {
    try {
      const nextRaw = JSON.stringify(completed);
      if (window.localStorage.getItem(COMPLETED_STORAGE_KEY) !== nextRaw) {
        window.localStorage.setItem(COMPLETED_STORAGE_KEY, nextRaw);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [completed]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === COMPLETED_STORAGE_KEY || e.key === null) {
        setCompleted(readCompleted());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && CHAPTER_MAP[hash]) {
        setActiveChId(hash);
        setActiveStepIdx(0);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!mapModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMapModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mapModalOpen]);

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

  const openModal = useCallback((tab = 'hardware') => {
    setModalTab(tab);
    setMapModalOpen(true);
  }, []);

  const jumpToChapter = useCallback((id) => {
    if (!CHAPTER_MAP[id]) return;
    setActiveChId(id);
    setActiveStepIdx(0);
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

  const lensCtxValue = useMemo(
    () => ({
      activeChId,
      stepIndex: activeStepIdx,
      setStepIndex: setActiveStepIdx,
      openModal,
    }),
    [activeChId, activeStepIdx, openModal],
  );

  const activeIdx = CHAPTERS.findIndex((c) => c.id === activeChId);
  const activeCh = CHAPTERS[activeIdx] || CHAPTERS[0];
  const prevCh = activeIdx > 0 ? CHAPTERS[activeIdx - 1] : null;
  const nextCh = activeIdx < CHAPTERS.length - 1 ? CHAPTERS[activeIdx + 1] : null;
  const ActiveStage = STAGE_MAP[activeCh.id] || null;

  const doneCount = CHAPTERS.filter((ch) => Boolean(completed[ch.id])).length;
  const progressPct = Math.round((doneCount / CHAPTERS.length) * 100);
  const isDone = Boolean(completed[activeCh.id]);

  return (
    <HardwareLensContext.Provider value={lensCtxValue}>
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
              <a href={SITE_META.agentUrl} className="nav-ext-link">AI Agent ↗</a>
              <a href={SITE_META.bookUrl} className="nav-ext-link" target="_blank" rel="noreferrer">原书 ↗</a>
            </nav>

            <button
              type="button"
              className={`capsule-btn ${mapModalOpen && modalTab === 'roadmap' ? 'active' : ''}`}
              onClick={() => openModal('roadmap')}
            >
              <Map size={13} />
              <span>12 章地图</span>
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
          className={`mobile-pill ${mapModalOpen ? 'active' : ''}`}
          onClick={() => openModal('hardware')}
        >
          <Cpu size={13} />
          <span>双图</span>
        </button>
        <button
          type="button"
          className={`mobile-pill ${mapModalOpen && modalTab === 'roadmap' ? 'active' : ''}`}
          onClick={() => openModal('roadmap')}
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
            <span>学习路线</span>
            <span className="mono">{`${doneCount}/${CHAPTERS.length}`}</span>
          </div>
          <div className="sidebar-progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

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
                            <CheckCircle2 size={13} className="sidebar-ch-done" />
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

          <MiniHardwareDualMap
            activeChId={activeChId}
            stepIndex={activeStepIdx}
            onOpenModal={() => openModal('hardware')}
          />
        </aside>

        <main className="content-col">
          {/* Compact Hero + 1-line collapsible Five Questions strip */}
          <section className="hero infra-hero hero-compact" id="hero-top">
            <div className="hero-eyebrow">
              <span className="eyebrow-dot" />
              <span className="mono">{HERO_CONTENT.eyebrow}</span>
            </div>
            <h1 className="hero-title">{HERO_CONTENT.title}</h1>
            <p className="hero-sub hero-sub-compact">{HERO_CONTENT.subtitle}</p>

            <div className="five-q-bar" aria-label="贯穿全书的五问法则">
              <span className="mono five-q-lead">五问法则</span>
              <div className="five-q-pills">
                {HERO_CONTENT.fiveQuestions.map((q, i) => (
                  <span key={q.key} className="five-q-pill" title={q.hint}>
                    <span className="mono five-q-pill-num">{i + 1}</span>
                    <span>{q.label}</span>
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="five-q-toggle mono"
                aria-expanded={fiveQOpen}
                onClick={() => setFiveQOpen((v) => !v)}
              >
                <span>{fiveQOpen ? '收起五问' : '展开五问'}</span>
                {fiveQOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            </div>

            {fiveQOpen && (
              <div className="five-q-strip anim-pop">
                {HERO_CONTENT.fiveQuestions.map((q, i) => (
                  <div key={q.key} className="five-q-item" title={q.hint}>
                    <span className="mono five-q-num">{`0${i + 1}`}</span>
                    <strong>{q.label}</strong>
                    <span className="five-q-hint">{q.hint}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Single-Chapter Focus Stage */}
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

            {ActiveStage ? (
              <>
                <Suspense
                  fallback={
                    <div className="panel-box mono" style={{ padding: '18px 16px', color: 'var(--ink-muted)' }}>
                      正在加载本章交互实验…
                    </div>
                  }
                >
                  <ActiveStage
                    key={activeCh.id}
                    onJumpChapter={jumpToChapter}
                    onStepVisited={() => markVisited(activeCh.id)}
                  />
                </Suspense>
                {activeCh.quiz && <ChapterQuiz key={activeCh.id} quiz={activeCh.quiz} />}
              </>
            ) : (
              <UpcomingChapterCard chapter={activeCh} onJumpChapter={jumpToChapter} />
            )}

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
              <a href={SITE_META.atlasUrl}>AI 星图</a>
              <a href={SITE_META.dlUrl}>DL 地基</a>
              <a href={SITE_META.llmUrl}>LLM 底座</a>
              <a href={SITE_META.vlmUrl}>VLM 视觉</a>
              <a href={SITE_META.agentUrl}>AI Agent</a>
              <a href={SITE_META.bookUrl} target="_blank" rel="noreferrer">
                参考原书：ai-infra-book <ExternalLink size={11} style={{ display: 'inline', verticalAlign: '-1px' }} />
              </a>
              <a href={SITE_META.homeUrl}>Home</a>
              <a href={SITE_META.githubUrl} target="_blank" rel="noreferrer">GitHub</a>
            </div>
          </footer>
        </main>
      </div>

      {mapModalOpen && (
        <div
          className="map-modal-backdrop"
          role="dialog"
          aria-modal="true"
          id="global-map-modal"
          aria-label="12 章 AI Infra 因果知识地图"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMapModalOpen(false);
          }}
        >
          <div className="map-modal-panel anim-pop">
            <div className="map-modal-header">
              <div className="map-modal-title-group">
                {modalTab === 'hardware' ? (
                  <Cpu size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                ) : (
                  <Map size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                )}
                <h3>{modalTab === 'hardware' ? '硬件全景双图定位' : '12 章 AI Infra 因果知识地图'}</h3>
                <span className="shape-badge q">{`${activeCh.num} · ${activeCh.short}`}</span>
                <div className="modal-tab-group" role="tablist" aria-label="切换全景图模式">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === 'hardware'}
                    className={`modal-tab-btn mono ${modalTab === 'hardware' ? 'active' : ''}`}
                    onClick={() => setModalTab('hardware')}
                  >
                    硬件全景双图
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === 'roadmap'}
                    className={`modal-tab-btn mono ${modalTab === 'roadmap' ? 'active' : ''}`}
                    onClick={() => setModalTab('roadmap')}
                  >
                    12 章因果地图
                  </button>
                </div>
              </div>
              <button
                type="button"
                className="ctrl-btn"
                onClick={() => setMapModalOpen(false)}
                aria-label="关闭全景总图"
              >
                <X size={15} /> 关闭
              </button>
            </div>
            <div className="map-modal-body">
              {modalTab === 'hardware' ? (
                <>
                  <p className="map-modal-hint">
                    上轨显示当前小节所在的软件/模型阶段，下轨同步高亮真实硬件部位与数据通路；可切换累计章节视角对照演进（按 Esc 关闭）。
                  </p>
                  <SystemModelAnchor
                    activeChId={activeChId}
                    stepIndex={activeStepIdx}
                    onJumpChapter={(id) => {
                      jumpToChapter(id);
                      setMapModalOpen(false);
                    }}
                    forceExpanded
                  />
                </>
              ) : (
                <>
                  <p className="map-modal-hint">
                    悬停任意章节高亮上下游联系；点击任意模块跳转对应章节（按 Esc 也可关闭）。
                  </p>
                  <GlobalPipelineMap
                    activeChId={activeChId}
                    completed={completed}
                    onJumpChapter={(id) => {
                      jumpToChapter(id);
                      setMapModalOpen(false);
                    }}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <GlossaryModal
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        onJumpChapter={jumpToChapter}
      />
    </div>
    </HardwareLensContext.Provider>
  );
}
