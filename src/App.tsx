import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Columns3,
  Database,
  GitFork,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  TrainFront,
  Users,
  X,
} from 'lucide-react';
import { AuthView } from './components/AuthView.tsx';
import { FareLabView } from './components/FareLabView.tsx';
import { KanbanBoardView } from './components/KanbanBoardView.tsx';
import { ReportAndLabsView } from './components/ReportAndLabsView.tsx';
import { RepoSetupView } from './components/RepoSetupView.tsx';
import { TaskModal } from './components/TaskModal.tsx';
import { VModelTraceabilityView } from './components/VModelTraceabilityView.tsx';
import {
  DEFAULT_WIP_LIMITS,
  type EvidenceItem,
  type FareTransaction,
  type PresenceMember,
  type TaskItem,
  type TaskModule,
  type TaskPriority,
  type TaskStatus,
  type TestCaseItem,
  type UserProfile,
  type WipLimits,
} from './types.ts';

type NavTab = 'board' | 'fare-lab' | 'v-model' | 'report' | 'repo';

const TAB_TITLES: Record<NavTab, string> = {
  board: 'Kanban Board',
  'fare-lab': 'Fare Calculator & Test Lab',
  'v-model': 'V-Model & Traceability',
  report: 'Case 65 Report & Labs',
  repo: 'GitHub & MongoDB Setup',
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [hasUsers, setHasUsers] = useState(true);
  const [dbMode, setDbMode] = useState<'mongodb' | 'local-fallback'>('local-fallback');
  const [hasMongoUri, setHasMongoUri] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<NavTab>('board');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [wipLimits, setWipLimits] = useState<WipLimits>(DEFAULT_WIP_LIMITS);
  const [testCases, setTestCases] = useState<TestCaseItem[]>([]);
  const [transactions, setTransactions] = useState<FareTransaction[]>([]);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [presence, setPresence] = useState<PresenceMember[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/health').then((r) => r.json()),
      fetch('/api/auth/bootstrap-status').then((r) => r.json()),
    ])
      .then(([health, boot]) => {
        if (!active) return;
        if (health?.database) {
          setDbMode(health.database.mode);
          setHasMongoUri(Boolean(health.database.hasMongoUri));
        }
        if (typeof boot?.hasUsers === 'boolean') {
          setHasUsers(boot.hasUsers);
        }
      })
      .catch(() => {
        // Ignore transient startup error
      })
      .finally(() => {
        if (active) setBootLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      if (!authToken) {
        throw new Error('Session expired. Please sign in again.');
      }
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          ...(options.headers || {}),
        },
      });
      if (res.status === 401) {
        setAuthToken(null);
        setCurrentUser(null);
        throw new Error('Session expired. Please sign in again.');
      }
      return res;
    },
    [authToken],
  );

  const loadWorkspace = useCallback(async () => {
    if (!authToken) return;
    setWorkspaceLoading(true);
    try {
      const res = await authFetch('/api/workspace');
      const data = await res.json();
      if (res.ok) {
        setTasks(data.tasks ?? []);
        setWipLimits(data.wipLimits ?? DEFAULT_WIP_LIMITS);
        setTestCases(data.testCases ?? []);
        setTransactions(data.transactions ?? []);
        setEvidence(data.evidence ?? []);
        if (data.database) {
          setDbMode(data.database.mode);
          setHasMongoUri(Boolean(data.database.hasMongoUri));
        }
      }
    } finally {
      setWorkspaceLoading(false);
    }
  }, [authFetch, authToken]);

  // Real-time WebSocket subscription with reconnect & state sync
  useEffect(() => {
    if (!authToken) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      setPresence([]);
      return;
    }

    let cancelled = false;

    const connectSocket = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(authToken)}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        void loadWorkspace();
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as { event: string; payload: unknown };
          switch (msg.event) {
            case 'presence:update':
              setPresence(msg.payload as PresenceMember[]);
              break;
            case 'task:created': {
              const created = msg.payload as TaskItem;
              // Idempotent add guard
              setTasks((prev) => (prev.some((t) => t.id === created.id) ? prev : [...prev, created]));
              break;
            }
            case 'task:updated': {
              const updated = msg.payload as TaskItem;
              setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
              break;
            }
            case 'task:deleted': {
              const { id } = msg.payload as { id: string };
              setTasks((prev) => prev.filter((t) => t.id !== id));
              break;
            }
            case 'wip:updated':
              setWipLimits(msg.payload as WipLimits);
              break;
            case 'testcase:updated': {
              const updatedTc = msg.payload as TestCaseItem;
              setTestCases((prev) => prev.map((tc) => (tc.id === updatedTc.id ? updatedTc : tc)));
              break;
            }
            case 'fare:calculated': {
              const tx = msg.payload as FareTransaction;
              setTransactions((prev) =>
                prev.some((item) => item.id === tx.id) ? prev : [tx, ...prev].slice(0, 50),
              );
              break;
            }
            case 'evidence:updated': {
              const ev = msg.payload as EvidenceItem;
              setEvidence((prev) => prev.map((item) => (item.id === ev.id ? ev : item)));
              break;
            }
            default:
              break;
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        reconnectTimerRef.current = window.setTimeout(connectSocket, 2500);
      };
    };

    void loadWorkspace();
    connectSocket();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [authToken, loadWorkspace]);

  const handleSaveTask = async (payload: {
    id?: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    module: TaskModule;
    assigneeName: string;
    blockerNote: string;
    acceptanceCriteria: string[];
    pert: { optimistic: number; mostLikely: number; pessimistic: number };
  }) => {
    const isEdit = Boolean(payload.id);
    const url = isEdit ? `/api/tasks/${payload.id}` : '/api/tasks';
    const method = isEdit ? 'PATCH' : 'POST';

    const res = await authFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save task.');
    }
    if (isEdit && data.task) {
      setTasks((prev) => prev.map((t) => (t.id === data.task.id ? data.task : t)));
    } else if (data.task) {
      setTasks((prev) => (prev.some((t) => t.id === data.task.id) ? prev : [...prev, data.task]));
    }
  };

  const handleMoveTask = async (taskId: string, newStatus: TaskStatus) => {
    const previousTasks = tasks;
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;

    // Optimistic update with rollback if server rejects (e.g. WIP limit)
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
    const res = await authFetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setTasks(previousTasks);
      throw new Error(data.error || 'Unable to move task.');
    }
    if (data.task) {
      setTasks((prev) => prev.map((t) => (t.id === data.task.id ? data.task : t)));
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const previousTasks = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    const res = await authFetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
    if (!res.ok) {
      setTasks(previousTasks);
    }
  };

  const handleUpdateWipLimits = async (next: WipLimits) => {
    const res = await authFetch('/api/wip-limits', {
      method: 'PATCH',
      body: JSON.stringify({ wipLimits: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to update WIP limits.');
    }
    setWipLimits(data.wipLimits);
  };

  const handleCalculateFare = async (payload: {
    entryStation: string;
    exitStation: string;
    cardId: string;
    eventId: string;
    sameStationPolicy: boolean;
  }) => {
    const res = await authFetch('/api/fare/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Fare calculation failed.');
    }
    if (data.transaction) {
      setTransactions((prev) =>
        prev.some((t) => t.id === data.transaction.id) ? prev : [data.transaction, ...prev],
      );
    }
    return data;
  };

  const handleRunTestCase = async (id: string) => {
    const res = await authFetch(`/api/test-cases/${id}/run`, { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.testCase) {
      setTestCases((prev) => prev.map((tc) => (tc.id === data.testCase.id ? data.testCase : tc)));
    }
  };

  const handleRunAllTests = async () => {
    const res = await authFetch('/api/test-cases/run-all', { method: 'POST' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.testCases)) {
      setTestCases(data.testCases);
    }
  };

  const handleToggleEvidence = async (id: string, completed: boolean) => {
    setEvidence((prev) => prev.map((item) => (item.id === id ? { ...item, completed } : item)));
    const res = await authFetch(`/api/evidence/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setEvidence((prev) => prev.map((item) => (item.id === data.item.id ? data.item : item)));
    }
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500">
        Initializing workspace...
      </div>
    );
  }

  if (!authToken || !currentUser) {
    return (
      <AuthView
        hasUsers={hasUsers}
        dbMode={dbMode}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setCurrentUser(user);
          setHasUsers(true);
        }}
      />
    );
  }

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'board', label: 'Kanban Board', icon: <Columns3 className="w-4 h-4" /> },
    { id: 'fare-lab', label: 'Fare & Test Lab', icon: <TrainFront className="w-4 h-4" /> },
    { id: 'v-model', label: 'V-Model & PERT', icon: <GitFork className="w-4 h-4" /> },
    { id: 'report', label: 'Case 65 Report', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'repo', label: 'GitHub & MongoDB', icon: <Database className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Workspace Sidebar (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              MetroFlow
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="p-1.5 rounded-lg lg:hidden text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Real Presence, Theme, User Sign-out */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5" />
              <span className="tabular-nums">{presence.length || 1} Online</span>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentUser.role}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthToken(null);
                setCurrentUser(null);
              }}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, Live WebSocket Sync + 1 Primary Action on right */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="p-2 rounded-lg lg:hidden text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span>Case 65</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>{wsConnected ? 'Live Sync Active' : 'Reconnecting...'}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {workspaceLoading && tasks.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'board' && (
                <KanbanBoardView
                  tasks={tasks}
                  wipLimits={wipLimits}
                  onOpenNewTask={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  onEditTask={(task) => {
                    setEditingTask(task);
                    setTaskModalOpen(true);
                  }}
                  onMoveTask={handleMoveTask}
                  onDeleteTask={handleDeleteTask}
                  onUpdateWipLimits={handleUpdateWipLimits}
                />
              )}

              {activeTab === 'fare-lab' && (
                <FareLabView
                  testCases={testCases}
                  transactions={transactions}
                  onCalculateFare={handleCalculateFare}
                  onRunTestCase={handleRunTestCase}
                  onRunAllTests={handleRunAllTests}
                />
              )}

              {activeTab === 'v-model' && (
                <VModelTraceabilityView tasks={tasks} testCases={testCases} />
              )}

              {activeTab === 'report' && (
                <ReportAndLabsView
                  evidence={evidence}
                  onToggleEvidence={handleToggleEvidence}
                />
              )}

              {activeTab === 'repo' && (
                <RepoSetupView dbMode={dbMode} hasMongoUri={hasMongoUri} />
              )}
            </>
          )}
        </main>
      </div>

      {taskModalOpen && (
        <TaskModal
          initialTask={editingTask}
          defaultAssignee={currentUser.name}
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      )}
    </div>
  );
}
