import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square } from 'lucide-react';
import {
  CASE_METADATA,
  CASE_TASKS,
  PRACTICAL_LABS,
  THEORY_QUESTIONS,
} from '../data/case65Report.ts';
import type { EvidenceItem } from '../types.ts';

interface ReportAndLabsViewProps {
  evidence: EvidenceItem[];
  onToggleEvidence: (id: string, completed: boolean) => Promise<void>;
}

export const ReportAndLabsView: React.FC<ReportAndLabsViewProps> = ({
  evidence,
  onToggleEvidence,
}) => {
  const [section, setSection] = useState<'tasks' | 'theory' | 'labs' | 'appendices'>('tasks');
  const [query, setQuery] = useState('');

  const filteredTheory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return THEORY_QUESTIONS;
    return THEORY_QUESTIONS.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q),
    );
  }, [query]);

  const filteredLabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRACTICAL_LABS;
    return PRACTICAL_LABS.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q),
    );
  }, [query]);

  const completedEvidence = evidence.filter((e) => e.completed).length;

  return (
    <div className="space-y-6">
      {/* Report Header Banner */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {CASE_METADATA.caseNumber} · {CASE_METADATA.studentName} · {CASE_METADATA.rollNumber} · Section{' '}
            {CASE_METADATA.classSection}
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
            {CASE_METADATA.title} — Software Engineering Case Report
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto shrink-0">
          {(
            [
              ['tasks', 'Part 1: Tasks A–E'],
              ['theory', 'Part 2: Theory T1–T5'],
              ['labs', 'Part 3: Labs L1–L5'],
              ['appendices', 'Appendices A–C'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                section === key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {(section === 'theory' || section === 'labs') && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${section === 'theory' ? 'theory T1.1–T5.5' : 'labs L1.1–L5.5'}...`}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          />
        </div>
      )}

      {section === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CASE_TASKS.map((task) => (
            <article
              key={task.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  {task.id}
                </span>{' '}
                · {task.focus}
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {task.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {task.summary}
              </p>
              <ul className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                {task.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {section === 'theory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTheory.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  {item.id}
                </span>{' '}
                · {item.module}
              </div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.answer}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === 'labs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLabs.map((lab) => (
            <article
              key={lab.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  {lab.id}
                </span>{' '}
                · {lab.module}
              </div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {lab.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {lab.summary}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === 'appendices' && (
        <div className="space-y-6">
          {/* Interactive Appendix C Evidence Checklist */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Appendix C — Submission Evidence Checklist
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Target archive name: <span className="font-mono">{CASE_METADATA.submissionFilename}</span>
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                {completedEvidence} / {evidence.length} Ready
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {evidence.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void onToggleEvidence(item.id, !item.completed)}
                  className="w-full text-left px-6 py-3.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {item.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        item.completed
                          ? 'line-through text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.category} · {item.notes}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Appendices A & B */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Appendix A — AI Usage Log Template
              </h3>
              <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  Prompted for Task A boundary test scenarios using supplied fare policy; verified
                  expected fares against official 60-station table.
                </li>
                <li>
                  Prompted for validation and edge-case code review on sanitized calculator module;
                  findings reproduced and accepted/rejected individually.
                </li>
                <li>
                  Prompted for Kanban task breakdown and acceptance criteria; adapted against V-Model
                  scope and team WIP limits.
                </li>
              </ol>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Appendix B — Academic &amp; Engineering Disclosure
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                AI tools were used strictly for drafting test scenarios, scaffolding UI/API templates,
                and suggesting Kanban breakdowns. All outputs were independently verified via unit and
                integration execution. No confidential data or private secrets were shared with AI tools.
              </p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex justify-between">
                <span>Owner: {CASE_METADATA.studentName}</span>
                <span className="font-mono">{CASE_METADATA.rollNumber}</span>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
