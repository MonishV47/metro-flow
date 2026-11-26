import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  TASK_STATUSES,
  type FareTransaction,
  type PresenceMember,
  type TaskItem,
  type TaskModule,
  type TaskPriority,
  type TaskStatus,
  type WipLimits,
} from './src/types.ts';
import { registerAuthRoutes, requireAuth, verifyToken, type AuthenticatedRequest } from './server/auth.ts';
import {
  createTask,
  deleteTask,
  getDbStatus,
  getSeenEventIds,
  getTaskById,
  getTestCaseById,
  getWipLimits,
  initDatabase,
  listEvidence,
  listTasks,
  listTestCases,
  listTransactions,
  saveTransaction,
  saveWipLimits,
  updateEvidenceItem,
  updateTask,
  updateTestCase,
} from './server/db.ts';
import { calculateFare } from './server/fareEngine.ts';
import { calcPert } from './server/seedData.ts';

const PORT = 3000;

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const connectedClients = new Map<WebSocket, PresenceMember>();

  function broadcast(event: string, payload: unknown) {
    const message = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  function broadcastPresence() {
    const membersMap = new Map<string, PresenceMember>();
    for (const member of connectedClients.values()) {
      membersMap.set(member.id, member);
    }
    broadcast('presence:update', Array.from(membersMap.values()));
  }

  server.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    if (reqUrl.pathname !== '/ws') {
      return;
    }
    const token = reqUrl.searchParams.get('token') ?? '';
    const payload = verifyToken(token);
    if (!payload) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const member: PresenceMember = {
        id: payload.sub,
        name: payload.name,
        role: payload.role,
      };
      connectedClients.set(ws, member);
      broadcastPresence();

      ws.on('close', () => {
        connectedClients.delete(ws);
        broadcastPresence();
      });

      ws.on('error', () => {
        connectedClients.delete(ws);
        broadcastPresence();
      });
    });
  });

  // Health & DB mode endpoint (non-sensitive metadata only)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      database: getDbStatus(),
    });
  });

  // Auth routes
  registerAuthRoutes(app);

  // Initial workspace state snapshot
  app.get('/api/workspace', requireAuth, async (_req, res) => {
    const [tasks, wipLimits, testCases, transactions, evidence] = await Promise.all([
      listTasks(),
      getWipLimits(),
      listTestCases(),
      listTransactions(30),
      listEvidence(),
    ]);
    res.json({
      tasks,
      wipLimits,
      testCases,
      transactions,
      evidence,
      database: getDbStatus(),
    });
  });

  // Tasks CRUD
  app.get('/api/tasks', requireAuth, async (_req, res) => {
    const tasks = await listTasks();
    res.json({ tasks });
  });

  app.post('/api/tasks', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { title, description, status, priority, module, assigneeName, blockerNote, acceptanceCriteria, pert } =
      req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 160) {
      res.status(400).json({ error: 'Task title must be 2–160 characters.' });
      return;
    }

    const validStatuses: TaskStatus[] = TASK_STATUSES;
    const validPriorities: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];
    const validModules: TaskModule[] = ['Task A', 'Task B', 'Task C', 'Task D', 'Task E'];

    const nextStatus: TaskStatus = validStatuses.includes(status) ? status : 'Backlog';
    const nextPriority: TaskPriority = validPriorities.includes(priority) ? priority : 'Medium';
    const nextModule: TaskModule = validModules.includes(module) ? module : 'Task B';

    const existingTasks = await listTasks();
    const wipLimits = await getWipLimits();
    const currentColCount = existingTasks.filter((t) => t.status === nextStatus).length;
    if (currentColCount >= (wipLimits[nextStatus] ?? 99)) {
      res.status(409).json({
        error: `WIP limit reached for "${nextStatus}" (${currentColCount}/${wipLimits[nextStatus]}). Complete or move an item first.`,
      });
      return;
    }

    const o = Math.max(0.5, Number(pert?.optimistic) || 1);
    const m = Math.max(o, Number(pert?.mostLikely) || 2);
    const p = Math.max(m, Number(pert?.pessimistic) || 4);

    const now = new Date().toISOString();
    const nextCodeNumber = existingTasks.length + 1;
    const newTask: TaskItem = {
      id: `tsk-${crypto.randomUUID().slice(0, 8)}`,
      code: `C65-${String(nextCodeNumber).padStart(2, '0')}`,
      title: title.trim(),
      description: typeof description === 'string' ? description.trim().slice(0, 2000) : '',
      status: nextStatus,
      priority: nextPriority,
      module: nextModule,
      assigneeName:
        typeof assigneeName === 'string' && assigneeName.trim()
          ? assigneeName.trim().slice(0, 80)
          : req.user?.name || 'Monish V',
      assigneeId: req.user?.id,
      blockerNote: typeof blockerNote === 'string' ? blockerNote.trim().slice(0, 400) : '',
      acceptanceCriteria: Array.isArray(acceptanceCriteria)
        ? acceptanceCriteria
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(0, 8)
            .map((s) => s.trim())
        : [],
      pert: {
        optimistic: o,
        mostLikely: m,
        pessimistic: p,
        expectedHours: calcPert(o, m, p),
      },
      createdAt: now,
      updatedAt: now,
    };

    const created = await createTask(newTask);
    broadcast('task:created', created);
    res.status(201).json({ task: created });
  });

  app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ error: 'Invalid task ID.' });
      return;
    }
    const existing = await getTaskById(id);
    if (!existing) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    const body = req.body ?? {};
    const patch: Partial<TaskItem> = {};

    if (typeof body.title === 'string' && body.title.trim().length >= 2) {
      patch.title = body.title.trim().slice(0, 160);
    }
    if (typeof body.description === 'string') {
      patch.description = body.description.trim().slice(0, 2000);
    }
    if (typeof body.assigneeName === 'string' && body.assigneeName.trim()) {
      patch.assigneeName = body.assigneeName.trim().slice(0, 80);
    }
    if (typeof body.blockerNote === 'string') {
      patch.blockerNote = body.blockerNote.trim().slice(0, 400);
    }
    if (TASK_STATUSES.includes(body.status) && body.status !== existing.status) {
      const nextStatus = body.status as TaskStatus;
      const allTasks = await listTasks();
      const wipLimits = await getWipLimits();
      const colCount = allTasks.filter((t) => t.status === nextStatus && t.id !== id).length;
      if (colCount >= (wipLimits[nextStatus] ?? 99) && !body.overrideWip) {
        res.status(409).json({
          error: `WIP limit reached for "${nextStatus}" (${colCount}/${wipLimits[nextStatus]}).`,
        });
        return;
      }
      patch.status = nextStatus;
    }
    if (['Low', 'Medium', 'High', 'Critical'].includes(body.priority)) {
      patch.priority = body.priority;
    }
    if (['Task A', 'Task B', 'Task C', 'Task D', 'Task E'].includes(body.module)) {
      patch.module = body.module;
    }
    if (Array.isArray(body.acceptanceCriteria)) {
      patch.acceptanceCriteria = body.acceptanceCriteria
        .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 8)
        .map((s: string) => s.trim());
    }
    if (body.pert && typeof body.pert === 'object') {
      const o = Math.max(0.5, Number(body.pert.optimistic) || existing.pert.optimistic);
      const m = Math.max(o, Number(body.pert.mostLikely) || existing.pert.mostLikely);
      const p = Math.max(m, Number(body.pert.pessimistic) || existing.pert.pessimistic);
      patch.pert = {
        optimistic: o,
        mostLikely: m,
        pessimistic: p,
        expectedHours: calcPert(o, m, p),
      };
    }

    const updated = await updateTask(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    broadcast('task:updated', updated);
    res.json({ task: updated });
  });

  app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    const removed = await deleteTask(id);
    if (!removed) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    broadcast('task:deleted', { id });
    res.json({ deleted: true, id });
  });

  // WIP Limits
  app.patch('/api/wip-limits', requireAuth, async (req, res) => {
    const incoming = req.body?.wipLimits;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid WIP limits payload.' });
      return;
    }
    const current = await getWipLimits();
    const next: WipLimits = { ...current };
    for (const status of TASK_STATUSES) {
      const val = Number(incoming[status]);
      if (Number.isFinite(val) && val >= 1 && val <= 99) {
        next[status] = Math.floor(val);
      }
    }
    const saved = await saveWipLimits(next);
    broadcast('wip:updated', saved);
    res.json({ wipLimits: saved });
  });

  // Fare Calculator Prototype (Case 65 Task C & D)
  app.post('/api/fare/calculate', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { entryStation, exitStation, cardId, eventId, sameStationPolicy } = req.body ?? {};
    const seenIds = await getSeenEventIds();
    const outcome = calculateFare(
      {
        entryStation: typeof entryStation === 'string' ? entryStation : '',
        exitStation: typeof exitStation === 'string' ? exitStation : '',
        cardId: typeof cardId === 'string' ? cardId : '',
        eventId: typeof eventId === 'string' ? eventId : '',
        sameStationPolicy: Boolean(sameStationPolicy),
      },
      seenIds,
    );

    const tx: FareTransaction = {
      id: `tx-${crypto.randomUUID().slice(0, 8)}`,
      eventId: typeof eventId === 'string' ? eventId.trim() : 'MISSING',
      cardId: typeof cardId === 'string' ? cardId.trim() : 'MISSING',
      entryStation: outcome.entryCode,
      exitStation: outcome.exitCode,
      stationSpan: outcome.stationSpan,
      fareAmount: outcome.fareAmount,
      status: outcome.status,
      reason: outcome.reason,
      createdAt: new Date().toISOString(),
      operatorName: req.user?.name || 'Operator',
    };

    await saveTransaction(tx);
    broadcast('fare:calculated', tx);
    res.json({ outcome, transaction: tx });
  });

  // Execute Task A Test Case against real fare engine
  app.post('/api/test-cases/:id/run', requireAuth, async (req: AuthenticatedRequest, res) => {
    const tc = await getTestCaseById(req.params.id);
    if (!tc) {
      res.status(404).json({ error: 'Test case not found.' });
      return;
    }

    // For TC-08 (duplicate tap check), run once to record eventId if not yet seen, then verify repeat
    const seenIds = await getSeenEventIds();
    let outcome = calculateFare(
      {
        entryStation: tc.entryStation,
        exitStation: tc.exitStation,
        cardId: tc.cardId,
        eventId: tc.eventId,
        sameStationPolicy: tc.sameStationPolicy,
      },
      seenIds,
    );

    if (tc.testId === 'TC-08' && outcome.status === 'Charged') {
      seenIds.add(tc.eventId);
      outcome = calculateFare(
        {
          entryStation: tc.entryStation,
          exitStation: tc.exitStation,
          cardId: tc.cardId,
          eventId: tc.eventId,
          sameStationPolicy: tc.sameStationPolicy,
        },
        seenIds,
      );
    }

    const passed =
      outcome.valid === tc.expectedValid &&
      (tc.expectedFare === null || outcome.fareAmount === tc.expectedFare);

    const updated = await updateTestCase(tc.id, {
      actualResult: outcome.reason,
      actualFare: outcome.fareAmount,
      status: passed ? 'Pass' : 'Fail',
      lastRunAt: new Date().toISOString(),
      lastRunBy: req.user?.name || 'QA Reviewer',
    });

    broadcast('testcase:updated', updated);
    res.json({ testCase: updated, outcome });
  });

  // Run all Task A test cases
  app.post('/api/test-cases/run-all', requireAuth, async (req: AuthenticatedRequest, res) => {
    const allCases = await listTestCases();
    const seenIds = await getSeenEventIds();
    const results = [];

    for (const tc of allCases) {
      let outcome = calculateFare(
        {
          entryStation: tc.entryStation,
          exitStation: tc.exitStation,
          cardId: tc.cardId,
          eventId: tc.eventId,
          sameStationPolicy: tc.sameStationPolicy,
        },
        seenIds,
      );

      if (tc.testId === 'TC-08' && outcome.status === 'Charged') {
        seenIds.add(tc.eventId);
        outcome = calculateFare(
          {
            entryStation: tc.entryStation,
            exitStation: tc.exitStation,
            cardId: tc.cardId,
            eventId: tc.eventId,
            sameStationPolicy: tc.sameStationPolicy,
          },
          seenIds,
        );
      }

      const passed =
        outcome.valid === tc.expectedValid &&
        (tc.expectedFare === null || outcome.fareAmount === tc.expectedFare);

      const updated = await updateTestCase(tc.id, {
        actualResult: outcome.reason,
        actualFare: outcome.fareAmount,
        status: passed ? 'Pass' : 'Fail',
        lastRunAt: new Date().toISOString(),
        lastRunBy: req.user?.name || 'QA Reviewer',
      });
      if (updated) {
        results.push(updated);
        broadcast('testcase:updated', updated);
      }
    }

    res.json({ testCases: results });
  });

  // Toggle Appendix C evidence checklist item
  app.patch('/api/evidence/:id', requireAuth, async (req, res) => {
    const { completed, notes } = req.body ?? {};
    const patch: Record<string, unknown> = {};
    if (typeof completed === 'boolean') {
      patch.completed = completed;
    }
    if (typeof notes === 'string') {
      patch.notes = notes.trim().slice(0, 300);
    }
    const updated = await updateEvidenceItem(req.params.id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Evidence item not found.' });
      return;
    }
    broadcast('evidence:updated', updated);
    res.json({ item: updated });
  });

  // Vite dev middleware vs static production bundle
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] MetroFlow Case 65 running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
