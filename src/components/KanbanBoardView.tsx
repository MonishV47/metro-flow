import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Columns3,
  Edit3,
  LayoutList,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  TASK_STATUSES,
  type TaskItem,
  type TaskModule,
  type TaskStatus,
  type WipLimits,
} from '../types.ts';

interface KanbanBoardViewProps {
  tasks: TaskItem[];
  wipLimits: WipLimits;
  onOpenNewTask: () => void;
  onEditTask: (task: TaskItem) => void;
  onMoveTask: (taskId: string, newStatus: TaskStatus) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onUpdateWipLimits: (next: WipLimits) => Promise<void>;
}

const PRIORITY_TEXT_CLASS: Record<TaskItem['priority'], string> = {
  Critical: 'text-red-700 dark:text-red-400 font-semibold',
  High: 'text-amber-700 dark:text-amber-400 font-medium',
  Medium: 'text-slate-700 dark:text-slate-300',
  Low: 'text-slate-500 dark:text-slate-400',
};

export const KanbanBoardView: React.FC<KanbanBoardViewProps> = ({
  tasks,
  wipLimits,
  onOpenNewTask,
  onEditTask,
  onMoveTask,
  onDeleteTask,
  onUpdateWipLimits,
}) => {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'All' | TaskModule>('All');
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [showWipEditor, setShowWipEditor] = useState(false);
  const [draftWip, setDraftWip] = useState<WipLimits>(wipLimits);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (moduleFilter !== 'All' && t.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.assigneeName.toLowerCase().includes(q)
      );
    });
  }, [tasks, search, moduleFilter]);

  const metrics = useMemo(() => {
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const blocked = tasks.filter((t) => Boolean(t.blockerNote?.trim())).length;
    const done = tasks.filter((t) => t.status === 'Done').length;
    const totalPert = tasks.reduce((sum, t) => sum + (t.pert?.expectedHours || 0), 0);
    return { total: tasks.length, inProgress, blocked, done, totalPert };
  }, [tasks]);

  const handleMove = async (taskId: string, nextStatus: TaskStatus) => {
    setActionError(null);
    try {
      await onMoveTask(taskId, nextStatus);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to move task.');
    }
  };

  const handleSaveWip = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await onUpdateWipLimits(draftWip);
      setShowWipEditor(false);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to update WIP limits.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact 4-Metric Strip (No nested cards, 1px hairline dividers, tabular-nums) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Work Items</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {metrics.total}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">In Progress / WIP Cap</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {metrics.inProgress} / {wipLimits['In Progress']}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Flagged Blockers</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
            {metrics.blocked}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Completed · PERT Effort</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {metrics.done} <span className="text-sm font-normal text-slate-500">· {metrics.totalPert.toFixed(1)}h</span>
          </div>
        </div>
      </div>

      {/* Workspace Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, codes, assignees..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(['All', 'Task A', 'Task B', 'Task C', 'Task D', 'Task E'] as const).map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuleFilter(mod)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  moduleFilter === mod
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'board'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setDraftWip(wipLimits);
              setShowWipEditor((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>WIP Limits</span>
          </button>
        </div>
      </div>

      {showWipEditor && (
        <form
          onSubmit={handleSaveWip}
          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 flex-1">
            {TASK_STATUSES.map((col) => (
              <div key={col}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {col}
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={draftWip[col]}
                  onChange={(e) =>
                    setDraftWip((prev) => ({
                      ...prev,
                      [col]: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowWipEditor(false)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
            >
              Apply Limits
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-4"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="underline font-medium shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No matching Kanban tasks
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Adjust your search filter or create a new Case 65 work item.
          </p>
          <button
            type="button"
            onClick={onOpenNewTask}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {TASK_STATUSES.map((status, colIndex) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            const totalInCol = tasks.filter((t) => t.status === status).length;
            const limit = wipLimits[status] ?? 99;
            const atLimit = totalInCol >= limit && status !== 'Done';

            return (
              <section
                key={status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTarget(status);
                }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropTarget(null);
                  if (draggedId) {
                    void handleMove(draggedId, status);
                    setDraggedId(null);
                  }
                }}
                className={`rounded-xl border transition-colors p-3 space-y-3 min-h-[260px] ${
                  dropTarget === status
                    ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {status}
                  </h3>
                  <span
                    className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                      atLimit
                        ? 'text-amber-700 dark:text-amber-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {totalInCol}
                    {status !== 'Done' ? ` / ${limit}` : ''}
                  </span>
                </div>

                {atLimit && (
                  <div className="px-2 py-1.5 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-[11px] font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>WIP limit reached</span>
                  </div>
                )}

                <div className="space-y-3">
                  {colTasks.map((task) => (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedId(task.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDropTarget(null);
                      }}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                    >
                      {/* Clean unboxed metadata row */}
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                            {task.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{task.module}</span>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_TEXT_CLASS[task.priority]}>{task.priority}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            aria-label={`Edit ${task.title}`}
                            className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteTask(task.id)}
                            aria-label={`Delete ${task.title}`}
                            className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                        {task.title}
                      </h4>

                      {task.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      )}

                      {task.blockerNote && (
                        <div className="p-2 rounded border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{task.blockerNote}</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {task.assigneeName} ·{' '}
                          <span className="font-mono tabular-nums">
                            {task.pert.expectedHours.toFixed(1)}h
                          </span>
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          {colIndex > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleMove(task.id, TASK_STATUSES[colIndex - 1])}
                              title={`Move to ${TASK_STATUSES[colIndex - 1]}`}
                              aria-label={`Move ${task.code} back to ${TASK_STATUSES[colIndex - 1]}`}
                              className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {colIndex < TASK_STATUSES.length - 1 && (
                            <button
                              type="button"
                              onClick={() => void handleMove(task.id, TASK_STATUSES[colIndex + 1])}
                              title={`Move to ${TASK_STATUSES[colIndex + 1]}`}
                              aria-label={`Move ${task.code} forward to ${TASK_STATUSES[colIndex + 1]}`}
                              className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* High-Density Table View */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Task Title</th>
                <th className="py-3 px-4">Track</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4 text-right">PERT (h)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredTasks.map((task) => (
                <tr
                  key={task.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {task.code}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white max-w-md">
                    <div className="truncate">{task.title}</div>
                    {task.blockerNote && (
                      <div className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span className="truncate">{task.blockerNote}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {task.module}
                  </td>
                  <td className={`py-2.5 px-4 text-xs whitespace-nowrap ${PRIORITY_TEXT_CLASS[task.priority]}`}>
                    {task.priority}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${task.code}`}
                      value={task.status}
                      onChange={(e) => void handleMove(task.id, e.target.value as TaskStatus)}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {task.assigneeName}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-right tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {task.pert.expectedHours.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="text-xs text-blue-700 dark:text-blue-400 hover:underline mr-3"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteTask(task.id)}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
