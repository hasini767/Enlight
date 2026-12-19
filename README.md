# enlight

**Understand more. Remember better. Learn your way.**

enlight is an adaptive, humane educational platform supporting two age categories (`Below 14` and `14 and above`) without collecting a date of birth.

## What's Included

- **Landing, Sign-up, Login, Onboarding & Demo Mode** (no birth date required; positive learner-strength titles)
- **Curriculum for two learner groups**:
  - **Below 14 (5 subjects)**: Math, History, Language, Science, Geography
  - **14 and above (5 subjects)**: Politics, Coding, Business, Advanced Science, Current Affairs (balanced, neutral, source-dated)
- **7-stage Lesson Experience**:
  1. Style selection (Simple, Story-based, Visual, Real-world, Step-by-step, Exam-focused)
  2. Personalized AI explanations (Groq primary → Gemini fallback → curated demo content)
  3. Interactive safe diagrams (flowcharts, mind maps, timelines, concept maps, comparison cards)
  4. Story mode with key takeaways & reflection questions
  5. Audio narration (Web Speech API, speed/volume controls, captions & transcript), Storyboard Video Player, and optional Quick-Cut mode with guardian toggle
  6. Gamified practice (multiple choice, true/false, fill-in-the-blank, match pairs, arrange steps, short answer, scenario)
  7. Assessment results with encouraging feedback, strengths, areas to review, and next-lesson recommendation
- **Document-to-Lesson Studio**: Upload PDF, DOCX, TXT, MD, CSV files or paste notes to convert them into structured text, audio narration scripts, video storyboards, diagrams, stories, and quizzes.
- **Progress, Achievements, Profile, Accessibility Settings & Privacy Notice**
- **Rotating Random Facts** across Technology, Science, History, Contemporary issues, Media literacy, and Everyday problem solving

## Environment Variables (Secrets)

Never commit live keys to source control. Configure these in **Settings > Secrets** (or local `.env`, using `.env.example` as a guide):

- `GROQ_API_KEY` — Fast primary AI explanations, stories, and document conversion
- `HINDSIGHT_API_KEY` / `HINDSIGHT_API_URL` — Optional learner memory/context layer (gracefully degrades to local memory when unset)
- `CLERK_PUBLISHABLE_KEY` / `VITE_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` — Clerk authentication keys
- `GEMINI_API_KEY` — Server-side fallback AI engine via `@google/genai`
- `DATABASE_URL` — Optional PostgreSQL URL for production database migration

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run lint
```

## Architecture

- `shared/types.ts` — Shared TypeScript domain contracts
- `server.ts` — Express REST API server + Vite middleware (port 3000)
- `server/config.ts` — Environment configuration
- `server/db.ts` — Seeded datastore repository
- `server/services/` — `aiService.ts` (Groq + Gemini), `hindsightService.ts`, `documentParser.ts` (PDF/DOCX/TXT), `learningServices.ts`, `rateLimit.ts`
- `src/pages/` — Landing, Auth/Onboarding, Dashboard, Learn Library, Lesson Experience, Document Studio, Practice & Results, Progress & Achievements, Profile, Settings, Privacy & 404
