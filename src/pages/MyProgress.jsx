import React, { useState, useEffect } from 'react';
import { BarChart2, Trophy, Flame, Zap, Award, Target, AlertTriangle } from '../components/Icons';
import { apiFetch } from '../utils/api';

const BADGE_ICONS = {
  'first-quiz': Target,
  'streak-7': Flame,
  'quiz-ace': Trophy,
  'doubt-buster': Zap,
  'planner-pro': BarChart2,
  'weakness-fixer': Award,
  'study-20h': Award
};

export default function MyProgress({ navigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeChartTab, setActiveChartTab] = useState('mastery');

  useEffect(() => {
    let mounted = true;
    apiFetch('/api/progress')
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '45vh', gap: '0.85rem' }}>
        <div className="spinner" />
        <span style={{ color: '#94A3B8' }}>Loading analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert-error" style={{ maxWidth: '640px', margin: '3rem auto' }}>
        <AlertTriangle size={18} />
        <span>{error}</span>
      </div>
    );
  }

  const subjects = data?.subjects || [];
  const weeklyDays = data?.weeklyStudyDays || [];
  const badges = data?.badges || [];
  const maxHours = Math.max(2, ...weeklyDays.map((d) => d.hours));

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1080px', margin: '0 auto' }}>
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
          <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.2)' }}>
            <BarChart2 size={22} color="#10B981" />
          </div>
          <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>Performance & Mastery Analytics</h1>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginBottom: '1rem' }}>
          Live metrics computed directly from your quizzes, completed chapters, and logged study sessions.
        </p>

        <div style={{ display: 'inline-flex', background: 'rgba(30,41,59,0.6)', padding: '0.3rem', borderRadius: '10px', gap: '0.3rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveChartTab('mastery')}
            style={{
              padding: '0.45rem 1rem',
              borderRadius: '7px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: activeChartTab === 'mastery' ? 'var(--primary-gradient)' : 'transparent',
              color: activeChartTab === 'mastery' ? '#FFFFFF' : '#94A3B8'
            }}
          >
            Subject Mastery vs Target
          </button>
          <button
            onClick={() => setActiveChartTab('hours')}
            style={{
              padding: '0.45rem 1rem',
              borderRadius: '7px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: activeChartTab === 'hours' ? 'var(--primary-gradient)' : 'transparent',
              color: activeChartTab === 'hours' ? '#FFFFFF' : '#94A3B8'
            }}
          >
            Weekly Study Hours
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Active Streak</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#F59E0B', marginTop: '0.2rem' }}>{data.streakDays}d</div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{data.completedTasksCount} task(s) completed</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Avg Quiz Accuracy</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#818CF8', marginTop: '0.2rem' }}>{data.avgQuizAccuracy}%</div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Across {data.totalQuizzes} quiz(zes)</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Syllabus Covered</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF', marginTop: '0.2rem' }}>{data.syllabusPercent}%</div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{data.completedChapters} of {data.totalChapters} chapters</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Total Study Time</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10B981', marginTop: '0.2rem' }}>{data.totalStudyHours} hrs</div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{data.totalDoubtsResolved} doubt(s) solved</div>
        </div>
      </div>

      {/* Charts */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        {activeChartTab === 'mastery' ? (
          <div>
            <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>Subject Mastery vs Target</h3>
            <p style={{ fontSize: '0.82rem', color: '#94A3B8', marginBottom: '1.5rem' }}>
              White marker shows your target benchmark set in Account Settings.
            </p>
            {subjects.length === 0 ? (
              <div className="empty-state">
                <p style={{ color: '#94A3B8', marginBottom: '1rem' }}>No subjects added yet.</p>
                <button onClick={() => navigate('profile')} className="btn-primary btn-sm">Add Subjects</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
                {subjects.map((sub) => (
                  <div key={sub.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, color: '#FFFFFF' }}>{sub.name}</span>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.84rem' }}>
                        <span style={{ color: sub.color, fontWeight: 700 }}>Current: {sub.mastery}%</span>
                        <span style={{ color: '#94A3B8' }}>Goal: {sub.gradeTarget}%</span>
                      </div>
                    </div>
                    <div style={{ height: '24px', background: 'rgba(255,255,255,0.06)', borderRadius: '8px', position: 'relative', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${sub.mastery}%`,
                          height: '100%',
                          background: `linear-gradient(90deg, ${sub.color}88, ${sub.color})`,
                          borderRadius: '8px',
                          transition: 'width 0.5s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingRight: sub.mastery > 8 ? '8px' : '0'
                        }}
                      >
                        {sub.mastery > 8 && <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FFFFFF' }}>{sub.mastery}%</span>}
                      </div>
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${Math.min(99, sub.gradeTarget)}%`, width: '2px', background: '#FFFFFF' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>Weekly Study Hours (Mon–Sun)</h3>
            <p style={{ fontSize: '0.82rem', color: '#94A3B8', marginBottom: '1.5rem' }}>
              Logged this week: <strong>{data.studyHoursThisWeek} hrs</strong> of {data.weeklyGoalHours} hrs goal
            </p>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '220px', padding: '1rem 0', borderBottom: '1px solid rgba(255,255,255,0.1)', gap: '0.85rem' }}>
              {weeklyDays.map((d) => {
                const heightPct = maxHours > 0 ? (d.hours / maxHours) * 100 : 0;
                return (
                  <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '0.45rem' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#E2E8F0' }}>{d.hours}h</span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${d.hours > 0 ? Math.max(4, heightPct) : 0}%`,
                        background: 'linear-gradient(180deg, #8B5CF6 0%, #6366F1 100%)',
                        borderRadius: '6px 6px 0 0',
                        transition: 'height 0.45s ease'
                      }}
                    />
                    <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600 }}>{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Achievement Badges */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
          <Trophy size={20} color="#F59E0B" />
          <div>
            <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Achievements</h3>
            <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Unlocked automatically as you reach real study milestones</p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
          {badges.map((b) => {
            const Icon = BADGE_ICONS[b.id] || Award;
            return (
              <div
                key={b.id}
                style={{
                  background: b.unlocked ? 'rgba(30,41,59,0.55)' : 'rgba(15,23,42,0.45)',
                  border: b.unlocked ? `1px solid ${b.color}50` : '1px dashed rgba(255,255,255,0.12)',
                  padding: '1.2rem',
                  borderRadius: '12px',
                  opacity: b.unlocked ? 1 : 0.7,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${b.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={b.color} />
                  </div>
                  <span className={`badge ${b.unlocked ? 'badge-emerald' : 'badge-blue'}`} style={{ fontSize: '0.64rem' }}>
                    {b.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <div style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '0.94rem' }}>{b.title}</div>
                <div style={{ fontSize: '0.78rem', color: '#94A3B8', flex: 1 }}>{b.desc}</div>
                <div style={{ fontSize: '0.72rem', color: b.unlocked ? '#10B981' : '#818CF8', fontWeight: 600 }}>{b.progress}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
