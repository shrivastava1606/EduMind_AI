const SUBJECT_PALETTE = ['#6366F1', '#8B5CF6', '#EC4899', '#06B6D4', '#10B981', '#F59E0B', '#3B82F6', '#F43F5E'];

export function pickSubjectColor(subjectName, userSubjects = []) {
  const found = userSubjects.find(
    (s) => s.name.toLowerCase() === String(subjectName || '').toLowerCase()
  );
  if (found && found.color) return found.color;
  let hash = 0;
  const str = String(subjectName || 'General');
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_PALETTE[hash % SUBJECT_PALETTE.length];
}

export function todayIso(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(isoStr, daysDelta) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + daysDelta);
  return todayIso(dt);
}

export function getCurrentWeekDates() {
  const now = new Date();
  // Monday = 0 ... Sunday = 6
  const dayOfWeek = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return labels.map((label, idx) => {
    const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    return {
      day: label,
      date: todayIso(dt)
    };
  });
}

export function recordActiveDay(user, isoDate = todayIso()) {
  if (!Array.isArray(user.activeDays)) user.activeDays = [];
  if (!user.activeDays.includes(isoDate)) {
    user.activeDays.push(isoDate);
    user.activeDays.sort();
  }
}

export function computeStreak(activeDays = []) {
  if (!Array.isArray(activeDays) || activeDays.length === 0) return 0;
  const uniqueSet = new Set(activeDays);
  const today = todayIso();
  const yesterday = shiftIsoDate(today, -1);

  let cursor = uniqueSet.has(today) ? today : uniqueSet.has(yesterday) ? yesterday : null;
  if (!cursor) return 0;

  let streak = 0;
  while (uniqueSet.has(cursor)) {
    streak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }
  return streak;
}

function computeSubjectMetrics(user, quizAttempts, weaknesses) {
  const subjects = Array.isArray(user.subjects) ? user.subjects : [];
  return subjects.map((sub) => {
    const attempts = quizAttempts.filter(
      (a) => a.subject.toLowerCase() === sub.name.toLowerCase()
    );
    const avgQuizScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length)
        : null;
    const totalChapters = Math.max(0, Number(sub.totalChapters) || 0);
    const completedChapters = Math.min(totalChapters, Math.max(0, Number(sub.completedChapters) || 0));
    const chapterPercent =
      totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : null;

    let mastery = 0;
    if (avgQuizScore !== null && chapterPercent !== null) {
      mastery = Math.round(avgQuizScore * 0.65 + chapterPercent * 0.35);
    } else if (avgQuizScore !== null) {
      mastery = avgQuizScore;
    } else if (chapterPercent !== null) {
      mastery = chapterPercent;
    }

    const weakTopicsCount = weaknesses.filter(
      (w) => w.status !== 'resolved' && w.subject.toLowerCase() === sub.name.toLowerCase()
    ).length;

    let status = 'Not Started';
    if (attempts.length === 0 && completedChapters === 0) {
      status = 'Not Started';
    } else if (mastery >= 85) {
      status = 'Strong';
    } else if (mastery >= 65) {
      status = 'On Track';
    } else {
      status = 'Needs Revision';
    }

    return {
      ...sub,
      totalChapters,
      completedChapters,
      gradeTarget: Number(sub.gradeTarget) || 85,
      mastery,
      avgQuizScore,
      quizzesCount: attempts.length,
      weakTopicsCount,
      status
    };
  });
}

function computeStudyHoursByDay(studySessions) {
  const week = getCurrentWeekDates();
  const byDate = {};
  for (const s of studySessions) {
    byDate[s.date] = (byDate[s.date] || 0) + (Number(s.durationMinutes) || 0);
  }
  return week.map((w) => ({
    day: w.day,
    date: w.date,
    hours: Number(((byDate[w.date] || 0) / 60).toFixed(1)),
    minutes: byDate[w.date] || 0
  }));
}

export function buildDashboardData(db, user) {
  const userId = user.id;
  const tasks = db.tasks.filter((t) => t.userId === userId);
  const studySessions = db.studySessions.filter((s) => s.userId === userId);
  const quizAttempts = db.quizAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  const weaknesses = db.weaknesses
    .filter((w) => w.userId === userId)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      if (a.severity !== b.severity) return a.severity === 'High' ? -1 : 1;
      return a.accuracyPercent - b.accuracyPercent;
    });
  const doubtsCount = db.doubts.filter((d) => d.userId === userId).length;

  const today = todayIso();
  const todayTasks = tasks.filter((t) => t.scheduledDate === today);
  const completedTodayTasks = todayTasks.filter((t) => t.completed).length;

  const weekHoursData = computeStudyHoursByDay(studySessions);
  const studyHoursThisWeek = Number(
    (weekHoursData.reduce((sum, d) => sum + d.minutes, 0) / 60).toFixed(1)
  );
  const totalStudyHours = Number(
    (studySessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0) / 60).toFixed(1)
  );

  const subjectMetrics = computeSubjectMetrics(user, quizAttempts, weaknesses);
  const activeSubjects = subjectMetrics.filter((s) => s.quizzesCount > 0 || s.completedChapters > 0);
  const overallMastery =
    activeSubjects.length > 0
      ? Math.round(activeSubjects.reduce((sum, s) => sum + s.mastery, 0) / activeSubjects.length)
      : quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / quizAttempts.length)
      : 0;

  const activeWeaknesses = weaknesses.filter((w) => w.status !== 'resolved');

  // Generate real actionable recommendations from user's actual data
  const recommendations = [];
  for (const w of activeWeaknesses.slice(0, 2)) {
    recommendations.push({
      id: `rec-weak-${w.id}`,
      title: `Focus Drill: ${w.topic}`,
      subject: w.subject,
      topic: w.topic,
      duration: `${w.recommendedMinutes || 25} mins`,
      tag: w.severity === 'High' ? 'High Priority' : 'Revision',
      reason: `Current accuracy is ${w.accuracyPercent}%. ${w.mistakePattern}`,
      actionPage: 'quiz'
    });
  }
  const pendingHighTask = tasks.find((t) => !t.completed && t.scheduledDate === today);
  if (pendingHighTask && recommendations.length < 3) {
    recommendations.push({
      id: `rec-task-${pendingHighTask.id}`,
      title: pendingHighTask.title,
      subject: pendingHighTask.subject,
      topic: pendingHighTask.title,
      duration: `${pendingHighTask.durationMinutes || 30} mins`,
      tag: 'Today\'s Task',
      reason: `Scheduled in your study planner (${pendingHighTask.priority} priority).`,
      actionPage: 'planner'
    });
  }
  if (recommendations.length === 0 && subjectMetrics.length > 0 && quizAttempts.length === 0) {
    recommendations.push({
      id: `rec-first-quiz`,
      title: `Take your first ${subjectMetrics[0].name} diagnostic quiz`,
      subject: subjectMetrics[0].name,
      topic: '',
      duration: '5 mins',
      tag: 'Get Started',
      reason: 'Complete a quick AI quiz to measure your baseline and unlock weakness diagnostics.',
      actionPage: 'quiz'
    });
  }

  return {
    streakDays: computeStreak(user.activeDays),
    overallMastery,
    studyHoursThisWeek,
    totalStudyHours,
    weeklyGoalHours: Number(user.weeklyGoalHours) || 15,
    todayTasksCompleted: completedTodayTasks,
    todayTasksTotal: todayTasks.length,
    totalQuizzesCompleted: quizAttempts.length,
    totalDoubtsResolved: doubtsCount,
    subjects: subjectMetrics,
    weakTopics: activeWeaknesses.slice(0, 4),
    recentQuizzes: quizAttempts.slice(0, 5),
    recommendations
  };
}

export function buildProgressData(db, user) {
  const userId = user.id;
  const quizAttempts = db.quizAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  const studySessions = db.studySessions.filter((s) => s.userId === userId);
  const weaknesses = db.weaknesses.filter((w) => w.userId === userId);
  const doubtsCount = db.doubts.filter((d) => d.userId === userId).length;
  const completedTasksCount = db.tasks.filter((t) => t.userId === userId && t.completed).length;

  const subjectMetrics = computeSubjectMetrics(user, quizAttempts, weaknesses);
  const weeklyStudyDays = computeStudyHoursByDay(studySessions);
  const studyHoursThisWeek = Number(
    (weeklyStudyDays.reduce((sum, d) => sum + d.minutes, 0) / 60).toFixed(1)
  );
  const totalStudyHours = Number(
    (studySessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0) / 60).toFixed(1)
  );

  const avgQuizAccuracy =
    quizAttempts.length > 0
      ? Number(
          (
            quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / quizAttempts.length
          ).toFixed(1)
        )
      : 0;

  const totalChapters = subjectMetrics.reduce((sum, s) => sum + s.totalChapters, 0);
  const completedChapters = subjectMetrics.reduce((sum, s) => sum + s.completedChapters, 0);
  const syllabusPercent =
    totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

  const streakDays = computeStreak(user.activeDays);
  const highScoreQuizzes = quizAttempts.filter((a) => a.scorePercent >= 85).length;
  const resolvedWeaknesses = weaknesses.filter((w) => w.status === 'resolved').length;

  // Real dynamic milestone badges computed strictly from user's own progress
  const badges = [
    {
      id: 'first-quiz',
      title: 'First Assessment',
      desc: 'Complete your first AI-generated Smart Quiz',
      color: '#6366F1',
      unlocked: quizAttempts.length >= 1,
      progress: `${Math.min(quizAttempts.length, 1)} / 1 quiz`
    },
    {
      id: 'streak-7',
      title: '7-Day Streak Master',
      desc: 'Stay active and learn for 7 consecutive days',
      color: '#F59E0B',
      unlocked: streakDays >= 7,
      progress: `${Math.min(streakDays, 7)} / 7 days`
    },
    {
      id: 'quiz-ace',
      title: 'High Achiever',
      desc: 'Score 85% or above on 3 quizzes',
      color: '#8B5CF6',
      unlocked: highScoreQuizzes >= 3,
      progress: `${Math.min(highScoreQuizzes, 3)} / 3 quizzes`
    },
    {
      id: 'doubt-buster',
      title: 'Curious Scholar',
      desc: 'Resolve 10 academic doubts using the AI Tutor',
      color: '#EC4899',
      unlocked: doubtsCount >= 10,
      progress: `${Math.min(doubtsCount, 10)} / 10 doubts`
    },
    {
      id: 'planner-pro',
      title: 'Consistent Planner',
      desc: 'Complete 10 scheduled study tasks',
      color: '#06B6D4',
      unlocked: completedTasksCount >= 10,
      progress: `${Math.min(completedTasksCount, 10)} / 10 tasks`
    },
    {
      id: 'weakness-fixer',
      title: 'Gap Closer',
      desc: 'Master and resolve a flagged weak topic',
      color: '#10B981',
      unlocked: resolvedWeaknesses >= 1,
      progress: `${Math.min(resolvedWeaknesses, 1)} / 1 resolved`
    },
    {
      id: 'study-20h',
      title: '20-Hour Milestone',
      desc: 'Log 20 total hours of focused study time',
      color: '#10B981',
      unlocked: totalStudyHours >= 20,
      progress: `${Math.min(totalStudyHours, 20).toFixed(1)} / 20 hrs`
    }
  ];

  return {
    streakDays,
    avgQuizAccuracy,
    totalQuizzes: quizAttempts.length,
    totalDoubtsResolved: doubtsCount,
    completedTasksCount,
    completedChapters,
    totalChapters,
    syllabusPercent,
    studyHoursThisWeek,
    totalStudyHours,
    weeklyGoalHours: Number(user.weeklyGoalHours) || 15,
    subjects: subjectMetrics,
    weeklyStudyDays,
    recentQuizzes: quizAttempts.slice(0, 12),
    badges
  };
}
