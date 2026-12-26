import React, { useEffect, useState } from 'react';
import {
  Flame,
  Target,
  Clock,
  CheckSquare,
  HelpCircle,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Trophy,
  ChevronRight,
  Plus
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { getInitials, formatRelativeDate, formatDurationSeconds } from '../utils/constants';

export default function Dashboard({ navigate }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch('/api/dashboard')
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
        <span style={{ color: '#94A3B8' }}>Loading your dashboard...</span>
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
  const weakTopics = data?.weakTopics || [];
  const recentQuizzes = data?.recentQuizzes || [];
  const recommendations = data?.recommendations || [];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Welcome Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '2rem',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 27, 75, 0.6) 100%)',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.5rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #6366F1, #A855F7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              fontWeight: 800,
              color: '#FFFFFF',
              boxShadow: '0 0 22px rgba(139, 92, 246, 0.4)'
            }}
          >
            {getInitials(user?.name)}
          </div>
          <div>
            <h1 style={{ fontSize: '1.7rem', color: '#FFFFFF', marginBottom: '0.25rem' }}>
              Welcome back, {user?.name}!
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', color: '#94A3B8', fontSize: '0.88rem' }}>
              <span className="badge badge-purple">{user?.educationLevel}</span>
              {user?.stream && (
                <>
                  <span>•</span>
                  <span style={{ color: '#E2E8F0' }}>{user.stream}</span>
                </>
              )}
              {user?.targetExam && (
                <>
                  <span>•</span>
                  <span style={{ color: '#818CF8', fontWeight: 600 }}>Target: {user.targetExam}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button onClick={() => navigate('doubts')} className="btn-primary btn-sm">
            <HelpCircle size={15} />
            <span>Ask AI Doubt</span>
          </button>
          <button onClick={() => navigate('quiz')} className="btn-secondary btn-sm">
            <CheckSquare size={15} />
            <span>Take Smart Quiz</span>
          </button>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Active Streak</span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.15)' }}>
              <Flame size={18} color="#F59E0B" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF' }}>
            {data.streakDays} {data.streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.2rem' }}>
            Keep learning daily to build your streak
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Overall Mastery</span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)' }}>
              <Target size={18} color="#818CF8" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF' }}>{data.overallMastery}%</div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.2rem' }}>
            {data.totalQuizzesCompleted} quiz{data.totalQuizzesCompleted === 1 ? '' : 'zes'} completed
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Study Time (Week)</span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.15)' }}>
              <Clock size={18} color="#10B981" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF' }}>{data.studyHoursThisWeek} hrs</div>
          <div style={{ fontSize: '0.75rem', color: '#10B981', marginTop: '0.2rem' }}>
            Goal: {data.weeklyGoalHours} hrs / week
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Today's Tasks</span>
            <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(236, 72, 153, 0.15)' }}>
              <CheckSquare size={18} color="#EC4899" />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF' }}>
            {data.todayTasksCompleted} / {data.todayTasksTotal}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.2rem' }}>
            {data.totalDoubtsResolved} doubt{data.totalDoubtsResolved === 1 ? '' : 's'} resolved so far
          </div>
        </div>
      </div>

      {/* Subjects & Weak Topics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Subject Mastery</h3>
              <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Calculated from your chapters and quiz scores</p>
            </div>
            <button onClick={() => navigate('profile')} style={{ fontSize: '0.8rem', color: '#818CF8', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
              <span>Manage</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {subjects.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: '0.9rem', color: '#94A3B8', marginBottom: '1rem' }}>
                You have not added any subjects yet.
              </p>
              <button onClick={() => navigate('profile')} className="btn-primary btn-sm">
                <Plus size={14} />
                <span>Add Subjects</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  style={{
                    background: 'rgba(30, 41, 59, 0.45)',
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.06)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <div style={{ width: '11px', height: '11px', borderRadius: '3px', background: subject.color }} />
                      <span style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '0.95rem' }}>{subject.name}</span>
                      <span style={{ fontSize: '0.68rem', padding: '2px 7px', borderRadius: '10px', background: `${subject.color}20`, color: subject.color, fontWeight: 600 }}>
                        Goal: {subject.gradeTarget}%
                      </span>
                    </div>
                    <span style={{ fontWeight: 700, color: '#FFFFFF', fontSize: '0.95rem' }}>{subject.mastery}%</span>
                  </div>
                  <div style={{ height: '7px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '4px', overflow: 'hidden', marginBottom: '0.45rem' }}>
                    <div style={{ width: `${subject.mastery}%`, height: '100%', background: subject.color, borderRadius: '4px' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#94A3B8' }}>
                    <span>{subject.completedChapters}/{subject.totalChapters} chapters • {subject.quizzesCount} quiz(zes)</span>
                    <span style={{ color: subject.weakTopicsCount > 0 ? '#F59E0B' : '#10B981' }}>
                      {subject.weakTopicsCount > 0 ? `${subject.weakTopicsCount} weak topic(s)` : subject.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weak Topics */}
        <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)' }}>
                <AlertTriangle size={18} color="#EF4444" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Weak Topics</h3>
                <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Auto-flagged when quiz accuracy &lt; 75%</p>
              </div>
            </div>
            <button onClick={() => navigate('weakness')} className="btn-secondary btn-sm">View All</button>
          </div>

          {weakTopics.length === 0 ? (
            <div className="empty-state" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <p style={{ fontSize: '0.9rem', color: '#94A3B8', marginBottom: '1rem' }}>
                No weak topics flagged right now. Take an AI Smart Quiz to diagnose areas for improvement.
              </p>
              <div>
                <button onClick={() => navigate('quiz')} className="btn-primary btn-sm">
                  <span>Start Diagnostic Quiz</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {weakTopics.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: 'rgba(30, 41, 59, 0.5)',
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(239, 68, 68, 0.22)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: item.subjectColor }}>{item.subject}</span>
                    <span className={`badge ${item.severity === 'High' ? 'badge-rose' : 'badge-amber'}`} style={{ fontSize: '0.66rem' }}>
                      {item.accuracyPercent}% Accuracy
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '0.92rem' }}>{item.topic}</div>
                  <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: '0.25rem' }}>{item.mistakePattern}</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.6rem' }}>
                    <button
                      onClick={() => navigate('quiz', { subject: item.subject, topic: item.topic })}
                      style={{ fontSize: '0.78rem', fontWeight: 600, color: '#818CF8', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                    >
                      <span>Practice Drill</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations & Recent Quizzes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Sparkles size={19} color="#818CF8" />
            <div>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Recommended Next Steps</h3>
              <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Generated from your current quizzes and tasks</p>
            </div>
          </div>

          {recommendations.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: '0.9rem', color: '#94A3B8', marginBottom: '1rem' }}>
                Add tasks in your Study Planner or complete a quiz to see tailored recommendations here.
              </p>
              <button onClick={() => navigate('planner')} className="btn-secondary btn-sm">Open Study Planner</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    background: 'rgba(30, 41, 59, 0.45)',
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(99, 102, 241, 0.18)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#818CF8' }}>{rec.subject} • {rec.duration}</span>
                    <span className="badge badge-purple" style={{ fontSize: '0.64rem' }}>{rec.tag}</span>
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.2rem' }}>{rec.title}</div>
                  <p style={{ fontSize: '0.78rem', color: '#94A3B8', marginBottom: '0.65rem' }}>{rec.reason}</p>
                  <button
                    onClick={() =>
                      navigate(rec.actionPage, rec.actionPage === 'quiz' ? { subject: rec.subject, topic: rec.topic } : null)
                    }
                    className="btn-primary btn-sm"
                    style={{ width: '100%' }}
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trophy size={19} color="#F59E0B" />
              <div>
                <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Recent Quiz Results</h3>
                <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Your latest graded assessments</p>
              </div>
            </div>
            <button onClick={() => navigate('quiz')} className="btn-secondary btn-sm">New Quiz</button>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: '0.9rem', color: '#94A3B8', marginBottom: '1rem' }}>
                No quizzes completed yet.
              </p>
              <button onClick={() => navigate('quiz')} className="btn-primary btn-sm">Take Your First Quiz</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {recentQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  style={{
                    background: 'rgba(30, 41, 59, 0.45)',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#818CF8', fontWeight: 600 }}>
                      {quiz.subject} • {formatRelativeDate(quiz.completedAt)}
                    </div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#FFFFFF' }}>{quiz.topic}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                      {quiz.correctQuestions}/{quiz.totalQuestions} correct • {formatDurationSeconds(quiz.timeTakenSeconds)} • {quiz.difficulty}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: quiz.scorePercent >= 80 ? '#10B981' : quiz.scorePercent >= 60 ? '#F59E0B' : '#EF4444'
                    }}
                  >
                    {quiz.scorePercent}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
