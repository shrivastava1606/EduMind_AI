import React, { useState } from 'react';
import {
  User,
  Settings,
  Lock,
  Plus,
  Trash2,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  LogOut
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { EDUCATION_LEVELS } from '../utils/constants';

export default function ProfilePage({ onLogout }) {
  const { user, updateProfile, changePassword, updateUserSubjects } = useAuth();

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [educationLevel, setEducationLevel] = useState(user?.educationLevel || EDUCATION_LEVELS[3]);
  const [stream, setStream] = useState(user?.stream || '');
  const [targetExam, setTargetExam] = useState(user?.targetExam || '');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(user?.weeklyGoalHours || 15);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Subject form state
  const [newSubName, setNewSubName] = useState('');
  const [newSubChapters, setNewSubChapters] = useState(10);
  const [newSubTarget, setNewSubTarget] = useState(85);
  const [subjectMsg, setSubjectMsg] = useState({ type: '', text: '' });

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        educationLevel,
        stream: stream.trim(),
        targetExam: targetExam.trim(),
        weeklyGoalHours: Number(weeklyGoalHours)
      });
      setProfileMsg({ type: 'success', text: 'Profile settings saved.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    setSubjectMsg({ type: '', text: '' });
    if (!newSubName.trim()) return;
    try {
      const data = await apiFetch('/api/subjects', {
        method: 'POST',
        body: {
          name: newSubName.trim(),
          totalChapters: Number(newSubChapters) || 0,
          completedChapters: 0,
          gradeTarget: Number(newSubTarget) || 85
        }
      });
      updateUserSubjects(data.subjects);
      setNewSubName('');
      setSubjectMsg({ type: 'success', text: `Added "${data.subject.name}".` });
    } catch (err) {
      setSubjectMsg({ type: 'error', text: err.message });
    }
  };

  const handleUpdateSubjectField = async (subId, updates) => {
    setSubjectMsg({ type: '', text: '' });
    try {
      const data = await apiFetch(`/api/subjects/${subId}`, {
        method: 'PATCH',
        body: updates
      });
      updateUserSubjects(data.subjects);
    } catch (err) {
      setSubjectMsg({ type: 'error', text: err.message });
    }
  };

  const handleDeleteSubject = async (subId) => {
    setSubjectMsg({ type: '', text: '' });
    try {
      const data = await apiFetch(`/api/subjects/${subId}`, { method: 'DELETE' });
      updateUserSubjects(data.subjects);
    } catch (err) {
      setSubjectMsg({ type: 'error', text: err.message });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg({ type: 'success', text: 'Password updated successfully. Other sessions were signed out.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', maxWidth: '960px', margin: '0 auto' }}>
      <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.2)' }}>
            <Settings size={24} color="#818CF8" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>Account Settings</h1>
            <p style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Signed in as {user?.email}</p>
          </div>
        </div>
        <button onClick={onLogout} className="btn-danger">
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Profile Settings */}
      <form onSubmit={handleSaveProfile} className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <User size={19} color="#818CF8" />
          <h2 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Profile & Academic Goals</h2>
        </div>

        {profileMsg.text && (
          <div className={profileMsg.type === 'error' ? 'alert-error' : 'alert-success'}>
            {profileMsg.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
            <span>{profileMsg.text}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div>
            <label className="input-label">Full Name</label>
            <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="input-label">Academic Level</label>
            <select className="input-field" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)}>
              {EDUCATION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="input-label">Stream / Major</label>
            <input className="input-field" value={stream} onChange={(e) => setStream(e.target.value)} placeholder="e.g. Science (PCM)" />
          </div>
          <div>
            <label className="input-label">Target Exam / Goal</label>
            <input className="input-field" value={targetExam} onChange={(e) => setTargetExam(e.target.value)} placeholder="e.g. Final Boards, JEE" />
          </div>
          <div>
            <label className="input-label">Weekly Study Goal (Hours)</label>
            <input
              type="number"
              min="1"
              max="120"
              className="input-field"
              value={weeklyGoalHours}
              onChange={(e) => setWeeklyGoalHours(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={savingProfile} className="btn-primary btn-sm">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Subjects Manager */}
      <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BookOpen size={19} color="#06B6D4" />
          <h2 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Your Subjects & Syllabus</h2>
        </div>

        {subjectMsg.text && (
          <div className={subjectMsg.type === 'error' ? 'alert-error' : 'alert-success'}>
            {subjectMsg.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
            <span>{subjectMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleAddSubject} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
          <div>
            <label className="input-label">Subject Name</label>
            <input
              className="input-field"
              placeholder="e.g. Physics, Data Structures"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
            />
          </div>
          <div>
            <label className="input-label">Total Chapters</label>
            <input
              type="number"
              min="0"
              max="200"
              className="input-field"
              value={newSubChapters}
              onChange={(e) => setNewSubChapters(e.target.value)}
            />
          </div>
          <div>
            <label className="input-label">Target %</label>
            <input
              type="number"
              min="1"
              max="100"
              className="input-field"
              value={newSubTarget}
              onChange={(e) => setNewSubTarget(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" style={{ height: '43px' }}>
            <Plus size={16} />
            <span>Add</span>
          </button>
        </form>

        {(user?.subjects || []).length === 0 ? (
          <div className="empty-state">
            <p style={{ fontSize: '0.9rem', color: '#94A3B8' }}>
              No subjects added yet. Add the subjects you are studying to track chapters, mastery, and targets.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {user.subjects.map((sub) => (
              <div
                key={sub.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  background: 'rgba(30, 41, 59, 0.5)',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <div style={{ width: '12px', height: '12px', borderRadius: '4px', background: sub.color }} />
                <div style={{ flex: '1 1 160px', fontWeight: 600, color: '#FFFFFF' }}>{sub.name}</div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#94A3B8' }}>
                  <span>Done:</span>
                  <input
                    type="number"
                    min="0"
                    max={sub.totalChapters || 200}
                    defaultValue={sub.completedChapters}
                    onBlur={(e) => handleUpdateSubjectField(sub.id, { completedChapters: Number(e.target.value) })}
                    className="input-field"
                    style={{ width: '68px', padding: '0.35rem 0.5rem', fontSize: '0.82rem' }}
                  />
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#94A3B8' }}>
                  <span>Total:</span>
                  <input
                    type="number"
                    min="0"
                    max="200"
                    defaultValue={sub.totalChapters}
                    onBlur={(e) => handleUpdateSubjectField(sub.id, { totalChapters: Number(e.target.value) })}
                    className="input-field"
                    style={{ width: '68px', padding: '0.35rem 0.5rem', fontSize: '0.82rem' }}
                  />
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#94A3B8' }}>
                  <span>Target %:</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    defaultValue={sub.gradeTarget}
                    onBlur={(e) => handleUpdateSubjectField(sub.id, { gradeTarget: Number(e.target.value) })}
                    className="input-field"
                    style={{ width: '68px', padding: '0.35rem 0.5rem', fontSize: '0.82rem' }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleDeleteSubject(sub.id)}
                  className="btn-danger"
                  style={{ padding: '0.4rem 0.65rem' }}
                  aria-label={`Remove ${sub.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Password Change */}
      <form onSubmit={handleChangePassword} className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Lock size={19} color="#F59E0B" />
          <h2 style={{ fontSize: '1.2rem', color: '#FFFFFF' }}>Change Password</h2>
        </div>

        {passwordMsg.text && (
          <div className={passwordMsg.type === 'error' ? 'alert-error' : 'alert-success'}>
            {passwordMsg.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
            <span>{passwordMsg.text}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div>
            <label className="input-label">Current Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="input-field"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="input-label">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              className="input-field"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="input-label">Confirm New Password</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              className="input-field"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={savingPassword} className="btn-primary btn-sm">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
