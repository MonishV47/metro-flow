import React, { useState } from 'react';
import { Check, Copy, Database, GitBranch, Server, ShieldCheck } from 'lucide-react';

interface RepoSetupViewProps {
  dbMode: 'mongodb' | 'local-fallback';
  hasMongoUri: boolean;
}

const ENV_TEMPLATE = `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/metroflow
JWT_SECRET=<your-long-random-secret>
PORT=3000`;

const GIT_COMMANDS = `git init
git add .
git commit -m "feat: Case 65 task dashboard with React, Node.js, MongoDB & WebSockets"
git branch -M main
git remote add origin https://github.com/<your-username>/case65-metroflow-dashboard.git
git push -u origin main`;

const MONGOOSE_SNIPPET = `const TaskSchema = new Schema({
  id: { type: String, required: true, unique: true, index: true },
  code: { type: String, required: true },
  title: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['Backlog', 'Ready', 'In Progress', 'Review/Testing', 'Done'],
    default: 'Backlog',
  },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'] },
  module: { type: String, enum: ['Task A', 'Task B', 'Task C', 'Task D', 'Task E'] },
  pert: { optimistic: Number, mostLikely: Number, pessimistic: Number, expectedHours: Number },
});`;

export const RepoSetupView: React.FC<RepoSetupViewProps> = ({ dbMode, hasMongoUri }) => {
  const [copiedBlock, setCopiedBlock] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlock(id);
      setTimeout(() => setCopiedBlock(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked in iframe
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture & Live DB Status */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <Database className="w-4 h-4" />
            <h3 className="font-display text-sm font-semibold">MongoDB Integration</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Active mode:{' '}
            <strong className="text-slate-900 dark:text-white">
              {dbMode === 'mongodb' ? 'Connected to MongoDB (Mongoose)' : 'Local JSON Store Fallback'}
            </strong>
            . {hasMongoUri ? 'MONGODB_URI detected.' : 'Add MONGODB_URI to .env to bind MongoDB Atlas or local mongod.'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <Server className="w-4 h-4" />
            <h3 className="font-display text-sm font-semibold">Express + WebSocket Sync</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            REST mutations in <span className="font-mono">server.ts</span> persist state and broadcast real-time
            events over <span className="font-mono">ws</span> on port 3000.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <h3 className="font-display text-sm font-semibold">GitHub Secret Safety</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <span className="font-mono">.gitignore</span> excludes <span className="font-mono">.env*</span>,{' '}
            <span className="font-mono">data/</span>, and <span className="font-mono">node_modules/</span> so
            credentials never leak on push.
          </p>
        </div>
      </section>

      {/* GitHub Push Steps */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Push Repository to GitHub
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void copyText('git', GIT_COMMANDS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {copiedBlock === 'git' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedBlock === 'git' ? 'Copied' : 'Copy Commands'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
          {GIT_COMMANDS}
        </pre>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Environment File (.env)
            </h3>
            <button
              type="button"
              onClick={() => void copyText('env', ENV_TEMPLATE)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copiedBlock === 'env' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedBlock === 'env' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
            {ENV_TEMPLATE}
          </pre>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Mongoose Schema (server/models.ts)
            </h3>
            <button
              type="button"
              onClick={() => void copyText('schema', MONGOOSE_SNIPPET)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copiedBlock === 'schema' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedBlock === 'schema' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
            {MONGOOSE_SNIPPET}
          </pre>
        </section>
      </div>
    </div>
  );
};
