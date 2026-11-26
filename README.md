# MetroFlow — Case 65 Public Transport Smart Card Dashboard

Full-stack **React + Node.js (Express) + MongoDB (Mongoose) + WebSocket (`ws`)** task management dashboard and deterministic 60-station metro fare calculator built for **Case 65: Public Transport Smart Card** (`ENG24CS0133` — Monish V, Section 5B).

## Key Capabilities

- **Real-Time Kanban Task Board (Task B & Lab L2.4)**: Backlog, Ready, In Progress, Review/Testing, and Done columns with configurable WIP limits, blocker notes, PERT three-point estimates `(O + 4M + P) / 6`, and instant WebSocket synchronization across connected clients.
- **Deterministic 60-Station Fare Calculator & Test Lab (Task A, C, D)**: Server-side `calculateFare` engine covering stations `S01`–`S60`, idempotent duplicate tap detection, missing tap-in/tap-out guards, and live Task A test case verification (`TC-01` through `TC-10`).
- **V-Model & Traceability Explorer (Labs L1.1–L1.5)**: Interactive V-Model phase pairing, exit criteria, and bidirectional `FR-01`–`FR-05` traceability matrix.
- **Authentication & Security**: `scrypt` password hashing with per-user salts, HMAC-SHA256 Bearer tokens stored in client memory, strict input validation against NoSQL operator injection, and authenticated WebSocket upgrades.
- **MongoDB + Preview Fallback**: Connects to MongoDB via Mongoose when `MONGODB_URI` is set in `.env`, and automatically falls back to local JSON persistence (`data/store.json`) if `MONGODB_URI` is omitted.

## Local Setup & GitHub Push

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   # Add your MongoDB connection string:
   # MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/metroflow
   ```

3. Start the development server (Express + WebSocket + Vite on port 3000):
   ```bash
   npm run dev
   ```

4. Production build:
   ```bash
   npm run build
   npm start
   ```

5. Push to GitHub (`.env` and `data/` are excluded via `.gitignore`):
   ```bash
   git init
   git add .
   git commit -m "feat: Case 65 task management dashboard with React, Node.js, MongoDB & WebSockets"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
