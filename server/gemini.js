import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-flash-latest'
];

// Cache the most recent working model so we skip failing ones on future calls
let cachedWorkingModel = null;

export function isGeminiConfigured() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return false;
  if (key === 'your_gemini_api_key_here') return false;
  return true;
}

export function getCandidateModels() {
  const preferred = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  // Put cached working model first, then env preference (unless legacy 1.5/2.0), then current active models
  const ordered = [
    ...(cachedWorkingModel ? [cachedWorkingModel] : []),
    ...(!/^gemini-(1\.5|2\.0)-/i.test(preferred) ? [preferred] : []),
    ...FALLBACK_MODELS
  ];
  return [...new Set(ordered.filter(Boolean))];
}

function formatGeminiError(err) {
  const raw = String(err?.message || err || 'Unknown AI error');
  try {
    const parsed = JSON.parse(raw);
    const msg = parsed?.error?.message;
    if (msg) return msg;
  } catch {
    const idx = raw.indexOf('{');
    if (idx !== -1) {
      try {
        const parsed = JSON.parse(raw.slice(idx));
        if (parsed?.error?.message) return parsed.error.message;
      } catch {
        // ignore nested parse error
      }
    }
  }
  return raw;
}

function extractJsonFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Received an empty response from Gemini AI.');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const startObj = trimmed.indexOf('{');
    const endObj = trimmed.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(trimmed.slice(startObj, endObj + 1));
    }
    throw new Error('Failed to parse structured JSON from AI response.');
  }
}

async function generateStructuredJson(prompt, { temperature = 0.25 } = {}) {
  if (!isGeminiConfigured()) {
    const err = new Error('GEMINI_API_KEY is not configured in the server .env file.');
    err.code = 'API_KEY_MISSING';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  const models = getCandidateModels();
  let lastError = null;
  let quotaError = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature
        }
      });
      const text = response?.text;
      if (!text) {
        throw new Error(`Model ${model} returned empty output.`);
      }
      const data = extractJsonFromText(text);
      cachedWorkingModel = model;
      return { data, modelUsed: model };
    } catch (err) {
      lastError = err;
      const friendly = formatGeminiError(err);
      if (/API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/i.test(friendly)) {
        const authErr = new Error('Your GEMINI_API_KEY is invalid or lacks permission. Please update .env with a valid key from Google AI Studio.');
        authErr.code = 'API_KEY_INVALID';
        throw authErr;
      }
      if (/quota|RESOURCE_EXHAUSTED|429/i.test(friendly)) {
        quotaError = err;
      }
      console.warn(`[EduMind Gemini] Model "${model}" failed:`, friendly);
      if (cachedWorkingModel === model) {
        cachedWorkingModel = null;
      }
    }
  }

  const chosenErr = quotaError || lastError;
  const finalError = new Error(
    chosenErr
      ? formatGeminiError(chosenErr)
      : 'Unable to reach Gemini AI models. Verify your API key and network connection.'
  );
  finalError.code = 'AI_GENERATION_FAILED';
  throw finalError;
}

export async function solveAcademicDoubt({ question, subject, grade }) {
  const safeQuestion = String(question || '').trim().slice(0, 4000);
  const safeSubject = String(subject || 'General').slice(0, 80);
  const safeGrade = String(grade || 'Student').slice(0, 80);

  const prompt = `You are EduMind AI, an expert academic tutor for school and college students.
Student Education Level: ${safeGrade}
Subject: ${safeSubject}

Student Question:
"${safeQuestion}"

Provide a clear, accurate, step-by-step academic explanation calibrated to the student's level.
Return ONLY valid JSON matching this exact schema (no markdown or extra text outside JSON):
{
  "title": "Concise title of the concept or problem",
  "summary": "Clear 1-2 sentence high-level answer",
  "formula": "Key governing equation, law, reaction, or complexity notation, or null if not applicable",
  "explanationSteps": [
    {
      "step": "1. Step Title",
      "detail": "Clear step-by-step explanation or calculation."
    }
  ],
  "keyConcepts": [
    "Revision takeaway 1",
    "Revision takeaway 2"
  ],
  "quickCheck": "A short comprehension question the student can try to verify understanding"
}`;

  const { data, modelUsed } = await generateStructuredJson(prompt, { temperature: 0.2 });

  return {
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : `Solution: ${safeSubject}`,
    summary: typeof data.summary === 'string' ? data.summary.trim() : '',
    formula: typeof data.formula === 'string' && data.formula.trim() ? data.formula.trim() : null,
    explanationSteps: Array.isArray(data.explanationSteps)
      ? data.explanationSteps
          .filter((s) => s && (s.step || s.detail))
          .map((s) => ({
            step: String(s.step || 'Step'),
            detail: String(s.detail || '')
          }))
      : [],
    keyConcepts: Array.isArray(data.keyConcepts)
      ? data.keyConcepts.map((k) => String(k)).filter(Boolean)
      : [],
    quickCheck: typeof data.quickCheck === 'string' && data.quickCheck.trim() ? data.quickCheck.trim() : null,
    modelUsed
  };
}



export async function generateSmartQuiz({
  subject,
  topic,
  grade,
  difficulty = 'Medium',
  numQuestions = 5
}) {
  const count = Math.min(10, Math.max(3, Number(numQuestions) || 5));
  const safeSubject = String(subject || 'General').slice(0, 80);
  const safeTopic = String(topic || 'Core Concepts').slice(0, 120);
  const safeGrade = String(grade || 'High School').slice(0, 80);
  const safeDiff = ['Easy', 'Medium', 'Hard'].includes(difficulty)
    ? difficulty
    : 'Medium';

  const prompt = `You are EduMind AI, an expert academic examiner.

FIRST, VALIDATE THE SUBJECT AND TOPIC.

Selected Subject: ${safeSubject}
Entered Topic: ${safeTopic}

Validation rules:
1. The topic must be a genuine academic topic, concept, skill, or field suitable for a quiz.
2. The topic must belong to or have a meaningful academic connection to the selected subject.
3. Do not force a connection between unrelated subjects.
4. Reject greetings, casual conversation, personal statements, random text, and unrelated topics.
5. Accept legitimate interdisciplinary topics when they have a meaningful connection to the selected subject.
6. If the selected subject is General, accept genuine academic topics from any subject.

Examples:
- Physics + Newton's Laws = VALID
- Physics + SQL Joins = INVALID
- Mathematics + Integration = VALID
- Computer Science + SQL Joins = VALID
- Physics + "I am having a great day" = INVALID
- General + Photosynthesis = VALID

If the topic is INVALID:
- Set isValidTopic to false.
- Return an empty questions array.
- Do not generate questions.

If the topic is VALID:
- Set isValidTopic to true.
- Generate exactly ${count} multiple-choice questions.

Student Level: ${safeGrade}
Difficulty: ${safeDiff}

Quiz requirements:
- Questions must be factually accurate and unambiguous.
- Every question must relate directly to the selected subject and topic.
- Each question must have exactly 4 distinct options.
- correctIndex must be an integer from 0 to 3.
- Explanation must clearly teach why the correct answer is right.

Return ONLY valid JSON using this schema:
{
  "isValidTopic": true,
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Concise conceptual explanation"
    }
  ]
}

For invalid topics, return:
{
  "isValidTopic": false,
  "questions": []
}`;

  const { data, modelUsed } = await generateStructuredJson(prompt, {
    temperature: 0.2
  });

  // Reject invalid or unverified topics.
  if (data?.isValidTopic !== true) {
    const err = new Error('Please enter a valid academic topic.');
    err.code = 'INVALID_QUIZ_TOPIC';
    throw err;
  }

  const rawQuestions = Array.isArray(data.questions)
    ? data.questions
    : [];

  const validQuestions = rawQuestions
    .filter(
      (q) =>
        q &&
        typeof q.question === 'string' &&
        q.question.trim() &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every(
          (option) => typeof option === 'string' && option.trim()
        ) &&
        Number.isInteger(Number(q.correctIndex)) &&
        Number(q.correctIndex) >= 0 &&
        Number(q.correctIndex) <= 3
    )
    .map((q, idx) => ({
      id: `q-${idx + 1}`,
      question: q.question.trim(),
      options: q.options.map((option) => option.trim()),
      correctIndex: Number(q.correctIndex),
      explanation: String(
        q.explanation || 'Review this core concept to reinforce mastery.'
      ).trim()
    }));

  if (validQuestions.length === 0) {
    const err = new Error(
      'AI returned an invalid quiz format. Please try again.'
    );
    err.code = 'AI_GENERATION_FAILED';
    throw err;
  }

  return { questions: validQuestions, modelUsed };
}


export async function generatePersonalizedStudyPlan({
  grade,
  stream,
  targetExam,
  subjects = [],
  weakTopics = [],
  availableMinutes = 180
}) {
  const safeMinutes = Math.min(600, Math.max(45, Number(availableMinutes) || 180));
  const subjectList = subjects.length > 0 ? subjects.map((s) => s.name).join(', ') : 'General Studies';
  const weakList =
    weakTopics.length > 0
      ? weakTopics.map((w) => `${w.subject} - ${w.topic} (${w.accuracyPercent}% accuracy)`).join('; ')
      : 'None diagnosed yet';

  const prompt = `You are EduMind AI, an academic study coach.
Create a realistic, high-impact study plan for TODAY totaling approximately ${safeMinutes} minutes.
Student Level: ${grade}
Stream: ${stream}
Target Exam: ${targetExam || 'Upcoming Exams'}
Subjects: ${subjectList}
Weak Topics to Prioritize: ${weakList}

Generate 4 to 6 concrete study tasks. Use exact subject names from the student's list when possible.
Return ONLY valid JSON matching this schema:
{
  "tasks": [
    {
      "title": "Actionable task description",
      "subject": "Subject name",
      "durationMinutes": 45,
      "priority": "High",
      "type": "Concept Revision",
      "scheduledTime": "04:00 PM - 04:45 PM"
    }
  ]
}
Allowed priority values: "High", "Medium", "Low".
Allowed type values: "Concept Revision", "Problem Practice", "Self-Assessment", "Flashcards", "Deep Study".`;

  const { data, modelUsed } = await generateStructuredJson(prompt, { temperature: 0.35 });
  const rawTasks = Array.isArray(data.tasks) ? data.tasks : [];
  const validTasks = rawTasks
    .filter((t) => t && typeof t.title === 'string' && t.title.trim())
    .slice(0, 8)
    .map((t) => ({
      title: t.title.trim().slice(0, 140),
      subject: String(t.subject || subjects[0]?.name || 'General').trim().slice(0, 60),
      durationMinutes: Math.min(240, Math.max(10, Number(t.durationMinutes) || 30)),
      priority: ['High', 'Medium', 'Low'].includes(t.priority) ? t.priority : 'Medium',
      type: String(t.type || 'Concept Revision').trim().slice(0, 40),
      scheduledTime: String(t.scheduledTime || 'Flexible today').trim().slice(0, 40)
    }));

  if (validTasks.length === 0) {
    const err = new Error('AI did not return any study tasks. Please try again.');
    err.code = 'AI_GENERATION_FAILED';
    throw err;
  }

  return { tasks: validTasks, modelUsed };
}
