# 🛡️ FinShield

### The digital immune system between viral hype and your capital.

FinShield is an AI-powered **Verification & Education Gateway** that intercepts a financial claim, tip, or URL in real time, cross-references it against RBI/SEBI records, scores the manipulation tactics behind it, and forces a short contextual lesson before showing the final verdict.

This build is set up to **deploy with zero backend setup** — no server to run, no database required. The AI pipeline runs as serverless functions, ready for **Vercel or Netlify**.

---

## Deploy in ~2 minutes

### Option A — Vercel (recommended)
1. Push this folder to a GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new) → Import the repo.
3. Vercel auto-detects Vite. Leave build settings as-is (`vite build`, output `dist`).
4. *(Optional)* Add an environment variable `GEMINI_API_KEY` for live LLM claim detection — get a free key at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey). Works without it too, via the built-in fallback engine.
5. Deploy. Your `/api/analyze` and `/api/quiz` routes go live automatically — the `api/` folder is picked up as serverless functions with no extra config.

### Option B — Netlify
1. Push this folder to a GitHub repo.
2. Go to [app.netlify.com/start](https://app.netlify.com/start) → Import the repo.
3. Netlify reads `netlify.toml` automatically (build command, publish dir, and functions folder are all pre-configured, including the `/api/*` → Functions redirect).
4. *(Optional)* Add `GEMINI_API_KEY` under Site settings → Environment variables.
5. Deploy.

### Local development
```bash
npm install

# Vercel
npx vercel dev

# or Netlify
npx netlify dev
```
Either command serves the frontend and the API functions together on one local port.

---

## The Problem

Social media algorithms amplify fake financial tips faster than any human can fact-check them. This creates **"Weaponized FOMO"** — manufactured urgency (`"100% guaranteed"`, `"secret crypto"`, `"limited slots"`) that pushes financially uneducated users into impulsive, unverified investments. Passive financial literacy courses can't intervene at the actual moment of decision.

## The Solution

FinShield sits at that moment. Paste a URL or claim, and it runs a five-step pipeline that produces an explainable risk score, a plain-language regulatory basis for that score, and a mandatory micro-lesson + quiz — so the pattern is learned, not just flagged.

---

## The 5-Step AI Pipeline

| # | Stage | What it does |
|---|-------|---------------|
| 1 | **Content Extraction** | Accepts a raw claim or a URL. If it's a URL, attempts a live fetch and strips it to plain text; falls back to analyzing the URL/text itself if unreachable. |
| 2 | **Behavioral Analysis (NLP Module)** | A lexicon-and-pattern scanner detects FOMO/urgency language (`"guaranteed"`, `"secret"`, `"urgent"`, abnormal percentage claims) and computes a **FOMO Index (0–100)**. |
| 3 | **Claim Detection (LLM)** | Extracted text is sent to the **Google Gemini API** to pull out discrete financial claims and named entities. A deterministic heuristic extractor is the automatic fallback if no API key is set. |
| 4 | **Evidence Retrieval** | Claims/entities are cross-referenced against a curated mock database modeled on real RBI/SEBI structures: registered entities (SEBI RIAs/RAs, RBI NBFCs), banned/flagged entities, and guideline clauses (SEBI Research Analyst Regulations, PFUTP Regulations, RBI deposit rules, etc). |
| 5 | **Explainable Risk Assessment** | Combines the FOMO Index and evidence matches into a **Risk Score (0–100)** and **Verdict** (`Safe` / `Caution Advised` / `High Risk` / `Fraudulent`), with a plain-English list of *why*. |

## The Knowledge Gate

Every scan ends at a **Knowledge Gate**:
- A **contextual micro-lesson** generated from what was actually detected in *this* content.
- A **dynamic 3-question quiz**, generated per-submission (Gemini, with a rotating detection-aware fallback bank so it works offline too).
- Answers are **strictly graded** server-side against the answer key.
- The **Risk Score and Verdict are always shown**, regardless of quiz score — the quiz teaches, it doesn't gate the safety information.

---

## Tech Stack

**Frontend:** React 18 (Vite) + Tailwind CSS — dark radar/scan-themed UI, animated processing state, live pipeline trace, SVG risk gauge.

**Backend:** Stateless serverless functions (Node.js) — no server process, no database. Same pipeline logic (`api/_lib/pipeline.js`) is shared by both the Vercel (`api/*.js`) and Netlify (`netlify/functions/*.js`) entry points.

**AI:** Google Gemini (`@google/generative-ai`) for claim extraction and knowledge-gate generation, with fully offline-safe heuristic fallbacks for both.

---

## Project Structure

```
FinShield/
├── README.md
├── package.json
├── vercel.json              # Vercel build + function runtime config
├── netlify.toml             # Netlify build + /api redirect config
├── .env.example
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── api/                      # Vercel serverless functions
│   ├── analyze.js
│   ├── quiz.js
│   └── _lib/
│       ├── pipeline.js       # The 5-step pipeline + knowledge-gate generation
│       └── mockDatabase.js   # RBI/SEBI mock registry, guidelines, FOMO lexicon
├── netlify/functions/        # Netlify equivalents (reuse api/_lib)
│   ├── analyze.js
│   └── quiz.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx                    # Hero, pipeline trace, section layout
    └── components/
        ├── Scanner.jsx             # URL/claim input + processing state
        ├── KnowledgeGate.jsx       # Micro-lesson + strict 3-question quiz
        └── Result.jsx              # Risk gauge, verdict, explainability
```

---

## What Makes FinShield Unique

- **Active interception** at the point of decision, not a passive course consumed in advance.
- **Contextual education** — the lesson and quiz are generated from the actual content submitted.
- **A mandatory knowledge gate**, not just a red banner.
- **An NLP compliance filter** grounded in real RBI/SEBI regulation categories.
- **A scalable, auditable architecture** — every risk score traces back to inspectable evidence.

## Impact

- **Instant literacy** at the exact moment a user is about to act on a claim.
- **Capital protection** by catching Ponzi/pump-and-dump patterns before money moves.
- **Market integrity** by reducing the reach of unregistered advisory activity.
- **Behavioral shift** — from trusting virality to habitually verifying against a registry.
- **Scalable defense** — the same pipeline generalizes to any claim, in any channel, at any volume.

---

## Conclusion

FinShield successfully bridges the dangerous gap between viral social media hype and slow financial literacy. By integrating intelligent AI with a robust MERN architecture, we provide a scalable, real-time defense system that transforms moments of risk into lasting capability.
