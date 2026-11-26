import React, { useState } from 'react';
import {
  CheckCircle2,
  Play,
  RefreshCw,
  ShieldAlert,
  TrainFront,
  XCircle,
} from 'lucide-react';
import {
  METRO_STATIONS,
  type FareTransaction,
  type TestCaseItem,
} from '../types.ts';

interface FareLabViewProps {
  testCases: TestCaseItem[];
  transactions: FareTransaction[];
  onCalculateFare: (payload: {
    entryStation: string;
    exitStation: string;
    cardId: string;
    eventId: string;
    sameStationPolicy: boolean;
  }) => Promise<{
    outcome: {
      valid: boolean;
      status: 'Charged' | 'Rejected' | 'Duplicate Ignored';
      fareAmount: number;
      stationSpan: number;
      reason: string;
    };
  }>;
  onRunTestCase: (id: string) => Promise<void>;
  onRunAllTests: () => Promise<void>;
}

export const FareLabView: React.FC<FareLabViewProps> = ({
  testCases,
  transactions,
  onCalculateFare,
  onRunTestCase,
  onRunAllTests,
}) => {
  const [entryStation, setEntryStation] = useState('S01');
  const [exitStation, setExitStation] = useState('S18');
  const [cardId, setCardId] = useState('CARD-5021');
  const [eventId, setEventId] = useState(() => `EVT-${Date.now().toString().slice(-6)}`);
  const [sameStationPolicy, setSameStationPolicy] = useState(true);
  const [manualInputMode, setManualInputMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runningAll, setRunningAll] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<{
    valid: boolean;
    status: 'Charged' | 'Rejected' | 'Duplicate Ignored';
    fareAmount: number;
    stationSpan: number;
    reason: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await onCalculateFare({
        entryStation,
        exitStation,
        cardId,
        eventId,
        sameStationPolicy,
      });
      setLastOutcome(res.outcome);
    } finally {
      setSubmitting(false);
    }
  };

  const generateNewEventId = () => {
    setEventId(`EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
  };

  const handleRunAll = async () => {
    setRunningAll(true);
    try {
      await onRunAllTests();
    } finally {
      setRunningAll(false);
    }
  };

  const handleRunOne = async (id: string) => {
    setRunningId(id);
    try {
      await onRunTestCase(id);
    } finally {
      setRunningId(null);
    }
  };

  const passCount = testCases.filter((t) => t.status === 'Pass').length;
  const failCount = testCases.filter((t) => t.status === 'Fail').length;

  return (
    <div className="space-y-8">
      {/* Top Split: Interactive 60-Station Calculator + Live Outcome */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TrainFront className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                60-Station Metro Fare Calculator Prototype
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setManualInputMode((v) => !v)}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {manualInputMode ? 'Use Station Selector' : 'Enter Raw Station Codes'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="entry-station" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tap-In Station
                </label>
                {manualInputMode ? (
                  <input
                    id="entry-station"
                    type="text"
                    value={entryStation}
                    onChange={(e) => setEntryStation(e.target.value)}
                    placeholder="e.g. S01, S61, XX"
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                ) : (
                  <select
                    id="entry-station"
                    value={entryStation}
                    onChange={(e) => setEntryStation(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">-- Missing Tap-In --</option>
                    {METRO_STATIONS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} · {s.name} (Zone {s.zone})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label htmlFor="exit-station" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tap-Out Station
                </label>
                {manualInputMode ? (
                  <input
                    id="exit-station"
                    type="text"
                    value={exitStation}
                    onChange={(e) => setExitStation(e.target.value)}
                    placeholder="e.g. S18, S99, empty"
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                ) : (
                  <select
                    id="exit-station"
                    value={exitStation}
                    onChange={(e) => setExitStation(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">-- Missing Tap-Out --</option>
                    {METRO_STATIONS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} · {s.name} (Zone {s.zone})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="card-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Synthetic Smart Card ID
                </label>
                <input
                  id="card-id"
                  type="text"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label htmlFor="event-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Idempotency Event ID
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="event-id"
                    type="text"
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={generateNewEventId}
                    title="Generate new Event ID"
                    aria-label="Generate new Event ID"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameStationPolicy}
                  onChange={(e) => setSameStationPolicy(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Allow zero-fare same-station grace exit</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white whitespace-nowrap shrink-0"
              >
                {submitting ? 'Calculating...' : 'Calculate & Record Fare'}
              </button>
            </div>
          </form>
        </section>

        {/* Deterministic Output Panel */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Engine Output &amp; Policy Verdict
            </h3>

            {lastOutcome ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2">
                    {lastOutcome.status === 'Charged' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : lastOutcome.status === 'Duplicate Ignored' ? (
                      <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                    )}
                    <span className="font-display text-sm font-semibold">
                      {lastOutcome.status}
                    </span>
                  </div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {lastOutcome.fareAmount} INR
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Station Span</div>
                    <div className="font-mono font-semibold mt-0.5 tabular-nums">
                      {lastOutcome.stationSpan} stations
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Validation Result</div>
                    <div className="font-medium mt-0.5">
                      {lastOutcome.valid ? 'Accepted' : 'Safely Rejected'}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lastOutcome.reason}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Submit a tap-in/tap-out journey on the left to inspect deterministic fare calculation.
                Submit the same Event ID twice to verify duplicate tap idempotency.
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Pricing rule: 10 INR base + 5 INR per 6-station tier across S01–S60, capped at 60 INR.
          </div>
        </section>
      </div>

      {/* Task A Fare-Table Test Cases */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Task A — Fare-Table Verification Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {passCount} Passed · {failCount} Failed · {testCases.length} Total Scenarios
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRunAll()}
            disabled={runningAll}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningAll ? 'Running Suite...' : 'Run All Test Cases'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Test ID</th>
                <th className="py-3 px-4">FR</th>
                <th className="py-3 px-4">Scenario</th>
                <th className="py-3 px-4">Inputs</th>
                <th className="py-3 px-4">Expected</th>
                <th className="py-3 px-4">Actual Outcome</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Execute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {testCases.map((tc) => (
                <tr key={tc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {tc.testId}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {tc.requirementId}
                  </td>
                  <td className="py-3 px-4 text-slate-800 dark:text-slate-200 max-w-xs">
                    {tc.scenario}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {tc.entryStation || 'NONE'} → {tc.exitStation || 'NONE'}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                    {tc.expectedResult}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-xs">
                    {tc.actualResult}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium">
                    {tc.status === 'Pass' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pass</span>
                      </span>
                    ) : tc.status === 'Fail' ? (
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Fail</span>
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">Pending</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={runningId === tc.id}
                      onClick={() => void handleRunOne(tc.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium text-slate-700 dark:text-slate-200"
                    >
                      {runningId === tc.id ? 'Running...' : 'Run'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Transaction & Reconciliation Ledger (Task D) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Task D — Live Transaction &amp; Reconciliation Ledger
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Synced across connected clients with correlation event IDs and masked card records.
          </p>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No fare calculations recorded in this session yet. Calculate a fare above to populate the ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Event ID</th>
                  <th className="py-3 px-4">Card</th>
                  <th className="py-3 px-4">Journey</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fare (INR)</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 px-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {tx.eventId}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {tx.cardId}
                    </td>
                    <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                      {tx.entryStation || 'NONE'} → {tx.exitStation || 'NONE'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap font-medium">
                      {tx.status === 'Charged' ? (
                        <span className="text-emerald-700 dark:text-emerald-400">Charged</span>
                      ) : tx.status === 'Duplicate Ignored' ? (
                        <span className="text-amber-700 dark:text-amber-400">Duplicate Ignored</span>
                      ) : (
                        <span className="text-red-700 dark:text-red-400">Rejected</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums whitespace-nowrap">
                      {tx.fareAmount}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 max-w-sm truncate">
                      {tx.reason}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500 whitespace-nowrap">
                      {tx.operatorName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
