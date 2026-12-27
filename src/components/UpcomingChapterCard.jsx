import { ArrowLeft, Clock, Sparkles } from 'lucide-react';
import { CHAPTER_MAP, INFRA_ACTS } from '../data/siteContent.js';

export default function UpcomingChapterCard({ chapter, onJumpChapter }) {
  const act = INFRA_ACTS.find((a) => a.id === chapter.actId);
  const prevIdx = Number(chapter.id.replace('ch', '')) - 1;
  const prevCh = prevIdx >= 1 ? CHAPTER_MAP[`ch${prevIdx}`] : null;

  return (
    <div className="upcoming-card">
      <div className="upcoming-head">
        <span className="mono upcoming-badge">
          <Clock size={12} />
          {`${act?.shortCode || ''} · 规划撰写中`}
        </span>
        <span className="mono upcoming-status">阶段 0 打样中 · 敬请期待</span>
      </div>

      <p className="upcoming-q">
        <strong>本章只回答一个核心问题：</strong>
        {chapter.coreQuestion}
      </p>

      {chapter.analogy && (
        <div className="upcoming-analogy">
          <Sparkles size={14} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 3 }} />
          <div>
            <strong>生活直觉预告：</strong>
            <span>{chapter.analogy}</span>
          </div>
        </div>
      )}

      <div className="upcoming-topics">
        <div className="mono upcoming-topics-title">计划做成的交互小实验</div>
        <ul className="upcoming-list">
          {(chapter.previewTopics || []).map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>
      </div>

      {prevCh && (
        <p className="upcoming-bridge">
          前置衔接：本章建立在 <strong>{`${prevCh.num}「${prevCh.short}」`}</strong> 的直觉与账本之上。
        </p>
      )}

      <div className="upcoming-actions">
        <button
          type="button"
          className="ctrl-btn primary"
          onClick={() => onJumpChapter?.('ch1')}
        >
          <ArrowLeft size={14} /> 回到第 1 章交互实验室
        </button>
      </div>
    </div>
  );
}
