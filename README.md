# VELVISHER — Examination Management System

Next.js + MongoDB system where examiners paste questions, AI structures them into a proper paper, PDFs are generated, and papers auto-release to all assigned centers at the scheduled time.

## Stack

- Next.js 16 (App Router)
- MongoDB + Mongoose
- Auth.js (credentials + JWT sessions)
- PDFKit question-paper generation
- Local AI extractor (+ optional OpenAI)
- Role-based access: `ADMIN` · `EXAMINER` · `CENTER`

## Setup

1. Install dependencies

```bash
npm install
```

2. Configure env

Copy `.env.example` to `.env.local` and set:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/velvisher-ems
# or MongoDB Atlas:
# MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/velvisher-ems
AUTH_SECRET=long-random-secret
PAPER_TOKEN_SECRET=another-long-random-secret
CRON_SECRET=cron-secret
# optional
# OPENAI_API_KEY=sk-...
```

3. Seed demo users + centers

```bash
npm run seed
```

4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Vercel deploy

Login fails with **Server error / problem with the server configuration** when Auth.js has no secret or MongoDB is not set.

In Vercel → Project → **Settings → Environment Variables**, add for Production (and Preview):

| Name | Value |
|------|--------|
| `MONGODB_URI` | MongoDB Atlas connection string (`mongodb+srv://...`). In Atlas, allow Network Access `0.0.0.0/0`. |
| `AUTH_SECRET` | Random string, e.g. `openssl rand -base64 32` |
| `NEXTAUTH_SECRET` | Same value as `AUTH_SECRET` |
| `AUTH_URL` | `https://your-deployment.vercel.app` (no trailing slash) |
| `PAPER_TOKEN_SECRET` | Another random string |
| `CRON_SECRET` | Random string for the distribute cron |

Redeploy after saving variables. The first successful login seeds demo users if the database is empty.

### Demo logins

| Role | Email | Password |
|------|-------|----------|
| Examiner | examiner@velvisher.local | Exam@12345 |
| Center | center@velvisher.local | Exam@12345 |
| Admin | admin@velvisher.local | Exam@12345 |

## Flow

1. Examiner creates an exam
2. Pastes free-form questions → **Extract with AI**
3. **Generate PDF** paper
4. Selects centers + schedule → papers stay sealed
5. At `releaseAt`, cron/poll unlocks papers for every center
6. Center downloads checksummed PDF

## Auto distribution

Call on a schedule (every minute recommended):

```bash
curl -X POST -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/distribute/cron
```

Center dashboard also opportunistically releases due papers on refresh.

## Security included

- RBAC middleware + API checks
- Rate limiting on sensitive routes
- Audit logs in MongoDB
- Time-locked paper vault
- SHA-256 PDF checksums
- `no-store` downloads + hardened headers
