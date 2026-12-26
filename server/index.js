import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { initDb, getDb, updateDb } from './db.js';
import {
  hashPassword,
  verifyPassword,
  createSession,
  revokeSession,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth,
  createRateLimiter,
  hashToken
} from './auth.js';
import {
  pickSubjectColor,
  todayIso,
  recordActiveDay,
  buildDashboardData,
  buildProgressData
} from './analytics.js';
import {
  isGeminiConfigured,
  getCandidateModels,
  solveAcademicDoubt,
  generateSmartQuiz,
  generatePersonalizedStudyPlan
} from './gemini.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / Vite proxy requests
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

// Simple email format validator
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const authLimiter = createRateLimiter({ maxAttempts: 25, windowMs: 15 * 60 * 1000 });

// ==================== HEALTH CHECK ====================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'EduMind AI Backend',
    geminiConfigured: isGeminiConfigured(),
    model: getCandidateModels()[0]
  });
});

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const educationLevel = String(req.body?.educationLevel || 'Class 12 - Senior Secondary').trim().slice(0, 80);
    const stream = String(req.body?.stream || 'General').trim().slice(0, 80);
    const targetExam = String(req.body?.targetExam || '').trim().slice(0, 80);
    const rawSubjects = Array.isArray(req.body?.subjects) ? req.body.subjects : [];

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const db = getDb();
    if (db.users.some((u) => u.email === email)) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const { salt, hash } = await hashPassword(password);
    const nowIso = new Date().toISOString();

    const uniqueSubjectNames = [];
    for (const s of rawSubjects) {
      const subName = String(typeof s === 'string' ? s : s?.name || '').trim().slice(0, 50);
      if (subName && !uniqueSubjectNames.some((n) => n.toLowerCase() === subName.toLowerCase())) {
        uniqueSubjectNames.push(subName);
      }
    }

    const subjects = uniqueSubjectNames.slice(0, 12).map((subName) => ({
      id: `sub-${crypto.randomUUID()}`,
      name: subName,
      color: pickSubjectColor(subName),
      completedChapters: 0,
      totalChapters: 10,
      gradeTarget: 85
    }));

    const newUser = {
      id: `usr-${crypto.randomUUID()}`,
      name: name.slice(0, 80),
      email,
      passwordHash: hash,
      passwordSalt: salt,
      educationLevel,
      stream,
      targetExam,
      weeklyGoalHours: 15,
      subjects,
      activeDays: [todayIso()],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    await updateDb((store) => {
      store.users.push(newUser);
    });

    const { token } = await createSession(newUser.id);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: sanitizeUser(newUser),
      message: 'Account created successfully.'
    });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    return res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({ error: 'Please enter both your email and password.' });
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await updateDb((store) => {
      const target = store.users.find((u) => u.id === user.id);
      if (target) {
        recordActiveDay(target);
        target.updatedAt = new Date().toISOString();
      }
    });

    const { token } = await createSession(user.id);
    setSessionCookie(res, token);

    return res.json({
      user: sanitizeUser(user),
      message: 'Signed in successfully.'
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    return res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const cookies = (req.headers.cookie || '').split(';');
    for (const c of cookies) {
      const idx = c.indexOf('=');
      if (idx === -1) continue;
      if (c.slice(0, idx).trim() === 'edumind_session') {
        const token = decodeURIComponent(c.slice(idx + 1).trim());
        await revokeSession(token);
      }
    }
    clearSessionCookie(res);
    return res.json({ message: 'Signed out successfully.' });
  } catch (err) {
    console.error('[Auth] Logout error:', err);
    clearSessionCookie(res);
    return res.json({ message: 'Signed out.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

app.patch('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const name = req.body?.name !== undefined ? String(req.body.name).trim() : undefined;
    const educationLevel = req.body?.educationLevel !== undefined ? String(req.body.educationLevel).trim().slice(0, 80) : undefined;
    const stream = req.body?.stream !== undefined ? String(req.body.stream).trim().slice(0, 80) : undefined;
    const targetExam = req.body?.targetExam !== undefined ? String(req.body.targetExam).trim().slice(0, 80) : undefined;
    const weeklyGoalHours = req.body?.weeklyGoalHours !== undefined ? Number(req.body.weeklyGoalHours) : undefined;

    if (name !== undefined && name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (weeklyGoalHours !== undefined && (Number.isNaN(weeklyGoalHours) || weeklyGoalHours < 1 || weeklyGoalHours > 120)) {
      return res.status(400).json({ error: 'Weekly study goal must be between 1 and 120 hours.' });
    }

    const updatedUser = await updateDb((db) => {
      const target = db.users.find((u) => u.id === req.user.id);
      if (!target) return null;
      if (name !== undefined) target.name = name.slice(0, 80);
      if (educationLevel !== undefined) target.educationLevel = educationLevel;
      if (stream !== undefined) target.stream = stream;
      if (targetExam !== undefined) target.targetExam = targetExam;
      if (weeklyGoalHours !== undefined) target.weeklyGoalHours = Math.round(weeklyGoalHours);
      target.updatedAt = new Date().toISOString();
      return target;
    });

    return res.json({ user: sanitizeUser(updatedUser), message: 'Profile updated.' });
  } catch (err) {
    console.error('[Profile] Update error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Please provide both current and new passwords.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    }

    const valid = await verifyPassword(currentPassword, req.user.passwordSalt, req.user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const { salt, hash } = await hashPassword(newPassword);
    const keepTokenHash = hashToken(req.sessionToken);

    await updateDb((db) => {
      const target = db.users.find((u) => u.id === req.user.id);
      if (target) {
        target.passwordSalt = salt;
        target.passwordHash = hash;
        target.updatedAt = new Date().toISOString();
      }
      // Revoke all other sessions for security
      db.sessions = db.sessions.filter(
        (s) => s.userId !== req.user.id || s.tokenHash === keepTokenHash
      );
    });

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[Auth] Change password error:', err);
    return res.status(500).json({ error: 'Could not update password.' });
  }
});

// ==================== SUBJECT MANAGEMENT ====================
app.get('/api/subjects', requireAuth, (req, res) => {
  res.json({ subjects: req.user.subjects || [] });
});

app.post('/api/subjects', requireAuth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim().slice(0, 50);
    const totalChapters = Math.min(200, Math.max(0, Number(req.body?.totalChapters) || 0));
    const completedChapters = Math.min(totalChapters, Math.max(0, Number(req.body?.completedChapters) || 0));
    const gradeTarget = Math.min(100, Math.max(1, Number(req.body?.gradeTarget) || 85));

    if (!name) {
      return res.status(400).json({ error: 'Subject name is required.' });
    }

    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.user.id);
      if (!Array.isArray(user.subjects)) user.subjects = [];
      if (user.subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
        return { duplicate: true };
      }
      const subject = {
        id: `sub-${crypto.randomUUID()}`,
        name,
        color: pickSubjectColor(name),
        totalChapters,
        completedChapters,
        gradeTarget
      };
      user.subjects.push(subject);
      user.updatedAt = new Date().toISOString();
      return { subject, user };
    });

    if (result.duplicate) {
      return res.status(409).json({ error: 'You already added this subject.' });
    }

    return res.status(201).json({ subject: result.subject, subjects: result.user.subjects });
  } catch (err) {
    console.error('[Subjects] Create error:', err);
    return res.status(500).json({ error: 'Failed to add subject.' });
  }
});

app.patch('/api/subjects/:id', requireAuth, async (req, res) => {
  try {
    const subjectId = req.params.id;
    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.user.id);
      const sub = (user.subjects || []).find((s) => s.id === subjectId);
      if (!sub) return null;

      if (req.body?.name !== undefined) {
        const clean = String(req.body.name).trim().slice(0, 50);
        if (clean) sub.name = clean;
      }
      if (req.body?.totalChapters !== undefined) {
        sub.totalChapters = Math.min(200, Math.max(0, Number(req.body.totalChapters) || 0));
      }
      if (req.body?.completedChapters !== undefined) {
        const raw = Math.max(0, Number(req.body.completedChapters) || 0);
        sub.completedChapters = sub.totalChapters > 0 ? Math.min(sub.totalChapters, raw) : raw;
      }
      if (req.body?.gradeTarget !== undefined) {
        sub.gradeTarget = Math.min(100, Math.max(1, Number(req.body.gradeTarget) || 85));
      }
      user.updatedAt = new Date().toISOString();
      return { subject: sub, subjects: user.subjects };
    });

    if (!result) return res.status(404).json({ error: 'Subject not found.' });
    return res.json(result);
  } catch (err) {
    console.error('[Subjects] Update error:', err);
    return res.status(500).json({ error: 'Failed to update subject.' });
  }
});

app.delete('/api/subjects/:id', requireAuth, async (req, res) => {
  try {
    const subjectId = req.params.id;
    const result = await updateDb((db) => {
      const user = db.users.find((u) => u.id === req.user.id);
      const before = (user.subjects || []).length;
      user.subjects = (user.subjects || []).filter((s) => s.id !== subjectId);
      if (user.subjects.length === before) return null;
      user.updatedAt = new Date().toISOString();
      return user.subjects;
    });
    if (!result) return res.status(404).json({ error: 'Subject not found.' });
    return res.json({ subjects: result });
  } catch (err) {
    console.error('[Subjects] Delete error:', err);
    return res.status(500).json({ error: 'Failed to delete subject.' });
  }
});

// ==================== DASHBOARD & PROGRESS ====================
app.get('/api/dashboard', requireAuth, (req, res) => {
  const data = buildDashboardData(getDb(), req.user);
  return res.json(data);
});

app.get('/api/progress', requireAuth, (req, res) => {
  const data = buildProgressData(getDb(), req.user);
  return res.json(data);
});

// ==================== STUDY TASKS (PLANNER) ====================
app.get('/api/tasks', requireAuth, (req, res) => {
  const tasks = getDb()
    .tasks.filter((t) => t.userId === req.user.id)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  res.json({ tasks });
});

app.post('/api/tasks', requireAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 160);
    const subject = String(req.body?.subject || 'General').trim().slice(0, 60);
    const durationMinutes = Math.min(480, Math.max(5, Number(req.body?.durationMinutes) || 45));
    const priority = ['High', 'Medium', 'Low'].includes(req.body?.priority) ? req.body.priority : 'Medium';
    const scheduledDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.scheduledDate || '')
      ? req.body.scheduledDate
      : todayIso();
    const scheduledTime = String(req.body?.scheduledTime || 'Flexible today').trim().slice(0, 40);
    const type = String(req.body?.type || 'Study Task').trim().slice(0, 40);

    if (!title) {
      return res.status(400).json({ error: 'Task title is required.' });
    }

    const task = {
      id: `task-${crypto.randomUUID()}`,
      userId: req.user.id,
      title,
      subject,
      subjectColor: pickSubjectColor(subject, req.user.subjects),
      scheduledDate,
      scheduledTime,
      durationMinutes,
      priority,
      type,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString()
    };

    await updateDb((db) => {
      db.tasks.push(task);
      const user = db.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user);
    });

    return res.status(201).json({ task });
  } catch (err) {
    console.error('[Tasks] Create error:', err);
    return res.status(500).json({ error: 'Failed to create task.' });
  }
});

app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
  try {
    const taskId = req.params.id;
    const updated = await updateDb((db) => {
      const task = db.tasks.find((t) => t.id === taskId && t.userId === req.user.id);
      if (!task) return null;

      if (req.body?.title !== undefined) {
        const clean = String(req.body.title).trim().slice(0, 160);
        if (clean) task.title = clean;
      }
      if (req.body?.subject !== undefined) {
        task.subject = String(req.body.subject).trim().slice(0, 60) || task.subject;
        task.subjectColor = pickSubjectColor(task.subject, req.user.subjects);
      }
      if (req.body?.durationMinutes !== undefined) {
        task.durationMinutes = Math.min(480, Math.max(5, Number(req.body.durationMinutes) || task.durationMinutes));
      }
      if (req.body?.priority !== undefined && ['High', 'Medium', 'Low'].includes(req.body.priority)) {
        task.priority = req.body.priority;
      }
      if (req.body?.scheduledDate !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(req.body.scheduledDate)) {
        task.scheduledDate = req.body.scheduledDate;
      }
      if (req.body?.scheduledTime !== undefined) {
        task.scheduledTime = String(req.body.scheduledTime).trim().slice(0, 40);
      }
      if (req.body?.type !== undefined) {
        task.type = String(req.body.type).trim().slice(0, 40);
      }
      if (req.body?.completed !== undefined) {
        const wasCompleted = task.completed;
        const nowCompleted = Boolean(req.body.completed);
        task.completed = nowCompleted;
        task.completedAt = nowCompleted ? new Date().toISOString() : null;

        if (!wasCompleted && nowCompleted) {
          const user = db.users.find((u) => u.id === req.user.id);
          if (user) recordActiveDay(user);
        }
      }
      return task;
    });

    if (!updated) return res.status(404).json({ error: 'Task not found.' });
    return res.json({ task: updated });
  } catch (err) {
    console.error('[Tasks] Update error:', err);
    return res.status(500).json({ error: 'Failed to update task.' });
  }
});

app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
  try {
    const taskId = req.params.id;
    const deleted = await updateDb((db) => {
      const idx = db.tasks.findIndex((t) => t.id === taskId && t.userId === req.user.id);
      if (idx === -1) return false;
      db.tasks.splice(idx, 1);
      return true;
    });
    if (!deleted) return res.status(404).json({ error: 'Task not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    console.error('[Tasks] Delete error:', err);
    return res.status(500).json({ error: 'Failed to delete task.' });
  }
});

app.post('/api/tasks/generate-plan', requireAuth, async (req, res) => {
  try {
    const availableMinutes = Math.min(600, Math.max(45, Number(req.body?.availableMinutes) || 180));
    const db = getDb();
    const weakTopics = db.weaknesses.filter((w) => w.userId === req.user.id && w.status !== 'resolved');

    const { tasks: generated, modelUsed } = await generatePersonalizedStudyPlan({
      grade: req.user.educationLevel,
      stream: req.user.stream,
      targetExam: req.user.targetExam,
      subjects: req.user.subjects || [],
      weakTopics,
      availableMinutes
    });

    const today = todayIso();
    const createdTasks = generated.map((g) => ({
      id: `task-${crypto.randomUUID()}`,
      userId: req.user.id,
      title: g.title,
      subject: g.subject,
      subjectColor: pickSubjectColor(g.subject, req.user.subjects),
      scheduledDate: today,
      scheduledTime: g.scheduledTime,
      durationMinutes: g.durationMinutes,
      priority: g.priority,
      type: g.type,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString()
    }));

    await updateDb((store) => {
      store.tasks.push(...createdTasks);
      const user = store.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user);
    });

    return res.status(201).json({ tasks: createdTasks, modelUsed });
  } catch (err) {
    if (err.code === 'API_KEY_MISSING') {
      return res.status(503).json({
        error: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured in the server .env file.'
      });
    }
    console.error('[Planner] AI generation error:', err);
    return res.status(500).json({ error: err.message || 'Unable to generate study plan right now.' });
  }
});

// ==================== STUDY SESSIONS ====================
app.get('/api/study-sessions', requireAuth, (req, res) => {
  const sessions = getDb()
    .studySessions.filter((s) => s.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ sessions });
});

app.post('/api/study-sessions', requireAuth, async (req, res) => {
  try {
    const subject = String(req.body?.subject || 'General').trim().slice(0, 60);
    const topic = String(req.body?.topic || 'Focused Study').trim().slice(0, 120);
    const durationMinutes = Math.min(720, Math.max(1, Math.round(Number(req.body?.durationMinutes) || 0)));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.date || '') ? req.body.date : todayIso();
    const source = ['manual', 'timer'].includes(req.body?.source) ? req.body.source : 'manual';

    if (!durationMinutes) {
      return res.status(400).json({ error: 'Duration must be at least 1 minute.' });
    }

    const session = {
      id: `sess-${crypto.randomUUID()}`,
      userId: req.user.id,
      subject,
      topic,
      durationMinutes,
      date,
      source,
      createdAt: new Date().toISOString()
    };

    await updateDb((db) => {
      db.studySessions.push(session);
      const user = db.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user, date);
    });

    return res.status(201).json({ session });
  } catch (err) {
    console.error('[StudySessions] Create error:', err);
    return res.status(500).json({ error: 'Failed to log study session.' });
  }
});

app.delete('/api/study-sessions/:id', requireAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const deleted = await updateDb((db) => {
      const idx = db.studySessions.findIndex((s) => s.id === id && s.userId === req.user.id);
      if (idx === -1) return false;
      db.studySessions.splice(idx, 1);
      return true;
    });
    if (!deleted) return res.status(404).json({ error: 'Study session not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    console.error('[StudySessions] Delete error:', err);
    return res.status(500).json({ error: 'Failed to delete study session.' });
  }
});

// ==================== AI DOUBT SOLVER ====================
app.get('/api/doubts', requireAuth, (req, res) => {
  const doubts = getDb()
    .doubts.filter((d) => d.userId === req.user.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  res.json({ doubts });
});

app.delete('/api/doubts', requireAuth, async (req, res) => {
  await updateDb((db) => {
    db.doubts = db.doubts.filter((d) => d.userId !== req.user.id);
  });
  res.json({ cleared: true });
});

app.post('/api/solve-doubt', requireAuth, async (req, res) => {
  try {
    const question = String(req.body?.question || req.body?.query || '').trim();
    const subject = String(req.body?.subject || req.user.subjects?.[0]?.name || 'General').trim().slice(0, 80);
    const grade = String(req.body?.grade || req.body?.level || req.user.educationLevel || 'Student').trim().slice(0, 80);

    if (question.length < 3) {
      return res.status(400).json({ error: 'Please ask a complete question (at least 3 characters).' });
    }

    const answer = await solveAcademicDoubt({ question, subject, grade });

    const entry = {
      id: `doubt-${crypto.randomUUID()}`,
      userId: req.user.id,
      subject,
      question,
      answer,
      createdAt: new Date().toISOString()
    };

    await updateDb((db) => {
      db.doubts.push(entry);
      const user = db.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user);
    });

    return res.json({ doubt: entry, ...answer });
  } catch (err) {
    if (err.code === 'API_KEY_MISSING') {
      return res.status(503).json({
        error: 'API_KEY_MISSING',
        message: 'GEMINI_API_KEY is not configured in the backend .env file.'
      });
    }
    console.error('[DoubtSolver] Error:', err);
    return res.status(500).json({
      error: 'AI_GENERATION_FAILED',
      message: err.message || 'Unable to answer right now. Please try again.'
    });
  }
});

// ==================== SMART QUIZ ====================
app.get('/api/quizzes', requireAuth, (req, res) => {
  const attempts = getDb()
    .quizAttempts.filter((a) => a.userId === req.user.id)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  res.json({ attempts });
});
// Clear the logged-in user's Smart Quiz history
app.delete('/api/quizzes/history', requireAuth, async (req, res) => {
  try {
    const deletedCount = await updateDb((db) => {
      const userAttempts = db.quizAttempts.filter(
        (attempt) => attempt.userId === req.user.id
      );

      const quizIds = new Set(
        userAttempts.map((attempt) => attempt.quizId)
      );

      // Delete only this user's quiz attempts
      for (let i = db.quizAttempts.length - 1; i >= 0; i--) {
        if (db.quizAttempts[i].userId === req.user.id) {
          db.quizAttempts.splice(i, 1);
        }
      }

      // Delete the corresponding completed quiz records
      for (let i = db.quizzes.length - 1; i >= 0; i--) {
        const quiz = db.quizzes[i];

        if (
          quiz.userId === req.user.id &&
          quizIds.has(quiz.id)
        ) {
          db.quizzes.splice(i, 1);
        }
      }

      return userAttempts.length;
    });

    return res.json({
      success: true,
      deletedCount,
      message: 'Quiz history cleared successfully.'
    });
  } catch (err) {
    console.error('[SmartQuiz] Clear history error:', err);
    return res.status(500).json({
      error: 'Failed to clear quiz history.'
    });
  }
});

app.post('/api/generate-quiz', requireAuth, async (req, res) => {
  try {
    const subject = String(req.body?.subject || req.user.subjects?.[0]?.name || 'General').trim().slice(0, 80);
    const topic = String(req.body?.topic || '').trim().slice(0, 120);
    const grade = String(req.body?.grade || req.user.educationLevel || 'High School').trim().slice(0, 80);
    const difficulty = ['Easy', 'Medium', 'Hard'].includes(req.body?.difficulty) ? req.body.difficulty : 'Medium';
    const numQuestions = Math.min(10, Math.max(3, Number(req.body?.numQuestions) || 5));

  const casualMessagePattern =
  /^(?:hi+|hello+|hey+|how are you|how are u|what(?:'s| is) up|hello[, ]*(?:it's|its) me|good morning|good afternoon|good evening|thanks|thank you)[\s!.,?]*$/i;

if (topic.length < 2 || casualMessagePattern.test(topic)) {
  return res.status(400).json({
    error: 'Please enter a valid academic topic.'
  });
}
    const { questions, modelUsed } = await generateSmartQuiz({
      subject,
      topic,
      grade,
      difficulty,
      numQuestions
    });

    const quizRecord = {
      id: `quiz-${crypto.randomUUID()}`,
      userId: req.user.id,
      subject,
      topic,
      grade,
      difficulty,
      questions,
      status: 'generated',
      modelUsed,
      createdAt: new Date().toISOString()
    };

    await updateDb((db) => {
      db.quizzes.push(quizRecord);
      const user = db.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user);
    });

    // Return questions (including explanation for immediate feedback on answer selection)
    return res.json({
      quizId: quizRecord.id,
      subject,
      topic,
      difficulty,
      modelUsed,
      questions: quizRecord.questions
    });
  } catch (err) {
        if (err.code === 'INVALID_QUIZ_TOPIC') {
      return res.status(400).json({
        error: 'Please enter a valid academic topic.'
      });
    }

    console.error('[SmartQuiz] Generate error:', err);
    return res.status(500).json({
      error: err.message || 'Unable to generate quiz right now. Please try again.'
    });
  }
});

app.post('/api/quizzes/submit', requireAuth, async (req, res) => {
  try {
    const quizId = String(req.body?.quizId || '');
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const timeTakenSeconds = Math.max(0, Math.min(7200, Math.round(Number(req.body?.timeTakenSeconds) || 0)));

    const result = await updateDb((db) => {
      const quiz = db.quizzes.find((q) => q.id === quizId && q.userId === req.user.id);
      if (!quiz) return null;

      let correctQuestions = 0;
      const detailedResults = quiz.questions.map((q, idx) => {
        const rawSel = answers[idx] !== undefined ? answers[idx] : answers[String(idx)];
        const selectedIndex =
          rawSel !== undefined && rawSel !== null && Number.isInteger(Number(rawSel))
            ? Number(rawSel)
            : null;
        const isCorrect = selectedIndex === q.correctIndex;
        if (isCorrect) correctQuestions += 1;
        return {
          question: q.question,
          options: q.options,
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: q.explanation
        };
      });

      const totalQuestions = quiz.questions.length;
      const scorePercent = totalQuestions > 0 ? Math.round((correctQuestions / totalQuestions) * 100) : 0;
      const nowIso = new Date().toISOString();

      quiz.status = 'completed';

      const attempt = {
        id: `att-${crypto.randomUUID()}`,
        userId: req.user.id,
        quizId: quiz.id,
        subject: quiz.subject,
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        totalQuestions,
        correctQuestions,
        scorePercent,
        timeTakenSeconds,
        results: detailedResults,
        completedAt: nowIso
      };
      db.quizAttempts.push(attempt);

      // Record study time from quiz automatically (at least 1 minute)
      const quizMinutes = Math.max(1, Math.round(timeTakenSeconds / 60));
      db.studySessions.push({
        id: `sess-${crypto.randomUUID()}`,
        userId: req.user.id,
        subject: quiz.subject,
        topic: `Quiz: ${quiz.topic}`,
        durationMinutes: quizMinutes,
        date: todayIso(),
        source: 'quiz',
        createdAt: nowIso
      });

      // Automatically update Weakness Diagnostics based on real performance
      const existingWeak = db.weaknesses.find(
        (w) =>
          w.userId === req.user.id &&
          w.subject.toLowerCase() === quiz.subject.toLowerCase() &&
          w.topic.toLowerCase() === quiz.topic.toLowerCase()
      );
      const wrongCount = totalQuestions - correctQuestions;

      let weaknessUpdated = null;
      if (scorePercent < 75) {
        const severity = scorePercent < 55 ? 'High' : 'Medium';
        const mistakePattern = `Scored ${correctQuestions}/${totalQuestions} (${scorePercent}%) on ${quiz.difficulty} difficulty. ${wrongCount} question(s) missed.`;
        if (existingWeak) {
          existingWeak.accuracyPercent = scorePercent;
          existingWeak.attemptsCount = (existingWeak.attemptsCount || 1) + 1;
          existingWeak.incorrectCount = (existingWeak.incorrectCount || 0) + wrongCount;
          existingWeak.severity = severity;
          existingWeak.status = 'active';
          existingWeak.mistakePattern = mistakePattern;
          existingWeak.lastTestedAt = nowIso;
          existingWeak.updatedAt = nowIso;
          weaknessUpdated = existingWeak;
        } else {
          const newWeak = {
            id: `weak-${crypto.randomUUID()}`,
            userId: req.user.id,
            subject: quiz.subject,
            subjectColor: pickSubjectColor(quiz.subject, req.user.subjects),
            topic: quiz.topic,
            accuracyPercent: scorePercent,
            attemptsCount: 1,
            incorrectCount: wrongCount,
            severity,
            mistakePattern,
            recommendedMinutes: severity === 'High' ? 45 : 30,
            status: 'active',
            lastTestedAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso
          };
          db.weaknesses.push(newWeak);
          weaknessUpdated = newWeak;
        }
      } else if (existingWeak && scorePercent >= 80) {
        existingWeak.accuracyPercent = scorePercent;
        existingWeak.attemptsCount = (existingWeak.attemptsCount || 1) + 1;
        existingWeak.status = 'resolved';
        existingWeak.mistakePattern = `Mastered with ${scorePercent}% score on ${quiz.difficulty} quiz.`;
        existingWeak.lastTestedAt = nowIso;
        existingWeak.updatedAt = nowIso;
        weaknessUpdated = existingWeak;
      }

      const user = db.users.find((u) => u.id === req.user.id);
      if (user) recordActiveDay(user);

      return { attempt, weaknessUpdated };
    });

    if (!result) {
      return res.status(404).json({ error: 'Quiz session not found.' });
    }

    return res.json(result);
  } catch (err) {
    console.error('[SmartQuiz] Submit error:', err);
    return res.status(500).json({ error: 'Failed to submit quiz.' });
  }
});

// ==================== WEAKNESS ANALYSIS ====================
app.get('/api/weaknesses', requireAuth, (req, res) => {
  const weaknesses = getDb()
    .weaknesses.filter((w) => w.userId === req.user.id)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      if (a.severity !== b.severity) return a.severity === 'High' ? -1 : 1;
      return a.accuracyPercent - b.accuracyPercent;
    });
  res.json({ weaknesses });
});

app.post('/api/weaknesses', requireAuth, async (req, res) => {
  try {
    const subject = String(req.body?.subject || 'General').trim().slice(0, 60);
    const topic = String(req.body?.topic || '').trim().slice(0, 120);
    const severity = ['High', 'Medium'].includes(req.body?.severity) ? req.body.severity : 'Medium';
    const note = String(req.body?.mistakePattern || 'Manually flagged for focused revision.').trim().slice(0, 240);
    const recommendedMinutes = Math.min(240, Math.max(10, Number(req.body?.recommendedMinutes) || 30));

    if (!topic) {
      return res.status(400).json({ error: 'Topic name is required.' });
    }

    const nowIso = new Date().toISOString();
    const item = {
      id: `weak-${crypto.randomUUID()}`,
      userId: req.user.id,
      subject,
      subjectColor: pickSubjectColor(subject, req.user.subjects),
      topic,
      accuracyPercent: 0,
      attemptsCount: 0,
      incorrectCount: 0,
      severity,
      mistakePattern: note,
      recommendedMinutes,
      status: 'active',
      lastTestedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    await updateDb((db) => {
      db.weaknesses.push(item);
    });
    return res.status(201).json({ weakness: item });
  } catch (err) {
    console.error('[Weakness] Create error:', err);
    return res.status(500).json({ error: 'Failed to add focus topic.' });
  }
});

app.patch('/api/weaknesses/:id', requireAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const updated = await updateDb((db) => {
      const w = db.weaknesses.find((x) => x.id === id && x.userId === req.user.id);
      if (!w) return null;
      if (req.body?.status && ['active', 'resolved'].includes(req.body.status)) {
        w.status = req.body.status;
      }
      if (req.body?.severity && ['High', 'Medium'].includes(req.body.severity)) {
        w.severity = req.body.severity;
      }
      w.updatedAt = new Date().toISOString();
      return w;
    });
    if (!updated) return res.status(404).json({ error: 'Weakness record not found.' });
    return res.json({ weakness: updated });
  } catch (err) {
    console.error('[Weakness] Update error:', err);
    return res.status(500).json({ error: 'Failed to update weakness.' });
  }
});

app.delete('/api/weaknesses/:id', requireAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const deleted = await updateDb((db) => {
      const idx = db.weaknesses.findIndex((x) => x.id === id && x.userId === req.user.id);
      if (idx === -1) return false;
      db.weaknesses.splice(idx, 1);
      return true;
    });
    if (!deleted) return res.status(404).json({ error: 'Weakness record not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    console.error('[Weakness] Delete error:', err);
    return res.status(500).json({ error: 'Failed to delete weakness.' });
  }
});

// Unknown API route handler
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Production: serve built React frontend if dist/ exists
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Seed default account if not already present (password is salted & scrypt-hashed)
async function seedDefaultAccount() {
  const defaultEmail = String(process.env.ADMIN_EMAIL || 'admin342@gmail.com').trim().toLowerCase();
  const defaultPassword = String(process.env.ADMIN_PASSWORD || '@dmin342');
  const defaultName = String(process.env.ADMIN_NAME || 'Admin').trim();

  if (!defaultEmail || !defaultPassword) return;

  const db = getDb();
  const existing = db.users.find((u) => u.email === defaultEmail);
  if (existing) return;

  const { salt, hash } = await hashPassword(defaultPassword);
  const nowIso = new Date().toISOString();

  await updateDb((store) => {
    if (store.users.some((u) => u.email === defaultEmail)) return;
    store.users.push({
      id: `usr-${crypto.randomUUID()}`,
      name: defaultName,
      email: defaultEmail,
      role: 'admin',
      passwordHash: hash,
      passwordSalt: salt,
      educationLevel: 'Class 12 - Senior Secondary',
      stream: 'Science & Mathematics',
      targetExam: '',
      weeklyGoalHours: 15,
      subjects: [],
      activeDays: [todayIso()],
      createdAt: nowIso,
      updatedAt: nowIso
    });
  });
  console.log(`[Auth] Initialized account: ${defaultEmail}`);
}

// Start server after DB initialization
initDb()
  .then(() => seedDefaultAccount())
  .then(() => {
    app.listen(PORT, () => {
      console.log('===============================================');
      console.log(`EduMind AI Backend Server running on http://localhost:${PORT}`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
      console.log(`Gemini AI Configured: ${isGeminiConfigured() ? 'YES' : 'NO (set GEMINI_API_KEY in .env)'}`);
      console.log('===============================================');
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
