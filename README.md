# NIVARAN

> **A Clinical Wellness Sanctuary & Adaptive Addiction Recovery Platform**  
> *Built by **THE HEXA-GRAMS** for Health-Hack 2026.*

---

## Overview

**NIVARAN** replaces the "brute-force willpower" model with deterministic biometric calculations, clinical safety guardrails, and progressive AI-assisted daily protocols. Cold-turkey attempts often fail because blood-sugar dips and sympathetic nervous system overdrive drain executive control.

NIVARAN stabilizes metabolic baselines (BMI, BMR, TDEE, hydration) and pairs them with neuroplastic recovery scaling across four structured addiction tracks.

---

## Recovery Tracks

| Code | Track | Core Focus |
| :--- | :--- | :--- |
| `sm` | **Mobile & Screen Detox** | Morning dopamine blackouts, grayscale friction, notification quarantine, screen-free sleep anchors |
| `sa` | **Smoking & Alcohol Recovery** | Extra hydration clearance (`+0.4L/day`), oral/kinetic substitution, physiological sigh & urge-surfing |
| `gm` | **Compulsive Gaming Reset** | Over-stimulation reset, posture decompression, Zone 2 movement, deep-work rebuilding |
| `jf` | **Junk Food & Sugar Freedom** | Glucose stabilization, high-satiety whole-food nutrition, dopaminergic tastebud reset |

---

## Key Features Built

### 1. Progressive Clinical & AI Engine (`apps/api`)
- **FastAPI REST Backend** (`http://localhost:8000`, root redirects to interactive Swagger UI at `/docs`).
- **Deterministic Biometric Math (`app/engine/metrics.py`):**
  - BMI & category classification
  - Mifflin-St Jeor BMR & activity-scaled TDEE
  - Track/BMI-aware calorie targets & hydration baseline (`35 ml/kg`, `+0.4L` for `sa`)
  - 4 recovery phases:
    - *Phase 1 (Days 1–7):* Acute Withdrawal & Stabilization
    - *Phase 2 (Days 8–21):* Dopamine Rewiring & Habit Substitution
    - *Phase 3 (Days 22–60):* Stress Inoculation & Trigger Mastery
    - *Phase 4 (Days 61+):* Neuroplastic Maintenance & Identity
- **Automatic Clinical Guardrails (`app/engine/guardrails.py`):**
  - Safety rules for asthma/respiratory conditions, hypertension/cardiac history, joint/knee/back pain, diabetes/prediabetes, lactose intolerance/vegan diet, high BMI (`≥ 30`), and Phase 1 energy limits.
- **Progressive Gemini AI Synthesizer (`app/services/synthesizer.py`):**
  - Scales task difficulty across the user's exact `target_days` (`0–25%` Early, `26–70%` Middle, `71–100%` Final).
  - Incorporates biometrics, diagnostic weak spots (survey scores ≥ 2), and the user's 5 most recent `urge_logs` triggers.
  - Model fallback chain: `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.5-flash` → `gemini-2.5-flash`.
  - Gracefully falls back to a deterministic 7-day rotating mission engine when `GEMINI_API_KEY` is missing or unavailable.
- **Two-Tier Caching:** In-memory cache + Supabase `daily_prescriptions` cache (bypassable via `?force_refresh=true`).

#### API Endpoints
| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/` | Redirects to `/docs` |
| `GET` | `/health` | Service health check |
| `POST` | `/api/v1/prescriptions/generate?force_refresh=bool` | Generates or returns cached daily prescription |
| `POST` | `/api/v1/prescriptions/recalculate-profile` | Updates `profiles` in Supabase and regenerates today's prescription |
| `POST` | `/api/v1/urges/log` | Logs craving telemetry to `urge_logs` and returns intensity-tiered coping tactics |

---

### 2. Database, Auth & Security (`supabase/`)
Three ordered SQL migrations define the PostgreSQL schema and Row Level Security (RLS):
- `001_initial_schema.sql` — core tables, indexes, and RLS policies
- `002_diagnostic_survey.sql` — diagnostic survey & dynamic timeline columns on `track_progress`
- `003_complete_schema_upgrade.sql` — consolidated upgrade: drops `daily_logs.completed_at` default/NOT NULL and adds `late_tasks`, adds `daily_prescriptions.why_this_works`, removes broad public `SELECT` on `profiles` and adds `public.is_username_taken(candidate)` RPC, adds `started_date`/`timezone` anchor columns on `track_progress` for midnight calendar lock, and creates the modular `public.user_relics` table with RLS

| Table | Purpose |
| :--- | :--- |
| `public.profiles` | User biometrics, `active_track`, `medical_flags`, `medical_notes`, `dietary_preference`, `avatar_url` |
| `public.track_progress` | Per-track `current_day`, `streak`, `shields`, `severity_score`, `severity_level`, `target_days`, `survey_responses`, `started_date`, `timezone` |
| `public.daily_prescriptions` | Cached daily plans (`special_mission`, `routine_tasks`, `diet_protocol`, `exercise_protocol`, `mental_protocol`, `why_this_works`) |
| `public.daily_logs` | Checklist state (`tasks_completed`), `late_tasks`, and nullable `completed_at` timestamp |
| `public.user_relics` | Modular per-track unlocked relics (`relic_key`, `stage`: `clay`/`bronze`/`brass`/`gold`, `metadata`, `unlocked_at`) |
| `public.urge_logs` | Craving intensity (1–10), `trigger_type`, `notes`, and `surfed_successfully` |

**Security:**
- RLS is enabled on all 6 tables with strict `auth.uid()` ownership policies.
- Public username checks use the `SECURITY DEFINER` RPC `public.is_username_taken(candidate TEXT)` returning only a boolean—no biometric or medical fields are exposed.

---

### 3. Frontend Sanctuary (`apps/web`)
Built with Next.js 14 (App Router), TypeScript, and Tailwind CSS:

| Route | Description |
| :--- | :--- |
| `/` | Landing sanctuary with rotating `BackgroundMandalas`, top-right `ThemeToggle`, **Enter NIVARAN** (`/auth?tab=login`), and **About Us** (`/explore`). |
| `/auth` | Dark-mode-aligned Sign In / Sign Up / Continue as Guest Seeker. Existing users with recovery progress route straight to `/dashboard`; new or incomplete users route to `/explore`. |
| `/explore` | Protocol overview, tracks, science & safety guide, conditional **Return to Dashboard** button (when coming from `/dashboard` with active progress), and the 4-step Onboarding Modal: **Track → Biometrics → 10-Question Diagnostic Survey → Results & Plan Generation**. |
| `/dashboard` | Main recovery sanctuary with metabolic cards, interactive checklist (`SpringCheck`), daily diet/exercise/mental protocols, `UrgeSOSModal`, `Sidebar` drawer (inline biometric editor + link to `/explore?from=dashboard`), Day 1 guest access, Day 2+ **Login Required** modal, and dual-layer persistence (Supabase + `localStorage`). |
| `/dashboard/[track]` | Route helper that switches the active track and redirects to `/dashboard`. |

**Diagnostic Scoring (`apps/web/src/lib/constants/surveys.ts`):**
- 10 track-specific questions (`0–3` points each, normalized to `1.0–10.0`):
  - `1.0–3.5` (**minor**) → **21-Day Rapid Habit Reset**
  - `3.6–7.0` (**moderate**) → **35-Day Neuroplastic Rewiring**
  - `7.1–10.0` (**severe**) → **54-Day Deep Stabilization & Tapering Protocol**

**UI & Developer Tooling:**
- Custom components: `LivingMandala`, `BackgroundMandalas`, `TrophyProgress`, `FloatingMandalaWidget`, `SpecularButton` (WebGL2), `SpringCheck`, `Stepper`, `BranchedMenu` / `StaggeredMenu`, `ThemeToggle`.
- Branded Next.js error boundaries: `error.tsx` and `global-error.tsx` with retry and stale-cache reset.
- Light/dark theme contrast audit script: `npm run audit:theme --prefix apps/web`.
- Dev stability in `apps/web/next.config.mjs`: polling file watcher (`poll: 800`) and webpack in-memory dev cache to avoid Windows/OneDrive file-lock issues.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, GSAP, Lucide/Hugeicons |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, `google-genai`, `supabase-py` |
| **Database & Auth** | Supabase (PostgreSQL, Row Level Security, `@supabase/ssr`) |
| **AI Engine** | Google Gemini (`gemini-3.5-flash-lite` primary with fallback chain + deterministic engine) |
| **Graphics & Motion** | SVG Mandala Generators, WebGL2 Specular Shaders, `canvas-confetti` |

---

## Project Structure

```text
Nivaran/
├── apps/
│   ├── api/                        # FastAPI backend & AI synthesizer
│   │   ├── app/
│   │   │   ├── api/v1/endpoints/   # prescriptions.py, urges.py
│   │   │   ├── core/               # config.py, database.py
│   │   │   ├── engine/             # metrics.py, guardrails.py, synthesizer.py (re-export)
│   │   │   ├── schemas/            # Pydantic models
│   │   │   └── services/           # synthesizer.py (Gemini + deterministic fallback)
│   │   └── requirements.txt
│   └── web/                        # Next.js 14 frontend
│       ├── scripts/                # audit-theme-contrast.mjs
│       └── src/
│           ├── app/                # /, /auth, /explore, /dashboard, error boundaries
│           ├── components/         # dashboard/, mandala/, ui/
│           ├── lib/                # api.ts, constants/surveys.ts, supabase/
│           └── types/
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql
│       ├── 002_diagnostic_survey.sql
│       └── 003_complete_schema_upgrade.sql
├── .env.example
└── package.json
```

---

## Getting Started Locally

### Prerequisites
- Node.js 18+ & npm
- Python 3.10+
- Supabase project (optional — app runs in offline/local mode without credentials)
- Google Gemini API key (optional — falls back to deterministic prescriptions without it)

### 1. Environment Variables
Copy `.env.example` and configure your credentials:
- **Frontend (`apps/web/.env.local`):**
  ```env
  NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
  NEXT_PUBLIC_API_URL=http://localhost:8000
  ```
- **Backend (`apps/api/.env`):**
  ```env
  SUPABASE_URL=https://your-project-ref.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
  GEMINI_API_KEY=your-gemini-api-key
  ```

### 2. Supabase Database Setup
Run the three migrations in order in the Supabase SQL Editor (or via the Supabase CLI):
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_diagnostic_survey.sql`
3. `supabase/migrations/003_complete_schema_upgrade.sql`

### 3. Start the Backend (`apps/api`)
```bash
cd apps/api
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 4. Start the Frontend (`apps/web`)
From the repo root:
```bash
npm install --prefix apps/web
npm run dev
```
Useful scripts:
- `npm run dev:clean` — clears `.next` and starts Next.js dev server
- `npm run build` — production build
- `npm run lint` — ESLint check
- `npm run audit:theme --prefix apps/web` — light/dark WCAG contrast audit

Open [http://localhost:3000](http://localhost:3000).

---

## Roadmap

- [ ] **Wearable Sensor Integration:** Apple HealthKit / Google Health Connect sync for HRV, resting heart rate, and sleep stages.
- [ ] **AI Recovery Companion:** Conversational CBT & urge-surfing de-escalation agent.
- [ ] **Anonymous Peer Pods:** Zero-identity accountability circles.
- [ ] **Relapse Trigger Analytics:** Predictive vulnerability alerts from `urge_logs`, sleep, and routine adherence.
- [ ] **Cross-Platform Mobile App:** React Native / Expo client with craving-window notifications.

---

## Team

**THE HEXA-GRAMS** — *Health-Hack 2026*  
*Status: Active Development*
