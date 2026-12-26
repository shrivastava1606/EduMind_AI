import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  CheckSquare,
  Clock,
  CheckCircle,
  Plus,
  Trash2,
  X
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatRelativeDate } from '../utils/constants';

export default function WeaknessAnalysis({ navigate }) {
  const { user } = useAuth();
  const [weaknesses, setWeaknesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('active'); // 'active' | 'high' | 'resolved' | 'all'
  const [showAdd, setShowAdd] = useState(false);

  const userSubjectNames = (user?.subjects || []).map((s) => s.name);
  const subjectOptions = Array.from(new Set([...userSubjectNames, 'Physics', 'Mathematics', 'Chemistry', 'Computer Science', 'General']));

  const [newSubject, setNewSubject] = useState(userSubjectNames[0] || 'General');
  const [newTopic, setNewTopic] = useState('');
  const [newSeverity, setNewSeverity] = useState('High');
  const [newNote, setNewNote] = useState('');

  const loadWeaknesses = async () => {
    try {
      const data = await apiFetch('/api/weaknesses');
      setWeaknesses(data.weaknesses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeaknesses();
  }, []);

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'resolved' ? 'active' : 'resolved';
    try {
      const data = await apiFetch(`/api/weaknesses/${item.id}`, {
        method: 'PATCH',
        body: { status: nextStatus }
      });
      setWeaknesses((prev) => prev.map((w) => (w.id === item.id ? data.weakness : w)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/weaknesses/${id}`, { method: 'DELETE' });
      setWeaknesses((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    try {
      const data = await apiFetch('/api/weaknesses', {
        method: 'POST',
        body: {
          subject: newSubject,
          topic: newTopic.trim(),
          severity: newSeverity,
          mistakePattern: newNote.trim() || 'Manually flagged for focused revision.',
          recommendedMinutes: newSeverity === 'High' ? 45 : 30
        }
      });
      setWeaknesses((prev) => [data.weakness, ...prev]);
      setNewTopic('');
      setNewNote('');
      setShowAdd(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const activeItems = weaknesses.filter((w) => w.status !== 'resolved');
  const resolvedItems = weaknesses.filter((w) => w.status === 'resolved');
  const totalRecoveryMins = activeItems.reduce((sum, w) => sum + (Number(w.recommendedMinutes) || 30), 0);

  const filtered = weaknesses.filter((w) => {
    if (filter === 'active') return w.status !== 'resolved';
    if (filter === 'high') return w.status !== 'resolved' && w.severity === 'High';
    if (filter === 'resolved') return w.status === 'resolved';
    return true;
  });

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1080px', margin: '0 auto' }}>
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.2)' }}>
                <AlertTriangle size={22} color="#EF4444" />
              </div>
              <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>Weakness Diagnostics</h1>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.2rem' }}>
              Automatically populated whenever you score below 75% on a quiz, or manually flag topics you want to strengthen.
            </p>
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary btn-sm">
            <Plus size={15} />
            <span>Flag Topic</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'active', label: `Active (${activeItems.length})` },
            { id: 'high', label: `High Priority (${activeItems.filter((w) => w.severity === 'High').length})` },
            { id: 'resolved', label: `Resolved (${resolvedItems.length})` },
            { id: 'all', label: `All (${weaknesses.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 600,
                background: filter === tab.id ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.5)',
                color: filter === tab.id ? '#FFFFFF' : '#94A3B8',
                border: filter === tab.id ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid rgba(255, 255, 255, 0.06)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Active Weak Areas</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#EF4444', marginTop: '0.2rem' }}>{activeItems.length}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Est. Recovery Time</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#818CF8', marginTop: '0.2rem' }}>
            {(totalRecoveryMins / 60).toFixed(1)} hrs
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Topics Resolved</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10B981', marginTop: '0.2rem' }}>{resolvedItems.length}</div>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3 style={{ color: '#FFFFFF', marginBottom: '0.4rem' }}>No topics in this view</h3>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem', marginBottom: '1rem' }}>
            {weaknesses.length === 0
              ? 'Take an AI Smart Quiz to automatically diagnose knowledge gaps, or manually flag a topic to practice.'
              : 'Try switching filter tabs above.'}
          </p>
          <button onClick={() => navigate('quiz')} className="btn-primary btn-sm">Take Smart Quiz</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((item) => {
            const isResolved = item.status === 'resolved';
            return (
              <div
                key={item.id}
                className="glass-panel"
                style={{
                  padding: '1.5rem',
                  border: isResolved
                    ? '1px solid rgba(16, 185, 129, 0.3)'
                    : item.severity === 'High'
                    ? '1px solid rgba(239, 68, 68, 0.3)'
                    : '1px solid rgba(245, 158, 11, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.9rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span style={{ padding: '3px 10px', borderRadius: '12px', background: `${item.subjectColor}20`, color: item.subjectColor, fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                      {item.subject}
                    </span>
                    <span className={`badge ${isResolved ? 'badge-emerald' : item.severity === 'High' ? 'badge-rose' : 'badge-amber'}`}>
                      {isResolved ? 'Resolved' : `${item.severity} Priority`}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                    {item.attemptsCount > 0 ? `Accuracy: ${item.accuracyPercent}% • Tested ${formatRelativeDate(item.lastTestedAt)}` : 'Manually flagged'}
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.12rem', color: '#FFFFFF', marginBottom: '0.35rem' }}>{item.topic}</h3>
                  <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.75rem 0.95rem', borderRadius: '8px', borderLeft: `3px solid ${isResolved ? '#10B981' : item.severity === 'High' ? '#EF4444' : '#F59E0B'}`, fontSize: '0.85rem', color: '#CBD5E1' }}>
                    {item.mistakePattern}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.7rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#94A3B8' }}>
                    <Clock size={14} color="#818CF8" />
                    <span>Recommended: {item.recommendedMinutes || 30} mins</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                    <button onClick={() => navigate('doubts', { subject: item.subject, topic: item.topic })} className="btn-secondary btn-sm">
                      <HelpCircle size={14} />
                      <span>Explain</span>
                    </button>
                    <button onClick={() => navigate('quiz', { subject: item.subject, topic: item.topic })} className="btn-primary btn-sm">
                      <CheckSquare size={14} />
                      <span>Focus Drill</span>
                    </button>
                    <button onClick={() => handleToggleStatus(item)} className="btn-secondary btn-sm">
                      <CheckCircle size={14} color={isResolved ? '#F59E0B' : '#10B981'} />
                      <span>{isResolved ? 'Reopen' : 'Mark Resolved'}</span>
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="btn-danger" style={{ padding: '0.4rem 0.65rem' }} aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Flag Topic Modal */}
      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
          <div className="glass-panel" style={{ maxWidth: '480px', width: '100%', padding: '2rem', background: '#0F172A' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Flag a Topic to Strengthen</h3>
              <button onClick={() => setShowAdd(false)} style={{ color: '#94A3B8' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Subject</label>
                <select className="input-field" value={newSubject} onChange={(e) => setNewSubject(e.target.value)}>
                  {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Topic</label>
                <input className="input-field" required placeholder="e.g., Rotational Motion" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} />
              </div>
              <div>
                <label className="input-label">Priority</label>
                <select className="input-field" value={newSeverity} onChange={(e) => setNewSeverity(e.target.value)}>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                </select>
              </div>
              <div>
                <label className="input-label">Notes (Optional)</label>
                <input className="input-field" placeholder="What do you find difficult?" value={newNote} onChange={(e) => setNewNote(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn-primary btn-sm">Save Topic</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
