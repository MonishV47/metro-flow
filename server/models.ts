import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ['Lead Engineer', 'Developer', 'QA Reviewer'],
      default: 'Developer',
    },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const TaskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 2000 },
    status: {
      type: String,
      enum: ['Backlog', 'Ready', 'In Progress', 'Review/Testing', 'Done'],
      default: 'Backlog',
      index: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    module: {
      type: String,
      enum: ['Task A', 'Task B', 'Task C', 'Task D', 'Task E'],
      default: 'Task B',
    },
    assigneeName: { type: String, required: true, trim: true },
    assigneeId: { type: String },
    blockerNote: { type: String, default: '' },
    acceptanceCriteria: { type: [String], default: [] },
    pert: {
      optimistic: { type: Number, default: 1 },
      mostLikely: { type: Number, default: 2 },
      pessimistic: { type: Number, default: 4 },
      expectedHours: { type: Number, default: 2.17 },
    },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const TestCaseSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    testId: { type: String, required: true, unique: true },
    requirementId: { type: String, required: true },
    scenario: { type: String, required: true },
    entryStation: { type: String, default: '' },
    exitStation: { type: String, default: '' },
    cardId: { type: String, required: true },
    eventId: { type: String, required: true },
    sameStationPolicy: { type: Boolean, default: true },
    expectedResult: { type: String, required: true },
    expectedFare: { type: Number, default: null },
    expectedValid: { type: Boolean, required: true },
    actualResult: { type: String, default: 'Not executed yet' },
    actualFare: { type: Number, default: null },
    status: {
      type: String,
      enum: ['Pending', 'Pass', 'Fail'],
      default: 'Pending',
    },
    lastRunAt: { type: String },
    lastRunBy: { type: String },
  },
  { versionKey: false },
);

const FareTransactionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    eventId: { type: String, required: true, index: true },
    cardId: { type: String, required: true },
    entryStation: { type: String, default: '' },
    exitStation: { type: String, default: '' },
    stationSpan: { type: Number, default: 0 },
    fareAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Charged', 'Rejected', 'Duplicate Ignored'],
      required: true,
    },
    reason: { type: String, required: true },
    createdAt: { type: String, required: true },
    operatorName: { type: String, required: true },
  },
  { versionKey: false },
);

const EvidenceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    label: { type: String, required: true },
    category: {
      type: String,
      enum: ['Artifacts', 'CI/CD & Docker', 'Testing & QA', 'Submission'],
      required: true,
    },
    completed: { type: Boolean, default: false },
    notes: { type: String, default: '' },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

const WorkspaceSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    wipLimits: {
      Backlog: { type: Number, default: 12 },
      Ready: { type: Number, default: 5 },
      'In Progress': { type: Number, default: 3 },
      'Review/Testing': { type: Number, default: 3 },
      Done: { type: Number, default: 99 },
    },
  },
  { versionKey: false },
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const TaskModel = mongoose.models.Task || mongoose.model('Task', TaskSchema);
export const TestCaseModel = mongoose.models.TestCase || mongoose.model('TestCase', TestCaseSchema);
export const FareTransactionModel =
  mongoose.models.FareTransaction || mongoose.model('FareTransaction', FareTransactionSchema);
export const EvidenceModel = mongoose.models.Evidence || mongoose.model('Evidence', EvidenceSchema);
export const WorkspaceSettingsModel =
  mongoose.models.WorkspaceSettings || mongoose.model('WorkspaceSettings', WorkspaceSettingsSchema);
