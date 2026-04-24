# Will Management — Features 8, 11, 12 — Setup Guide

## What's in this project

| Feature | Description |
|---------|-------------|
| **Feature 8**  | Death Event Submission — 3-step modal to upload death certificate + evidence |
| **Feature 11** | AI Will Summary + Claude Chatbot — document analysis & legal Q&A powered by Claude AI |
| **Feature 12** | Legal Flags — rule-based compliance checks + resolve/dismiss workflow |

---

## Requirements

- **Node.js v18 or higher** — https://nodejs.org/
- **MongoDB** — local install OR MongoDB Atlas (free cloud)
- **Anthropic API Key** — for Feature 11 AI agent. Get one at https://console.anthropic.com/

---

## Step 1 — Configure the Backend

Edit `server/.env`:

```env
# MongoDB — choose one:
MONGO_URI=mongodb://localhost:27017/will-management
# MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/will-management

PORT=8000

# Anthropic API Key — required for Feature 11 AI agent
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxx
```

---

## Step 2 — Install All Dependencies

```bash
npm run install:all
```

---

## Step 3 — Run the Project

```bash
npm start
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000

---

## Manual Startup

**Terminal 1 — Backend:**
```bash
cd server && npm install && npm run dev
```

**Terminal 2 — Frontend:**
```bash
npm install && npm run dev
```

---

## MongoDB Setup

### Option A — Local MongoDB
1. Install: https://www.mongodb.com/try/download/community
2. Start:
   - macOS: `brew services start mongodb-community`
   - Linux: `sudo systemctl start mongod`
   - Windows: `net start MongoDB`
3. Use: `MONGO_URI=mongodb://localhost:27017/will-management`

### Option B — MongoDB Atlas (Free Cloud)
1. Go to https://www.mongodb.com/atlas → Create free account
2. Create free M0 cluster
3. Database Access → add user with password
4. Network Access → add your IP (or 0.0.0.0/0)
5. Connect → Drivers → copy the connection string
6. Paste in `server/.env` as `MONGO_URI`

**Note:** Without MongoDB, the app uses in-memory storage — still fully works, but data resets on server restart.

---

## Seed Sample Data

```bash
curl -X POST http://localhost:8000/api/v1/seed
```

---

## Postman API Testing Guide

Base URL: `http://localhost:8000`
Sample Will ID: `66292bd3a0c4f60000000000`

### Health Check
```
GET /api/health
```

### Feature 8 — Death Events

```
POST /api/v1/death-events/submit
Content-Type: multipart/form-data

Form fields:
  willId:           66292bd3a0c4f60000000000
  deathDate:        2024-01-15
  verifierNote:     Verified by family lawyer
  deathCertificate: [attach PDF/JPG file]
  evidenceFiles:    [attach up to 3 files]
```

```
GET /api/v1/death-events/66292bd3a0c4f60000000000
GET /api/v1/death-events
```

### Feature 11 — AI Summary & Chatbot

```
GET  /api/v1/ai/will-summary/66292bd3a0c4f60000000000
POST /api/v1/ai/will-summary/66292bd3a0c4f60000000000   (force regenerate)
```

```
POST /api/v1/ai/chat
Content-Type: application/json

{
  "willId": "66292bd3a0c4f60000000000",
  "messages": [
    { "role": "user", "content": "Who are the beneficiaries in this will?" }
  ]
}
```

Multi-turn (include full history):
```json
{
  "willId": "66292bd3a0c4f60000000000",
  "messages": [
    { "role": "user", "content": "What assets are listed?" },
    { "role": "assistant", "content": "There are 3 assets..." },
    { "role": "user", "content": "What is the total value?" }
  ]
}
```

### Feature 12 — Legal Flags

```
GET  /api/v1/flags/66292bd3a0c4f60000000000
GET  /api/v1/flags/66292bd3a0c4f60000000000/summary
POST /api/v1/flags/scan/66292bd3a0c4f60000000000
```

Resolve a flag:
```
PATCH /api/v1/flags/:flagId/resolve
Content-Type: application/json

{
  "status": "resolved",
  "verifierNote": "Verified and confirmed"
}
```
Status options: `resolved` | `dismissed` | `needs_human_approval`

### Will Data
```
GET /api/v1/wills
GET /api/v1/wills/66292bd3a0c4f60000000000
POST /api/v1/seed
```

---

## Feature 11 — AI Agent Details

The AI uses **Anthropic Claude** (`claude-opus-4-5`) for two features:

1. **Will Summary** — Parses the will and returns structured JSON with:
   - Human-readable summary
   - Assets list with type and value
   - Beneficiaries with percentage shares
   - Legal clauses

2. **Legal Chatbot** — Multi-turn assistant with context about the will, specializing in Bangladeshi inheritance law.

Without API key → rule-based fallback (still works, no AI).

---

## Bugs Fixed in This Version

1. `vite.config.js` — proxy was pointing to wrong port `1403` → fixed to `8000`
2. All frontend API calls — replaced hardcoded `http://localhost:8000` with relative `/api/` paths
3. `DeathEventSubmissionModal` — removed spurious auth header; added state reset on close
4. `DeathEvent.jsx` — modal now starts closed (opens on button click)
5. `LegalFlagsPanel` — removed unnecessary auth token logic
6. `package.json` — removed `@tailwindcss/postcss` (v4 plugin incompatible with Tailwind v3)
7. `server/index.js` — fixed AI model from non-existent `claude-opus-4-6` to `claude-opus-4-5`
8. `server/index.js` — added GET all death events route and will listing routes
