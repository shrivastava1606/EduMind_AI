import React, { useState } from 'react';
import {
  Brain,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  LogIn,
  UserPlus,
  AlertTriangle,
  CheckCircle,
  ShieldCheck
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { EDUCATION_LEVELS, COMMON_SUBJECTS } from '../utils/constants';

export default function AuthPage({ mode = 'login', setMode, onSuccess }) {
  const { login, register } = useAuth();
  const isLogin = mode === 'login';

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [educationLevel, setEducationLevel] = useState(EDUCATION_LEVELS[3]);
  const [stream, setStream] = useState('');
  const [targetExam, setTargetExam] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState(['Physics', 'Mathematics', 'Chemistry']);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleSubject = (sub) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((item) => item !== sub) : [...prev, sub]
    );
  };

  const switchMode = (newMode) => {
    setError('');
    setMode(newMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (!isLogin) {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        await login(cleanEmail, password);
      } else {
        await register({
          name: name.trim(),
          email: cleanEmail,
          password,
          educationLevel,
          stream: stream.trim() || 'General',
          targetExam: targetExam.trim(),
          subjects: selectedSubjects
        });
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fade-in"
      style={{
        minHeight: 'calc(100vh - 160px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1.25rem',
        position: 'relative'
      }}
    >
      {/* Subtle Ambient Glow */}
      <div
        style={{
          position: 'absolute',
          top: '10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '620px',
          height: '420px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none'
        }}
      />

      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: isLogin ? '460px' : '560px',
          padding: '2.25rem',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          position: 'relative',
          zIndex: 1
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #6366F1, #8B5CF6, #A855F7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              boxShadow: '0 0 24px rgba(99, 102, 241, 0.5)'
            }}
          >
            <Brain size={28} color="#FFFFFF" />
          </div>
          <h1 style={{ fontSize: '1.65rem', color: '#FFFFFF', marginBottom: '0.35rem' }}>
            {isLogin ? 'Welcome Back' : 'Create Your Account'}
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#94A3B8' }}>
            {isLogin
              ? 'Sign in to access your dashboard, quizzes, study plans, and AI tutor.'
              : 'Set up your personal workspace to track real learning progress.'}
          </p>
        </div>

        {/* Mode Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.35rem',
            padding: '0.3rem',
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '10px',
            marginBottom: '1.5rem'
          }}
        >
          <button
            type="button"
            onClick={() => switchMode('login')}
            style={{
              padding: '0.55rem',
              borderRadius: '7px',
              fontSize: '0.88rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              background: isLogin ? 'var(--primary-gradient)' : 'transparent',
              color: isLogin ? '#FFFFFF' : '#94A3B8'
            }}
          >
            <LogIn size={15} />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            style={{
              padding: '0.55rem',
              borderRadius: '7px',
              fontSize: '0.88rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              background: !isLogin ? 'var(--primary-gradient)' : 'transparent',
              color: !isLogin ? '#FFFFFF' : '#94A3B8'
            }}
          >
            <UserPlus size={15} />
            <span>Create Account</span>
          </button>
        </div>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
            <AlertTriangle size={17} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {!isLogin && (
            <div>
              <label className="input-label" htmlFor="auth-name">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User
                  size={16}
                  color="#64748B"
                  style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="input-field"
                  style={{ paddingLeft: '2.45rem' }}
                />
              </div>
            </div>
          )}

          <div>
            <label className="input-label" htmlFor="auth-email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#64748B"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                style={{ paddingLeft: '2.45rem' }}
              />
            </div>
          </div>

          <div>
            <label className="input-label" htmlFor="auth-password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                color="#64748B"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? 'Enter your password' : 'Minimum 8 characters'}
                className="input-field"
                style={{ paddingLeft: '2.45rem', paddingRight: '2.6rem' }}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  padding: '0.2rem'
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {!isLogin && (
            <>
              <div>
                <label className="input-label" htmlFor="auth-confirm">Confirm Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    color="#64748B"
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="input-field"
                    style={{ paddingLeft: '2.45rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
                <div>
                  <label className="input-label" htmlFor="auth-level">Academic Level</label>
                  <select
                    id="auth-level"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="input-field"
                  >
                    {EDUCATION_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="input-label" htmlFor="auth-stream">Stream / Major</label>
                  <input
                    id="auth-stream"
                    type="text"
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    placeholder="e.g. Science (PCM), B.Tech CS"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="input-label" htmlFor="auth-exam">Target Exam / Goal (Optional)</label>
                <input
                  id="auth-exam"
                  type="text"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  placeholder="e.g. Final Boards, JEE, NEET, Semester Finals"
                  className="input-field"
                />
              </div>

              <div>
                <label className="input-label">Subjects (Editable Later)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {COMMON_SUBJECTS.map((sub) => {
                    const active = selectedSubjects.includes(sub);
                    return (
                      <button
                        type="button"
                        key={sub}
                        onClick={() => toggleSubject(sub)}
                        style={{
                          padding: '0.35rem 0.7rem',
                          borderRadius: '999px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          background: active ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.6)',
                          border: active ? '1px solid #6366F1' : '1px solid rgba(255, 255, 255, 0.1)',
                          color: active ? '#E0E7FF' : '#94A3B8'
                        }}
                      >
                        {active && <CheckCircle size={12} color="#818CF8" />}
                        <span>{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary"
            style={{ width: '100%', padding: '0.85rem', marginTop: '0.35rem', fontSize: '0.98rem' }}
          >
            {submitting ? (
              <span>{isLogin ? 'Signing in...' : 'Creating account...'}</span>
            ) : (
              <>
                {isLogin ? <LogIn size={17} /> : <UserPlus size={17} />}
                <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
              </>
            )}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.5rem',
            paddingTop: '1.1rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            fontSize: '0.78rem',
            color: '#64748B'
          }}
        >
          <ShieldCheck size={14} color="#10B981" />
          <span>Passwords are salted & encrypted with scrypt on the server.</span>
        </div>
      </div>
    </div>
  );
}
