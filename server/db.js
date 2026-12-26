import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const DEFAULT_DB = {
  users: [],
  sessions: [],
  tasks: [],
  studySessions: [],
  doubts: [],
  quizzes: [],
  quizAttempts: [],
  weaknesses: []
};

let dbCache = null;
let writeQueue = Promise.resolve();

function cloneDefaultDb() {
  return {
    users: [],
    sessions: [],
    tasks: [],
    studySessions: [],
    doubts: [],
    quizzes: [],
    quizAttempts: [],
    weaknesses: []
  };
}

function normalizeDb(parsed) {
  const base = cloneDefaultDb();
  if (!parsed || typeof parsed !== 'object') return base;
  for (const key of Object.keys(base)) {
    base[key] = Array.isArray(parsed[key]) ? parsed[key] : [];
  }
  return base;
}

export async function initDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    dbCache = normalizeDb(JSON.parse(raw));
  } catch (err) {
    if (err.code === 'ENOENT') {
      dbCache = cloneDefaultDb();
      await writeAtomic(dbCache);
    } else {
      throw err;
    }
  }
  // Prune expired sessions on startup
  const now = Date.now();
  const before = dbCache.sessions.length;
  dbCache.sessions = dbCache.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  if (dbCache.sessions.length !== before) {
    await writeAtomic(dbCache);
  }
  return dbCache;
}

async function writeAtomic(data) {
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpPath, DB_PATH);
}

export function getDb() {
  if (!dbCache) {
    throw new Error('Database has not been initialized. Call initDb() first.');
  }
  return dbCache;
}

/**
 * Serialized read-modify-write transaction so concurrent HTTP requests
 * never race or corrupt db.json.
 */
export function updateDb(mutator) {
  const job = writeQueue.then(async () => {
    if (!dbCache) await initDb();
    const result = await mutator(dbCache);
    await writeAtomic(dbCache);
    return result;
  });
  // Keep queue alive even if one transaction throws
  writeQueue = job.catch(() => {});
  return job;
}
