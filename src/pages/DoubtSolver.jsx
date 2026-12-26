import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Sparkles,
  Brain,
  CheckCircle,
  ArrowRight,
  Lightbulb,
  AlertTriangle,
  Trash2,
  Plus
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatRelativeDate } from '../utils/constants';

export default function DoubtSolver({ navigate, initialContext }) {
  const { user } = useAuth();

  const userSubjectNames = (user?.subjects || []).map((s) => s.name);
  const subjectOptions = Array.from(
    new Set([...userSubjectNames, 'Physics', 'Mathematics', 'Chemistry', 'Computer Science', 'General'])
  );

  const [selectedSubject, setSelectedSubject] = useState(
    initialContext?.subject || userSubjectNames[0] || 'General'
  );
  const [inputQuery, setInputQuery] = useState(
    initialContext?.topic ? `Explain ${initialContext.topic} clearly with examples and key formulas.` : ''
  );
  const [doubts, setDoubts] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [backendStatus, setBackendStatus] = useState({ checked: false, online: false, geminiConfigured: false });
  const endRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [health, hist] = await Promise.all([
          apiFetch('/api/health', { skipAuthRedirect: true }),
          apiFetch('/api/doubts')
        ]);
        if (!mounted) return;
        setBackendStatus({ checked: true, online: true, geminiConfigured: Boolean(health.geminiConfigured) });
        setDoubts(hist.doubts || []);
      } catch (err) {
        if (mounted) {
          setBackendStatus({ checked: true, online: false, geminiConfigured: false });
          setError(err.message);
        }
      } finally {
        if (mounted) setLoadingHistory(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [doubts.length, isSending]);

  const handleSend = async () => {
    const question = inputQuery.trim();
    if (question.length < 3) {
      setError('Please enter a complete question (at least 3 characters).');
      return;
    }
    setError('');
    setIsSending(true);
    try {
      const data = await apiFetch('/api/solve-doubt', {
        method: 'POST',
        body: {
          question,
          subject: selectedSubject,
          grade: user?.educationLevel || 'Student'
        }
      });
      setDoubts((prev) => [...prev, data.doubt]);
      setInputQuery('');
      setBackendStatus((prev) => ({ ...prev, online: true, geminiConfigured: true }));
    } catch (err) {
      setError(err.message || 'Unable to generate an answer right now.');
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear your saved doubt conversation history?')) return;
    try {
      await apiFetch('/api/doubts', { method: 'DELETE' });
      setDoubts([]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddToPlanner = async (title, subject) => {
    try {
      await apiFetch('/api/tasks', {
        method: 'POST',
        body: {
          title: `Revise: ${title}`,
          subject,
          durationMinutes: 30,
          priority: 'Medium',
          type: 'Concept Revision'
        }
      });
      setToast('Added topic to your Study Planner.');
      setTimeout(() => setToast(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1080px', margin: '0 auto' }}>
      {/* Header */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.2)' }}>
                <Brain size={22} color="#818CF8" />
              </div>
              <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>AI Academic Doubt Solver</h1>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.2rem' }}>
              Ask any question tailored for {user?.educationLevel}. Conversations are saved privately to your account.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="input-field"
              style={{ width: 'auto', minWidth: '160px', padding: '0.5rem 0.75rem' }}
            >
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
            {doubts.length > 0 && (
              <button onClick={handleClearHistory} className="btn-danger" style={{ padding: '0.5rem 0.8rem' }}>
                <Trash2 size={14} />
                <span>Clear History</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Status */}
        {backendStatus.checked && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              fontSize: '0.82rem',
              background: backendStatus.geminiConfigured ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
              border: backendStatus.geminiConfigured ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.35)',
              color: backendStatus.geminiConfigured ? '#A7F3D0' : '#FDE68A'
            }}
          >
            {backendStatus.geminiConfigured ? (
              <>
                <Sparkles size={15} color="#10B981" />
                <span>Live Google Gemini AI connected and ready.</span>
              </>
            ) : (
              <>
                <AlertTriangle size={15} color="#F59E0B" />
                <span>
                  {backendStatus.online
                    ? 'Backend online, but GEMINI_API_KEY is not configured in .env yet.'
                    : 'Backend server is unreachable. Start it with "npm run server".'}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {toast && (
        <div className="alert-success">
          <CheckCircle size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Conversation Feed */}
      <div
        className="glass-panel"
        style={{
          padding: '1.5rem',
          minHeight: '420px',
          maxHeight: '620px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem'
        }}
      >
        {loadingHistory ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, gap: '0.75rem' }}>
            <div className="spinner" />
            <span style={{ color: '#94A3B8' }}>Loading conversation history...</span>
          </div>
        ) : doubts.length === 0 ? (
          <div className="empty-state" style={{ margin: 'auto 0' }}>
            <Brain size={36} color="#818CF8" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ color: '#FFFFFF', fontSize: '1.15rem', marginBottom: '0.35rem' }}>No doubts asked yet</h3>
            <p style={{ color: '#94A3B8', fontSize: '0.9rem', maxWidth: '480px', margin: '0 auto' }}>
              Select a subject above and type any homework question, proof, derivation, or concept below to receive a live step-by-step AI explanation.
            </p>
          </div>
        ) : (
          doubts.map((item) => {
            const ans = item.answer || {};
            return (
              <React.Fragment key={item.id}>
                {/* User Message */}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div
                    style={{
                      maxWidth: '78%',
                      background: 'linear-gradient(135deg, #4338CA 0%, #6366F1 100%)',
                      padding: '0.95rem 1.2rem',
                      borderRadius: '16px 16px 4px 16px',
                      color: '#FFFFFF'
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', color: '#C7D2FE', marginBottom: '0.25rem', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                      <span>{item.subject}</span>
                      <span>{formatRelativeDate(item.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 500, whiteSpace: 'pre-wrap' }}>{item.question}</div>
                  </div>
                </div>

                {/* AI Response */}
                <div style={{ display: 'flex', gap: '0.85rem', maxWidth: '92%' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #10B981, #06B6D4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Brain size={19} color="#FFFFFF" />
                  </div>

                  <div
                    style={{
                      background: 'rgba(30, 41, 59, 0.75)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      padding: '1.25rem',
                      borderRadius: '4px 16px 16px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem',
                      width: '100%'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.08rem', color: '#FFFFFF' }}>{ans.title}</h3>
                      {ans.modelUsed && (
                        <span className="badge badge-emerald" style={{ fontSize: '0.66rem' }}>
                          {ans.modelUsed}
                        </span>
                      )}
                    </div>

                    {ans.summary && <p style={{ fontSize: '0.9rem', color: '#CBD5E1', lineHeight: 1.55 }}>{ans.summary}</p>}

                    {ans.formula && (
                      <div
                        style={{
                          background: '#0B1120',
                          border: '1px solid rgba(99, 102, 241, 0.3)',
                          borderRadius: '8px',
                          padding: '0.8rem 1rem',
                          fontFamily: 'monospace',
                          color: '#34D399',
                          fontSize: '0.92rem',
                          fontWeight: 600,
                          whiteSpace: 'pre-wrap'
                        }}
                      >
                        {ans.formula}
                      </div>
                    )}

                    {Array.isArray(ans.explanationSteps) && ans.explanationSteps.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        {ans.explanationSteps.map((st, idx) => (
                          <div
                            key={idx}
                            style={{
                              background: 'rgba(15, 23, 42, 0.55)',
                              borderLeft: '3px solid #10B981',
                              padding: '0.6rem 0.85rem',
                              borderRadius: '0 8px 8px 0'
                            }}
                          >
                            <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#E2E8F0', marginBottom: '0.15rem' }}>{st.step}</div>
                            <div style={{ fontSize: '0.83rem', color: '#94A3B8', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{st.detail}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {Array.isArray(ans.keyConcepts) && ans.keyConcepts.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#34D399', fontWeight: 700, marginBottom: '0.35rem' }}>
                          Key Takeaways
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                          {ans.keyConcepts.map((kc, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem', fontSize: '0.82rem', color: '#CBD5E1' }}>
                              <CheckCircle size={14} color="#10B981" style={{ marginTop: '2px', flexShrink: 0 }} />
                              <span>{kc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {ans.quickCheck && (
                      <div
                        style={{
                          background: 'rgba(245, 158, 11, 0.08)',
                          border: '1px solid rgba(245, 158, 11, 0.25)',
                          borderRadius: '8px',
                          padding: '0.7rem 0.85rem',
                          fontSize: '0.82rem',
                          color: '#FDE68A',
                          display: 'flex',
                          gap: '0.5rem'
                        }}
                      >
                        <Lightbulb size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>
                          <strong>Quick Check: </strong>
                          {ans.quickCheck}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
                      <button
                        onClick={() => navigate('quiz', { subject: item.subject, topic: ans.title })}
                        className="btn-primary btn-sm"
                      >
                        <span>Quiz This Topic</span>
                        <ArrowRight size={13} />
                      </button>
                      <button
                        onClick={() => handleAddToPlanner(ans.title || item.question.slice(0, 60), item.subject)}
                        className="btn-secondary btn-sm"
                      >
                        <Plus size={13} />
                        <span>Add to Study Plan</span>
                      </button>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}

        {isSending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#818CF8', fontSize: '0.88rem' }}>
            <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }} />
            <span>Generating step-by-step explanation with Gemini AI...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      {/* Input Bar */}
      <div className="glass-panel" style={{ padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <input
          type="text"
          value={inputQuery}
          disabled={isSending}
          onChange={(e) => {
            setInputQuery(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !isSending) handleSend();
          }}
          placeholder={`Ask a ${selectedSubject} question...`}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#FFFFFF',
            fontSize: '0.95rem',
            fontFamily: 'inherit'
          }}
        />
        <button onClick={handleSend} disabled={isSending || !inputQuery.trim()} className="btn-primary">
          <span>{isSending ? 'Thinking...' : 'Ask AI'}</span>
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}
