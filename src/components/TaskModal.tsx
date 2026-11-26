import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  TASK_STATUSES,
  type TaskItem,
  type TaskModule,
  type TaskPriority,
  type TaskStatus,
} from '../types.ts';

interface TaskModalProps {
  initialTask: TaskItem | null;
  defaultAssignee: string;
  onClose: () => void;
  onSave: (payload: {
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
  }) => Promise<void>;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  initialTask,
  defaultAssignee,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'Ready');
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'Medium');
  const [module, setModule] = useState<TaskModule>(initialTask?.module ?? 'Task B');
  const [assigneeName, setAssigneeName] = useState(
    initialTask?.assigneeName ?? defaultAssignee,
  );
  const [blockerNote, setBlockerNote] = useState(initialTask?.blockerNote ?? '');
  const [criteriaText, setCriteriaText] = useState(
    initialTask?.acceptanceCriteria.join('\n') ?? '',
  );
  const [optimistic, setOptimistic] = useState(initialTask?.pert.optimistic ?? 1);
  const [mostLikely, setMostLikely] = useState(initialTask?.pert.mostLikely ?? 3);
  const [pessimistic, setPessimistic] = useState(initialTask?.pert.pessimistic ?? 6);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expectedHours = ((Number(optimistic) + 4 * Number(mostLikely) + Number(pessimistic)) / 6).toFixed(2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: initialTask?.id,
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        module,
        assigneeName: assigneeName.trim() || defaultAssignee,
        blockerNote: blockerNote.trim(),
        acceptanceCriteria: criteriaText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        pert: {
          optimistic: Number(optimistic) || 1,
          mostLikely: Number(mostLikely) || 2,
          pessimistic: Number(pessimistic) || 4,
        },
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Could not save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 id="task-modal-title" className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {initialTask ? `Edit Task ${initialTask.code}` : 'Create Kanban Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Implement same-station grace policy guard"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope, technical dependencies, and verification details..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Column Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-module" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Case 65 Track
              </label>
              <select
                id="task-module"
                value={module}
                onChange={(e) => setModule(e.target.value as TaskModule)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Task A">Task A · Test Cases</option>
                <option value="Task B">Task B · Kanban</option>
                <option value="Task C">Task C · Dev &amp; CI</option>
                <option value="Task D">Task D · Monitoring</option>
                <option value="Task E">Task E · QA &amp; Ethics</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assignee
              </label>
              <input
                id="task-assignee"
                type="text"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="task-blocker" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Blocker Note (Optional)
              </label>
              <input
                id="task-blocker"
                type="text"
                value={blockerNote}
                onChange={(e) => setBlockerNote(e.target.value)}
                placeholder="e.g., Missing test data or pending review"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* PERT Three-Point Estimation (Lab L2.4) */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                PERT Estimate (Hours): (O + 4M + P) / 6
              </span>
              <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                {expectedHours}h expected
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Optimistic (O)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={optimistic}
                  onChange={(e) => setOptimistic(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Most Likely (M)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={mostLikely}
                  onChange={(e) => setMostLikely(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Pessimistic (P)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={pessimistic}
                  onChange={(e) => setPessimistic(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="task-criteria" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Acceptance Criteria (One per line)
            </label>
            <textarea
              id="task-criteria"
              rows={2}
              value={criteriaText}
              onChange={(e) => setCriteriaText(e.target.value)}
              placeholder="Approved fare returned&#10;Invalid station code rejected"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white"
            >
              {saving ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
