import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Clock, GitBranch } from 'lucide-react';
import { TRACEABILITY_MATRIX, V_MODEL_STAGES } from '../data/case65Report.ts';
import type { TaskItem, TestCaseItem } from '../types.ts';

interface VModelTraceabilityViewProps {
  tasks: TaskItem[];
  testCases: TestCaseItem[];
}

export const VModelTraceabilityView: React.FC<VModelTraceabilityViewProps> = ({
  tasks,
  testCases,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [pertO, setPertO] = useState(2);
  const [pertM, setPertM] = useState(4);
  const [pertP, setPertP] = useState(8);

  const activeStage = V_MODEL_STAGES.find((s) => s.level === selectedLevel) ?? V_MODEL_STAGES[0];
  const pertExpected = ((pertO + 4 * pertM + pertP) / 6).toFixed(2);

  return (
    <div className="space-y-8">
      {/* V-Model Stage Pairing (L1.1 - L1.2) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            V-Model Verification &amp; Validation Mapping (Labs L1.1–L1.2)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Select any V-Model tier to inspect paired development artifacts, test levels, and exit criteria.
          </p>
        </div>

        <div className="space-y-2.5">
          {V_MODEL_STAGES.map((stage) => {
            const isSelected = stage.level === selectedLevel;
            return (
              <button
                key={stage.level}
                type="button"
                onClick={() => setSelectedLevel(stage.level)}
                className={`w-full text-left rounded-lg border px-4 py-3 transition-colors grid grid-cols-1 md:grid-cols-11 items-center gap-3 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="md:col-span-5 flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    L{stage.level}
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    {stage.leftPhase}
                  </span>
                </div>
                <div className="md:col-span-1 flex justify-start md:justify-center text-slate-400">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <div className="md:col-span-5 md:text-right">
                  <span className="text-sm font-medium text-blue-700 dark:text-blue-400">
                    {stage.rightPhase}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {activeStage.leftPhase} Deliverable
            </div>
            <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {activeStage.leftDeliverable}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {activeStage.rightPhase} Scope
            </div>
            <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {activeStage.rightDeliverable}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Gate Exit Criteria
            </div>
            <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {activeStage.exitCriteria}
            </p>
          </div>
        </div>
      </section>

      {/* Traceability Matrix (Lab L1.5) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Requirements Traceability Matrix (Lab L1.5)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live linkage between Case 65 functional requirements and Task A verification results.
            </p>
          </div>
          <GitBranch className="w-4 h-4 text-slate-400 shrink-0" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Req ID</th>
                <th className="py-3 px-4">Functional Requirement</th>
                <th className="py-3 px-4">Linked Tests</th>
                <th className="py-3 px-4">Coverage Note</th>
                <th className="py-3 px-4 text-right">Live Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {TRACEABILITY_MATRIX.map((row) => {
                const matched = testCases.filter((tc) => row.linkedTests.includes(tc.testId));
                const passed = matched.filter((tc) => tc.status === 'Pass').length;
                const failed = matched.filter((tc) => tc.status === 'Fail').length;
                return (
                  <tr key={row.frId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.frId}
                    </td>
                    <td className="py-3 px-4 text-slate-800 dark:text-slate-200 max-w-sm">
                      {row.requirement}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.linkedTests.join(', ')}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                      {row.coverageNote}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {failed > 0 ? (
                        <span className="text-red-700 dark:text-red-400 font-semibold">
                          {passed}/{matched.length} Passed ({failed} Failed)
                        </span>
                      ) : passed === matched.length && matched.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {passed}/{matched.length} Passed
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          {passed}/{matched.length} Executed
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* PERT Interactive Estimator + Active Task Effort Summary (Lab L2.4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              PERT Three-Point Estimator (Lab L2.4)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Expected Effort = (Optimistic + 4 × Most Likely + Pessimistic) / 6
          </p>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">O (Hours)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={pertO}
                onChange={(e) => setPertO(Number(e.target.value) || 0.5)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">M (Hours)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={pertM}
                onChange={(e) => setPertM(Number(e.target.value) || 0.5)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">P (Hours)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={pertP}
                onChange={(e) => setPertP(Number(e.target.value) || 0.5)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">Calculated PERT Estimate</span>
            <span className="font-mono text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {pertExpected} hours
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Kanban Task Effort Breakdown
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Work Item</th>
                  <th className="py-2.5 px-4 text-right">O / M / P</th>
                  <th className="py-2.5 px-4 text-right">PERT (h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {t.code}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200 truncate max-w-xs">
                      {t.title}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right text-slate-500 tabular-nums whitespace-nowrap">
                      {t.pert.optimistic} / {t.pert.mostLikely} / {t.pert.pessimistic}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {t.pert.expectedHours.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
