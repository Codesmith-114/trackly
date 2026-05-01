import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * ActivityFeed – renders a list of ProgressLog entries.
 * Props: logs (array), maxHeight (string)
 */
const ActivityFeed = ({ logs = [], maxHeight = '400px' }) => {
  if (logs.length === 0) {
    return <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No activity yet.</p>;
  }

  const timeAgo = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000);
    if (diff < 60)   return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div style={{ overflowY: 'auto', maxHeight, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      {logs.map((log, i) => {
        const delta = log.progress_percentage - (log.previous_percentage || 0);
        const isUp = delta > 0;
        const isSame = delta === 0;

        return (
          <div key={log._id || i} style={{
            display: 'flex', gap: '0.75rem', alignItems: 'flex-start',
            padding: '0.75rem', borderRadius: '10px',
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            animation: 'fadeIn 0.3s ease'
          }}>
            {/* Delta icon */}
            <div style={{
              width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              background: isSame ? 'rgba(148,163,184,0.1)' : isUp ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'
            }}>
              {isSame
                ? <Minus size={15} color="#94A3B8" />
                : isUp
                  ? <TrendingUp size={15} color="#10B981" />
                  : <TrendingDown size={15} color="#EF4444" />
              }
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {log.student_id?.name || 'Student'}
                </p>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>{timeAgo(log.createdAt)}</span>
              </div>

              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.1rem 0' }}>
                {log.task_id?.title || 'Task'}
                {log.project_id?.title && ` · ${log.project_id.title}`}
              </p>

              {/* Progress pill */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {log.previous_percentage}%
                </span>
                <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 2, position: 'relative', overflow: 'hidden' }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, height: '100%',
                    width: `${log.progress_percentage}%`,
                    background: log.progress_percentage >= 100 ? '#10B981' : log.progress_percentage >= 60 ? '#4F46E5' : '#F59E0B',
                    borderRadius: 2, transition: 'width 0.5s ease'
                  }}/>
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isUp ? '#6ee7b7' : '#fca5a5' }}>
                  {log.progress_percentage}%
                </span>
              </div>

              {log.note && (
                <p style={{ fontSize: '0.75rem', color: '#a5b4fc', marginTop: '0.3rem', fontStyle: 'italic' }}>
                  "{log.note}"
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityFeed;
