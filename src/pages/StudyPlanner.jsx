import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Check,
  Sparkles,
  X,
  Trash2,
  Play,
  Pause,
  AlertTriangle,
  CheckCircle
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatTodayIso, formatDurationSeconds } from '../utils/constants';

export default function StudyPlanner() {
  const { user } = useAuth();
  const userSubjectNames = (user?.subjects || []).map((s) => s.name);
  const subjectOptions = Array.from(new Set([...userSubjectNames, 'Physics', 'Mathematics', 'Chemistry', 'Computer Science', 'General']));

  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'all' | 'sessions'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [generatingPlan, setGeneratingPlan] = useState(false);

  // Add Task Modal
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(userSubjectNames[0] || 'General');
  const [newDuration, setNewDuration] = useState(45);
  const [newPriority, setNewPriority] = useState('High');
  const [newDate, setNewDate] = useState(formatTodayIso());
  const [newTime, setNewTime] = useState('Flexible today');

  // Focus Timer / Session Logger
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerElapsedSec, setTimerElapsedSec] = useState(0);
  const [timerSubject, setTimerSubject] = useState(userSubjectNames[0] || 'General');
  const [timerTopic, setTimerTopic] = useState('');

  const [showLogSession, setShowLogSession] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(30);
  const [manualSubject, setManualSubject] = useState(userSubjectNames[0] || 'General');
  const [manualTopic, setManualTopic] = useState('');

  const loadData = async () => {
    try {
      const [tRes, sRes] = await Promise.all([apiFetch('/api/tasks'), apiFetch('/api/study-sessions')]);
      setTasks(tRes.tasks || []);
      setSessions(sRes.sessions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const toggleTask = async (task) => {
    try {
      const data = await apiFetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: { completed: !task.completed }
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await apiFetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setError('');
    try {
      const data = await apiFetch('/api/tasks', {
        method: 'POST',
        body: {
          title: newTitle.trim(),
          subject: newSubject,
          durationMinutes: Number(newDuration) || 45,
          priority: newPriority,
          scheduledDate: newDate,
          scheduledTime: newTime.trim() || 'Flexible',
          type: 'Study Task'
        }
      });
      setTasks((prev) => [data.task, ...prev]);
      setNewTitle('');
      setShowAddTask(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateAiPlan = async () => {
    setError('');
    setNotice('');
    setGeneratingPlan(true);
    try {
      const data = await apiFetch('/api/tasks/generate-plan', {
        method: 'POST',
        body: { availableMinutes: 180 }
      });
      setTasks((prev) => [...data.tasks, ...prev]);
      setNotice(`Generated ${data.tasks.length} personalized tasks for today using ${data.modelUsed}.`);
      setViewMode('daily');
    } catch (err) {
      setError(err.message || 'Could not generate AI study plan.');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleSaveTimerSession = async () => {
    const mins = Math.max(1, Math.round(timerElapsedSec / 60));
    setTimerRunning(false);
    try {
      const data = await apiFetch('/api/study-sessions', {
        method: 'POST',
        body: {
          subject: timerSubject,
          topic: timerTopic.trim() || 'Focused Study Session',
          durationMinutes: mins,
          source: 'timer'
        }
      });
      setSessions((prev) => [data.session, ...prev]);
      setTimerElapsedSec(0);
      setTimerTopic('');
      setNotice(`Logged ${mins} minute(s) of ${timerSubject}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogManualSession = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/study-sessions', {
        method: 'POST',
        body: {
          subject: manualSubject,
          topic: manualTopic.trim() || 'Focused Study',
          durationMinutes: Number(manualMinutes) || 30,
          source: 'manual'
        }
      });
      setSessions((prev) => [data.session, ...prev]);
      setManualTopic('');
      setShowLogSession(false);
      setNotice(`Logged ${data.session.durationMinutes} min session.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await apiFetch(`/api/study-sessions/${id}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const today = formatTodayIso();
  const todayTasks = tasks.filter((t) => t.scheduledDate === today);
  const completedToday = todayTasks.filter((t) => t.completed).length;
  const progressPercent = todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;
  const visibleTasks = viewMode === 'daily' ? todayTasks : tasks;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1080px', margin: '0 auto' }}>
      {/* Header */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.2)' }}>
                <Calendar size={22} color="#06B6D4" />
              </div>
              <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>Study Planner</h1>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.2rem' }}>
              Organize tasks, generate an AI schedule tailored to your weak areas, and log real study time.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button onClick={handleGenerateAiPlan} disabled={generatingPlan} className="btn-secondary btn-sm">
              <Sparkles size={15} color="#818CF8" />
              <span>{generatingPlan ? 'Generating...' : 'AI Plan Today'}</span>
            </button>
            <button onClick={() => setShowLogSession(true)} className="btn-secondary btn-sm">
              <Clock size={15} />
              <span>Log Study Time</span>
            </button>
            <button onClick={() => setShowAddTask(true)} className="btn-primary btn-sm">
              <Plus size={15} />
              <span>Add Task</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'inline-flex', background: 'rgba(30,41,59,0.6)', padding: '0.3rem', borderRadius: '10px', gap: '0.3rem', flexWrap: 'wrap' }}>
          {[
            { id: 'daily', label: `Today (${todayTasks.length})` },
            { id: 'all', label: `All Tasks (${tasks.length})` },
            { id: 'sessions', label: `Study Log (${sessions.length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setViewMode(t.id)}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '7px',
                fontSize: '0.82rem',
                fontWeight: 600,
                background: viewMode === t.id ? 'var(--primary-gradient)' : 'transparent',
                color: viewMode === t.id ? '#FFFFFF' : '#94A3B8'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert-error">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="alert-success">
          <CheckCircle size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* Progress & Live Study Timer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Today's Completion</span>
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: progressPercent === 100 && todayTasks.length > 0 ? '#10B981' : '#818CF8' }}>
              {completedToday} / {todayTasks.length} ({progressPercent}%)
            </span>
          </div>
          <div style={{ height: '10px', background: 'rgba(255,255,255,0.08)', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ width: `${progressPercent}%`, height: '100%', background: progressPercent === 100 ? '#10B981' : 'linear-gradient(90deg, #6366F1, #8B5CF6)', borderRadius: '6px', transition: 'width 0.35s ease' }} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>Focus Study Timer</span>
            <span style={{ fontFamily: 'monospace', fontSize: '1.3rem', fontWeight: 800, color: timerRunning ? '#34D399' : '#FFFFFF' }}>
              {formatDurationSeconds(timerElapsedSec)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select className="input-field" style={{ flex: '1 1 110px', padding: '0.45rem 0.6rem', fontSize: '0.82rem' }} value={timerSubject} onChange={(e) => setTimerSubject(e.target.value)}>
              {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input className="input-field" style={{ flex: '2 1 140px', padding: '0.45rem 0.65rem', fontSize: '0.82rem' }} placeholder="Topic (optional)" value={timerTopic} onChange={(e) => setTimerTopic(e.target.value)} />
            <button onClick={() => setTimerRunning((r) => !r)} className="btn-primary btn-sm">
              {timerRunning ? <Pause size={14} /> : <Play size={14} />}
              <span>{timerRunning ? 'Pause' : 'Start'}</span>
            </button>
            {timerElapsedSec > 0 && (
              <button onClick={handleSaveTimerSession} className="btn-secondary btn-sm">Save</button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : viewMode === 'sessions' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {sessions.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: '0.9rem', color: '#94A3B8' }}>
                No study sessions logged yet. Start the Focus Timer above or click "Log Study Time" to track your hours.
              </p>
            </div>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#818CF8', fontWeight: 600 }}>{s.subject} • {s.date} • {s.source}</div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#FFFFFF' }}>{s.topic}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <span className="badge badge-emerald">{s.durationMinutes} min</span>
                  <button onClick={() => handleDeleteSession(s.id)} className="btn-danger" style={{ padding: '0.35rem 0.55rem' }} aria-label="Delete session">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="empty-state">
          <h3 style={{ color: '#FFFFFF', marginBottom: '0.35rem' }}>No tasks scheduled</h3>
          <p style={{ fontSize: '0.9rem', color: '#94A3B8', marginBottom: '1rem' }}>
            Add a custom task or let Gemini AI build a personalized plan for today.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button onClick={() => setShowAddTask(true)} className="btn-primary btn-sm"><Plus size={14} /><span>Add Task</span></button>
            <button onClick={handleGenerateAiPlan} disabled={generatingPlan} className="btn-secondary btn-sm"><Sparkles size={14} /><span>AI Plan Today</span></button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="glass-panel"
              style={{
                padding: '1.1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                background: task.completed ? 'rgba(16, 185, 129, 0.06)' : undefined,
                border: task.completed ? '1px solid rgba(16, 185, 129, 0.25)' : undefined
              }}
            >
              <button
                onClick={() => toggleTask(task)}
                aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  background: task.completed ? '#10B981' : 'rgba(255,255,255,0.08)',
                  border: task.completed ? '1px solid #10B981' : '1px solid rgba(255,255,255,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {task.completed && <Check size={15} color="#FFFFFF" />}
              </button>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: task.subjectColor, textTransform: 'uppercase' }}>{task.subject}</span>
                  <span className={`badge ${task.priority === 'High' ? 'badge-rose' : task.priority === 'Medium' ? 'badge-blue' : 'badge-amber'}`} style={{ fontSize: '0.62rem' }}>{task.priority}</span>
                  <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{task.scheduledDate}</span>
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: task.completed ? '#94A3B8' : '#FFFFFF', textDecoration: task.completed ? 'line-through' : 'none' }}>
                  {task.title}
                </div>
              </div>

              <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#E2E8F0', fontWeight: 600 }}>{task.durationMinutes} mins</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{task.scheduledTime}</div>
                </div>
                <button onClick={() => deleteTask(task.id)} className="btn-danger" style={{ padding: '0.35rem 0.55rem' }} aria-label="Delete task">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Task Modal */}
      {showAddTask && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
          <div className="glass-panel" style={{ maxWidth: '480px', width: '100%', padding: '2rem', background: '#0F172A' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Add Study Task</h3>
              <button onClick={() => setShowAddTask(false)} style={{ color: '#94A3B8' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Task Title</label>
                <input className="input-field" required placeholder="e.g., Solve 10 Electrostatics problems" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label className="input-label">Subject</label>
                  <select className="input-field" value={newSubject} onChange={(e) => setNewSubject(e.target.value)}>
                    {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Duration (mins)</label>
                  <input type="number" min="5" max="480" className="input-field" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label className="input-label">Date</label>
                  <input type="date" className="input-field" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
                </div>
                <div>
                  <label className="input-label">Priority</label>
                  <select className="input-field" value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="input-label">Time Slot</label>
                <input className="input-field" placeholder="e.g., 05:00 PM - 05:45 PM" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" onClick={() => setShowAddTask(false)} className="btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn-primary btn-sm">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Study Session Modal */}
      {showLogSession && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
          <div className="glass-panel" style={{ maxWidth: '440px', width: '100%', padding: '2rem', background: '#0F172A' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Log Study Session</h3>
              <button onClick={() => setShowLogSession(false)} style={{ color: '#94A3B8' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleLogManualSession} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="input-label">Subject</label>
                <select className="input-field" value={manualSubject} onChange={(e) => setManualSubject(e.target.value)}>
                  {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Topic Studied</label>
                <input className="input-field" placeholder="e.g., Chapter 4 Revision" value={manualTopic} onChange={(e) => setManualTopic(e.target.value)} />
              </div>
              <div>
                <label className="input-label">Duration (Minutes)</label>
                <input type="number" min="1" max="720" required className="input-field" value={manualMinutes} onChange={(e) => setManualMinutes(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" onClick={() => setShowLogSession(false)} className="btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn-primary btn-sm">Log Session</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
