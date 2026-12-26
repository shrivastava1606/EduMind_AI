import React, { useState, useEffect, useRef } from 'react';
import {
  CheckSquare,
  CheckCircle,
  X,
  RotateCcw,
  Trophy,
  ArrowRight,
  AlertTriangle,
  Sparkles
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatRelativeDate, formatDurationSeconds } from '../utils/constants';

export default function SmartQuiz({ navigate, initialContext }) {
  const { user } = useAuth();

  const userSubjectNames = (user?.subjects || []).map((s) => s.name);
  const subjectOptions = Array.from(
    new Set([...userSubjectNames, 'Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science', 'General'])
  );

  const [subject, setSubject] = useState(initialContext?.subject || userSubjectNames[0] || 'Physics');
  const [topic, setTopic] = useState(initialContext?.topic || '');
  const [difficulty, setDifficulty] = useState('Medium');
  const [numQuestions, setNumQuestions] = useState(5);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizError, setQuizError] = useState('');

  // Active quiz state
  const [activeQuiz, setActiveQuiz] = useState(null); // { quizId, subject, topic, difficulty, questions, modelUsed }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const startTimeRef = useRef(0);


  // Completed quiz result from server
  const [attemptResult, setAttemptResult] = useState(null);
  const [weaknessUpdated, setWeaknessUpdated] = useState(null);

  // Real quiz history from DB
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);


  const [isClearingHistory, setIsClearingHistory] = useState(false);
const [historyError, setHistoryError] = useState('');

  const loadHistory = async () => {
    try {
      const data = await apiFetch('/api/quizzes');
      setHistory(data.attempts || []);
    } catch {
      // handled silently
    } finally {
      setLoadingHistory(false);
    }
  };
  const handleClearHistory = async () => {
  const confirmed = window.confirm(
    'Are you sure you want to delete all your AI Smart Quiz history? This cannot be undone.'
  );

  if (!confirmed) return;

  setIsClearingHistory(true);
  setHistoryError('');

  try {
  await apiFetch('/api/quizzes/history', {
  method: 'DELETE',
  credentials: 'include'
});

    setHistory([]);
  } catch (err) {
    setHistoryError(err.message || 'Failed to clear quiz history.');
  } finally {
    setIsClearingHistory(false);
  }
};

  useEffect(() => {
    loadHistory();
  }, []);


 const handleStartQuiz = async (e) => {
  if (e) e.preventDefault();

  const cleanTopic = topic.trim();

  if (!cleanTopic) {
    setQuizError('Please enter a topic to generate a quiz.');
    return;
  }

  const casualMessagePattern =
    /^(hi|hello|hey|hii|heyy|how are you|what's up|whats up|hello its me|hello it's me|good morning|good afternoon|good evening|thanks|thank you)[!.?,\s]*$/i;

  if (casualMessagePattern.test(cleanTopic)) {
    setQuizError('Please enter a valid academic topic.');
    return;
  }

  if (cleanTopic.length < 2) {
    setQuizError('Please enter a valid academic topic.');
    return;
  }

  setQuizError('');
  setIsGenerating(true);
  setAttemptResult(null);
  setWeaknessUpdated(null);
  setAnswers({});
  setCurrentIndex(0);

  try {
    const data = await apiFetch('/api/generate-quiz', {
      method: 'POST',
      body: {
        subject,
        topic: cleanTopic,
        grade: user?.educationLevel || 'High School',
        difficulty,
        numQuestions: Number(numQuestions)
      }
    });

    setActiveQuiz(data);
    startTimeRef.current = Date.now();

  } catch (err) {
    setQuizError(
      err.message || 'Unable to generate quiz. Please try again.'
    );
  } finally {
    setIsGenerating(false);
  }
};

  const handleSelectOption = (optionIndex) => {
    if (answers[currentIndex] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz || isSubmitting) return;
    setIsSubmitting(true);
    setQuizError('');
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    try {
      const data = await apiFetch('/api/quizzes/submit', {
        method: 'POST',
        body: {
          quizId: activeQuiz.quizId,
          answers,
          timeTakenSeconds: elapsedSeconds
        }
      });
      setAttemptResult(data.attempt);
      setWeaknessUpdated(data.weaknessUpdated);
      loadHistory();
    } catch (err) {
      setQuizError(err.message || 'Failed to grade quiz.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!activeQuiz) return;
    if (currentIndex < activeQuiz.questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      handleSubmitQuiz();
    }
  };

  const currentQ = activeQuiz?.questions?.[currentIndex];
  const hasAnsweredCurrent = answers[currentIndex] !== undefined;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '960px', margin: '0 auto' }}>
      {/* Header & Setup */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
          <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(139, 92, 246, 0.2)' }}>
            <CheckSquare size={22} color="#8B5CF6" />
          </div>
          <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>AI Smart Quiz</h1>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
          Generate live multiple-choice quizzes on any topic, calibrated for {user?.educationLevel}. Results automatically update your mastery and weakness tracker.
        </p>

        {!activeQuiz && !attemptResult && (
          <form onSubmit={handleStartQuiz} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', marginTop: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label className="input-label">Subject</label>
                <select className="input-field" value={subject} onChange={(e) => setSubject(e.target.value)}>
                  {subjectOptions.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="input-label">Difficulty</label>
                <select className="input-field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="input-label">Questions</label>
                <select className="input-field" value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))}>
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={8}>8 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
            </div>

            <div>
              <label className="input-label" htmlFor="quiz-topic-input">Topic</label>
              <input
                id="quiz-topic-input"
                type="text"
                className="input-field"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  if (quizError) setQuizError('');
                }}
                placeholder="e.g., Newton's Laws, Integration by Parts, Chemical Bonding, SQL Joins"
                maxLength={120}
              />
            </div>

            {quizError && (
              <div className="alert-error" role="alert">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{quizError}</span>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                Estimated time: ~{Math.ceil((numQuestions * 45) / 60)} min • Live Gemini generation
              </span>
              <button type="submit" disabled={isGenerating || !topic.trim()} className="btn-primary">
                {isGenerating ? (
                  <>
                    <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} />
                    <span>Generating Quiz...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Generate & Start Quiz</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Active Question View */}
      {activeQuiz && !attemptResult && currentQ && (
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge badge-purple">
                Question {currentIndex + 1} of {activeQuiz.questions.length}
              </span>
              <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>{activeQuiz.subject} • {activeQuiz.topic}</span>
            </div>
          </div>

          <h2 style={{ fontSize: '1.2rem', color: '#FFFFFF', lineHeight: 1.5, marginBottom: '1.5rem' }}>
            {currentQ.question}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '1.5rem' }}>
            {currentQ.options.map((opt, optIdx) => {
              const isSelected = answers[currentIndex] === optIdx;
              const isCorrect = optIdx === currentQ.correctIndex;
              let bg = 'rgba(30, 41, 59, 0.55)';
              let border = '1px solid rgba(255, 255, 255, 0.08)';
              let color = '#E2E8F0';
              if (hasAnsweredCurrent) {
                if (isCorrect) {
                  bg = 'rgba(16, 185, 129, 0.16)';
                  border = '1px solid #10B981';
                  color = '#A7F3D0';
                } else if (isSelected) {
                  bg = 'rgba(239, 68, 68, 0.16)';
                  border = '1px solid #EF4444';
                  color = '#FECACA';
                }
              }
              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelectOption(optIdx)}
                  disabled={hasAnsweredCurrent}
                  style={{
                    background: bg,
                    border,
                    borderRadius: '12px',
                    padding: '0.95rem 1.2rem',
                    textAlign: 'left',
                    color,
                    fontSize: '0.94rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    cursor: hasAnsweredCurrent ? 'default' : 'pointer'
                  }}
                >
                  <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#818CF8', flexShrink: 0 }}>
                    {String.fromCharCode(65 + optIdx)}
                  </div>
                  <div style={{ flex: 1 }}>{opt}</div>
                  {hasAnsweredCurrent && isCorrect && <CheckCircle size={19} color="#10B981" />}
                  {hasAnsweredCurrent && isSelected && !isCorrect && <X size={19} color="#EF4444" />}
                </button>
              );
            })}
          </div>

          {hasAnsweredCurrent && (
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(139, 92, 246, 0.3)', borderRadius: '12px', padding: '1.15rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#818CF8', fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.3rem' }}>
                <Sparkles size={15} color="#818CF8" />
                <span>Explanation</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: '#CBD5E1', lineHeight: 1.5 }}>{currentQ.explanation}</p>
            </div>
          )}

          {quizError && <div className="alert-error" style={{ marginBottom: '1rem' }}>{quizError}</div>}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={() => setActiveQuiz(null)} className="btn-secondary btn-sm">Cancel Quiz</button>
            <button onClick={handleNext} disabled={!hasAnsweredCurrent || isSubmitting} className="btn-primary">
              <span>
                {isSubmitting
                  ? 'Grading...'
                  : currentIndex === activeQuiz.questions.length - 1
                  ? 'Submit Quiz'
                  : 'Next Question'}
              </span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Result Screen */}
      {attemptResult && (
        <div className="glass-panel" style={{ padding: '2.25rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div
              style={{
                width: '76px',
                height: '76px',
                borderRadius: '50%',
                background: attemptResult.scorePercent >= 75 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                border: `2px solid ${attemptResult.scorePercent >= 75 ? '#10B981' : '#F59E0B'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}
            >
              <Trophy size={36} color={attemptResult.scorePercent >= 75 ? '#10B981' : '#F59E0B'} />
            </div>
            <h2 style={{ fontSize: '1.85rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>Quiz Completed</h2>
            <p style={{ color: '#94A3B8' }}>{attemptResult.subject} • {attemptResult.topic} ({attemptResult.difficulty})</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: 'rgba(30,41,59,0.6)', padding: '1.15rem', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8', textTransform: 'uppercase' }}>Score</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FFFFFF' }}>
                {attemptResult.correctQuestions} / {attemptResult.totalQuestions}
              </div>
            </div>
            <div style={{ background: 'rgba(30,41,59,0.6)', padding: '1.15rem', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8', textTransform: 'uppercase' }}>Accuracy</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: attemptResult.scorePercent >= 75 ? '#10B981' : '#F59E0B' }}>
                {attemptResult.scorePercent}%
              </div>
            </div>
            <div style={{ background: 'rgba(30,41,59,0.6)', padding: '1.15rem', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8', textTransform: 'uppercase' }}>Time Taken</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#818CF8' }}>
                {formatDurationSeconds(attemptResult.timeTakenSeconds)}
              </div>
            </div>
          </div>

          {weaknessUpdated && (
            <div className={weaknessUpdated.status === 'resolved' ? 'alert-success' : 'alert-error'} style={{ marginBottom: '1.5rem' }}>
              {weaknessUpdated.status === 'resolved' ? <CheckCircle size={17} /> : <AlertTriangle size={17} />}
              <span>
                {weaknessUpdated.status === 'resolved'
                  ? `Great work! "${weaknessUpdated.topic}" has been marked as resolved in Weakness Analysis.`
                  : `"${weaknessUpdated.topic}" has been added to Weakness Analysis (${weaknessUpdated.severity} priority) for focused revision.`}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
            <button
              onClick={() => {
                setAttemptResult(null);
                setActiveQuiz(null);
              }}
              className="btn-secondary"
            >
              <RotateCcw size={15} />
              <span>Take Another Quiz</span>
            </button>
            <button onClick={() => navigate('weakness')} className="btn-primary">
              <span>View Weakness Report</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {/* Full Answer Review */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: '#FFFFFF' }}>Answer Review</h3>
            {attemptResult.results.map((r, i) => (
              <div
                key={i}
                style={{
                  padding: '1rem',
                  borderRadius: '10px',
                  background: 'rgba(15,23,42,0.6)',
                  border: `1px solid ${r.isCorrect ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`
                }}
              >
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.4rem' }}>
                  {i + 1}. {r.question}
                </div>
                <div style={{ fontSize: '0.82rem', color: r.isCorrect ? '#6EE7B7' : '#FCA5A5', marginBottom: '0.25rem' }}>
                  Your answer: {r.selectedIndex !== null ? r.options[r.selectedIndex] : 'Unanswered'}
                  {!r.isCorrect && ` • Correct: ${r.options[r.correctIndex]}`}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{r.explanation}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Quiz History */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '1rem',
  marginBottom: '1rem'
}}>
  <h2 style={{ fontSize: '1.15rem', color: '#FFFFFF' }}>
    Your Quiz History
  </h2>

  {history.length > 0 && (
    <button
      type="button"
      onClick={handleClearHistory}
      disabled={isClearingHistory}
      className="btn-secondary btn-sm"
    >
      {isClearingHistory ? 'Clearing...' : 'Clear History'}
    </button>
  )}
</div>

{historyError && (
  <div className="alert-error" role="alert">
    {historyError}
  </div>
)}
        {loadingHistory ? (
          <div style={{ color: '#94A3B8', fontSize: '0.88rem' }}>Loading quiz history...</div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontSize: '0.9rem', color: '#94A3B8' }}>
              No quiz attempts recorded yet. Generate your first quiz above to get started!
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {history.map((att) => (
              <div
                key={att.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: 'rgba(30, 41, 59, 0.45)',
                  border: '1px solid rgba(255, 255, 255, 0.06)'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#818CF8', fontWeight: 600 }}>
                    {att.subject} • {att.difficulty} • {formatRelativeDate(att.completedAt)}
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#FFFFFF' }}>{att.topic}</div>
                  <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                    {att.correctQuestions}/{att.totalQuestions} correct • Time: {formatDurationSeconds(att.timeTakenSeconds)}
                  </div>
                </div>
                <span
                  className={`badge ${
                    att.scorePercent >= 80 ? 'badge-emerald' : att.scorePercent >= 60 ? 'badge-amber' : 'badge-rose'
                  }`}
                  style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}
                >
                  {att.scorePercent}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
