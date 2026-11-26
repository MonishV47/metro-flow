import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import {
  DEFAULT_WIP_LIMITS,
  type EvidenceItem,
  type FareTransaction,
  type TaskItem,
  type TestCaseItem,
  type UserProfile,
  type WipLimits,
} from '../src/types.ts';
import {
  EvidenceModel,
  FareTransactionModel,
  TaskModel,
  TestCaseModel,
  UserModel,
  WorkspaceSettingsModel,
} from './models.ts';
import {
  INITIAL_EVIDENCE,
  INITIAL_TASKS,
  INITIAL_TEST_CASES,
} from './seedData.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface LocalStoreData {
  users: StoredUser[];
  tasks: TaskItem[];
  testCases: TestCaseItem[];
  transactions: FareTransaction[];
  evidence: EvidenceItem[];
  wipLimits: WipLimits;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let dbMode: 'mongodb' | 'local-fallback' = 'local-fallback';
let mongoConnected = false;

function readLocalStore(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: LocalStoreData = {
      users: [],
      tasks: INITIAL_TASKS,
      testCases: INITIAL_TEST_CASES,
      transactions: [],
      evidence: INITIAL_EVIDENCE,
      wipLimits: { ...DEFAULT_WIP_LIMITS },
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : INITIAL_TASKS,
      testCases:
        Array.isArray(parsed.testCases) && parsed.testCases.length > 0
          ? parsed.testCases
          : INITIAL_TEST_CASES,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      evidence:
        Array.isArray(parsed.evidence) && parsed.evidence.length > 0
          ? parsed.evidence
          : INITIAL_EVIDENCE,
      wipLimits: parsed.wipLimits ?? { ...DEFAULT_WIP_LIMITS },
    };
  } catch {
    const initial: LocalStoreData = {
      users: [],
      tasks: INITIAL_TASKS,
      testCases: INITIAL_TEST_CASES,
      transactions: [],
      evidence: INITIAL_EVIDENCE,
      wipLimits: { ...DEFAULT_WIP_LIMITS },
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeLocalStore(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export async function initDatabase(): Promise<{ mode: 'mongodb' | 'local-fallback'; connected: boolean }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri && (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://'))) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      mongoConnected = true;
      dbMode = 'mongodb';
      await seedMongoIfEmpty();
      console.log('[db] Connected to MongoDB via Mongoose.');
      return { mode: dbMode, connected: true };
    } catch (err) {
      console.warn('[db] MongoDB connection failed, falling back to local JSON store:', (err as Error).message);
    }
  } else {
    console.log('[db] MONGODB_URI not configured; using local JSON store fallback.');
  }

  readLocalStore();
  dbMode = 'local-fallback';
  mongoConnected = false;
  return { mode: dbMode, connected: true };
}

async function seedMongoIfEmpty(): Promise<void> {
  const taskCount = await TaskModel.countDocuments();
  if (taskCount === 0) {
    await TaskModel.insertMany(INITIAL_TASKS);
  }
  const tcCount = await TestCaseModel.countDocuments();
  if (tcCount === 0) {
    await TestCaseModel.insertMany(INITIAL_TEST_CASES);
  }
  const evCount = await EvidenceModel.countDocuments();
  if (evCount === 0) {
    await EvidenceModel.insertMany(INITIAL_EVIDENCE);
  }
  const settings = await WorkspaceSettingsModel.findOne({ key: 'default' }).lean();
  if (!settings) {
    await WorkspaceSettingsModel.create({ key: 'default', wipLimits: DEFAULT_WIP_LIMITS });
  }
}

export function getDbStatus() {
  return {
    mode: dbMode,
    mongoConnected,
    hasMongoUri: Boolean(process.env.MONGODB_URI?.trim()),
  };
}

// --- Users ---
export async function countUsers(): Promise<number> {
  if (dbMode === 'mongodb') {
    return UserModel.countDocuments();
  }
  return readLocalStore().users.length;
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (dbMode === 'mongodb') {
    const doc = await UserModel.findOne({ email: { $eq: cleanEmail } }).lean<StoredUser | null>();
    return doc;
  }
  const store = readLocalStore();
  return store.users.find((u) => u.email === cleanEmail) ?? null;
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  if (dbMode === 'mongodb') {
    return UserModel.findOne({ id: { $eq: id } }).lean<StoredUser | null>();
  }
  const store = readLocalStore();
  return store.users.find((u) => u.id === id) ?? null;
}

export async function createUser(user: StoredUser): Promise<StoredUser> {
  if (dbMode === 'mongodb') {
    await UserModel.create(user);
    return user;
  }
  const store = readLocalStore();
  store.users.push(user);
  writeLocalStore(store);
  return user;
}

// --- Tasks ---
export async function listTasks(): Promise<TaskItem[]> {
  if (dbMode === 'mongodb') {
    return TaskModel.find({}).sort({ createdAt: 1 }).lean<TaskItem[]>();
  }
  return readLocalStore().tasks;
}

export async function createTask(task: TaskItem): Promise<TaskItem> {
  if (dbMode === 'mongodb') {
    await TaskModel.create(task);
    return task;
  }
  const store = readLocalStore();
  store.tasks.push(task);
  writeLocalStore(store);
  return task;
}

export async function getTaskById(id: string): Promise<TaskItem | null> {
  if (dbMode === 'mongodb') {
    return TaskModel.findOne({ id: { $eq: id } }).lean<TaskItem | null>();
  }
  const store = readLocalStore();
  return store.tasks.find((t) => t.id === id) ?? null;
}

export async function updateTask(id: string, patch: Partial<TaskItem>): Promise<TaskItem | null> {
  const updatedAt = new Date().toISOString();
  if (dbMode === 'mongodb') {
    const doc = await TaskModel.findOneAndUpdate(
      { id: { $eq: id } },
      { $set: { ...patch, updatedAt } },
      { new: true },
    ).lean<TaskItem | null>();
    return doc;
  }
  const store = readLocalStore();
  const idx = store.tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const updated: TaskItem = { ...store.tasks[idx], ...patch, updatedAt };
  store.tasks[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export async function deleteTask(id: string): Promise<boolean> {
  if (dbMode === 'mongodb') {
    const res = await TaskModel.deleteOne({ id: { $eq: id } });
    return (res.deletedCount ?? 0) > 0;
  }
  const store = readLocalStore();
  const prevLen = store.tasks.length;
  store.tasks = store.tasks.filter((t) => t.id !== id);
  if (store.tasks.length === prevLen) return false;
  writeLocalStore(store);
  return true;
}

// --- WIP Limits ---
export async function getWipLimits(): Promise<WipLimits> {
  if (dbMode === 'mongodb') {
    const doc = await WorkspaceSettingsModel.findOne({ key: 'default' }).lean<{ wipLimits?: WipLimits } | null>();
    return doc?.wipLimits ?? { ...DEFAULT_WIP_LIMITS };
  }
  return readLocalStore().wipLimits;
}

export async function saveWipLimits(wipLimits: WipLimits): Promise<WipLimits> {
  if (dbMode === 'mongodb') {
    await WorkspaceSettingsModel.findOneAndUpdate(
      { key: 'default' },
      { $set: { wipLimits } },
      { upsert: true },
    );
    return wipLimits;
  }
  const store = readLocalStore();
  store.wipLimits = wipLimits;
  writeLocalStore(store);
  return wipLimits;
}

// --- Test Cases ---
export async function listTestCases(): Promise<TestCaseItem[]> {
  if (dbMode === 'mongodb') {
    return TestCaseModel.find({}).sort({ testId: 1 }).lean<TestCaseItem[]>();
  }
  return readLocalStore().testCases;
}

export async function getTestCaseById(id: string): Promise<TestCaseItem | null> {
  if (dbMode === 'mongodb') {
    return TestCaseModel.findOne({ id: { $eq: id } }).lean<TestCaseItem | null>();
  }
  return readLocalStore().testCases.find((tc) => tc.id === id) ?? null;
}

export async function updateTestCase(
  id: string,
  patch: Partial<TestCaseItem>,
): Promise<TestCaseItem | null> {
  if (dbMode === 'mongodb') {
    return TestCaseModel.findOneAndUpdate(
      { id: { $eq: id } },
      { $set: patch },
      { new: true },
    ).lean<TestCaseItem | null>();
  }
  const store = readLocalStore();
  const idx = store.testCases.findIndex((tc) => tc.id === id);
  if (idx === -1) return null;
  const updated = { ...store.testCases[idx], ...patch };
  store.testCases[idx] = updated;
  writeLocalStore(store);
  return updated;
}

// --- Fare Transactions ---
export async function listTransactions(limit = 30): Promise<FareTransaction[]> {
  if (dbMode === 'mongodb') {
    return FareTransactionModel.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<FareTransaction[]>();
  }
  return readLocalStore().transactions.slice(0, limit);
}

export async function getSeenEventIds(): Promise<Set<string>> {
  if (dbMode === 'mongodb') {
    const docs = await FareTransactionModel.find({ status: 'Charged' })
      .select('eventId')
      .lean<Array<{ eventId: string }>>();
    return new Set(docs.map((d) => d.eventId));
  }
  const store = readLocalStore();
  return new Set(
    store.transactions.filter((tx) => tx.status === 'Charged').map((tx) => tx.eventId),
  );
}

export async function saveTransaction(tx: FareTransaction): Promise<FareTransaction> {
  if (dbMode === 'mongodb') {
    await FareTransactionModel.create(tx);
    return tx;
  }
  const store = readLocalStore();
  store.transactions.unshift(tx);
  store.transactions = store.transactions.slice(0, 100);
  writeLocalStore(store);
  return tx;
}

// --- Evidence Checklist ---
export async function listEvidence(): Promise<EvidenceItem[]> {
  if (dbMode === 'mongodb') {
    return EvidenceModel.find({}).sort({ id: 1 }).lean<EvidenceItem[]>();
  }
  return readLocalStore().evidence;
}

export async function updateEvidenceItem(
  id: string,
  patch: Partial<EvidenceItem>,
): Promise<EvidenceItem | null> {
  const updatedAt = new Date().toISOString();
  if (dbMode === 'mongodb') {
    return EvidenceModel.findOneAndUpdate(
      { id: { $eq: id } },
      { $set: { ...patch, updatedAt } },
      { new: true },
    ).lean<EvidenceItem | null>();
  }
  const store = readLocalStore();
  const idx = store.evidence.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  const updated = { ...store.evidence[idx], ...patch, updatedAt };
  store.evidence[idx] = updated;
  writeLocalStore(store);
  return updated;
}
