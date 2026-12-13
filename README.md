<div align="center">
  <img src="./public/edugram-logo.jpg" alt="EduGram Logo" width="120" style="border-radius: 24px;" />

  # EduGram
  **Connect Globally. Learn Together. Grow Beyond Borders.**

  [![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
  [![SQLite](https://img.shields.io/badge/SQLite-node:sqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
  [![Google Gemini](https://img.shields.io/badge/Google%20Gemini%20API-2.5%20Flash%20%2B%20Embeddings-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
  [![Capacitor](https://img.shields.io/badge/Android-Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
</div>

---

## Overview & Purpose

**EduGram** is a full-stack academic social network, verified opportunity discovery hub, and AI-powered study companion built for students, lecturers, and universities worldwide.

### Purpose — Why EduGram?
Talented students—especially across developing and underrepresented regions—often miss life-changing international scholarships, research internships, and hackathons due to:
- **Fragmented & unverified information** scattered across dozens of websites and social media groups
- **Language barriers** when communicating with international professors and research labs
- **Lack of structured proof-of-skills portfolios** that clearly connect hands-on projects to admissions criteria
- **Limited personalized guidance** for tailoring Statements of Purpose, CVs, and study plans

**EduGram's purpose** is to unify verified global opportunities, academic networking, multilingual collaboration, and **Google Gemini AI** mentoring into a single mobile-first platform—available on both **Web** and **Android (Capacitor)**—so every learner can connect globally, learn together, and grow beyond borders.

---

## Google Gemini API Integrations

EduGram integrates **5 distinct Google Gemini API capabilities** via the official `@google/genai` SDK (`server/gemini.ts`) to power real, domain-specific academic workflows:

| # | Gemini API Capability | Model / Mode | Where It Is Used in EduGram | Backend Endpoint |
|---|---|---|---|---|
| 1 | **Conversational & Reasoning Text Generation** | `gemini-2.5-flash` (`generateContent`) | • **EduGram AI Chat** (personalized scholarship & study advisor)<br>• **AI Career & CV Assistant** (Bio polish, Skill-Gap insights, CV tailoring)<br>• **AI Study Assistant** (Beginner/Intermediate/Advanced explanations, flashcards, 7-day study plans)<br>• **AI Reply Tone Drafter & Thread Summarizer** in Messages | `POST /api/messages/conversations/:convId/messages`<br>`POST /api/ai/career`<br>`POST /api/ai/study`<br>`POST /api/ai/draft-reply`<br>`POST /api/ai/summarize` |
| 2 | **Structured Output (JSON Mode)** | `gemini-2.5-flash` (`responseMimeType: 'application/json'`) | • **Natural-Language Opportunity Matcher** parses free-text queries (e.g. *"fully funded masters in Europe for IT"*) into structured `{ region, studyLevel, fundingType, category, keywords }` filters | `POST /api/ai/opportunities-match` |
| 3 | **Semantic Embeddings & Cosine Ranking** | `gemini-embedding-001` (`embedContent`) | • **Semantic Opportunity Ranking** embeds both the student's query and opportunity descriptions, then ranks matched scholarships/internships by cosine similarity | `POST /api/ai/opportunities-match` |
| 4 | **Multimodal Vision** | `gemini-2.5-flash` (`inlineData` image + prompt) | • **Gemini Vision Caption** in the Home Feed post composer analyzes uploaded project screenshots, diagrams, or campus photos to generate academic captions and skill tags | `POST /api/ai/analyze-image` |
| 5 | **Multilingual Translation** | `gemini-2.5-flash` (`generateContent`) | • **Translate with Gemini** translates incoming messages from international lecturers and study-group peers in real time | `POST /api/ai/translate` |

> **Graceful Fallback:** If `GEMINI_API_KEY` is not set or quota is unavailable, the backend automatically falls back to deterministic responses so the app remains demoable offline.

---

## Main Features

- **1. Role-Based Authentication & Academic Verification**
  - Sign up or log in as a **Student**, **Lecturer**, **University / Institution**, or **Other**.
  - Automatic `.edu` / `.ac.*` academic email verification badges, salted `scrypt` password hashing, and HMAC-SHA256 Bearer token sessions.
- **2. Academic Home Feed, Stories & Gemini Vision Composer**
  - Share projects, research insights, achievements, and official university announcements across **For You**, **Following**, and **Global** feeds.
  - Interact with likes, bookmarks, comments, campus stories, and **Gemini Vision Caption** to auto-describe uploaded project screenshots and suggest skills.
- **3. Verified Opportunities Hub & Application Tracker**
  - Discover verified scholarships, internships, hackathons, competitions, and fellowships (e.g., Erasmus Mundus, ETH Zürich ESOP, DAAD EPOS, Chevening, MEXT, CERN Openlab).
  - Filter by category, region, funding type, and study level; track personal progress (`Saved → Preparing Docs → Applied → Interview`); and use **Gemini Natural-Language Matcher + Semantic Embeddings** to find best-fit programs.
- **4. Multilingual Academic Messaging & AI Copilot**
  - Direct-message professors, collaborate in cohort study groups, and chat with the pinned **EduGram AI Assistant**.
  - One-tap **Translate with Gemini**, **AI Reply Tone Chips** (`Concise`, `Polite`, `Formal`), and instant **Thread Summarization**.
- **5. Interactive Courses, Quizzes & AI Study Assistant**
  - Follow structured university courses, track lesson completion, take interactive concept quizzes, and unlock completion certificates.
  - Generate **Beginner / Intermediate / Advanced** explanations, study flashcards, and 7-day study plans with Gemini.
- **6. Proof-of-Skills Portfolio & AI Career Assistant**
  - Showcase verified skills, structured project cards (problem, contribution, tech stack, measurable outcome), achievements, and certificates.
  - Use Gemini to polish academic bios, identify skill gaps, and tailor CVs for target scholarships.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite 6
- **Backend:** Node.js, Express 5, `node:sqlite` (zero-dependency persistent SQLite), `node:crypto`
- **AI:** Google Gemini API (`@google/genai` — `gemini-2.5-flash` & `gemini-embedding-001`)
- **Mobile:** Capacitor Android (`com.edugram.app`)

---

## Project Structure

```text
MLH/
├── public/
│   └── edugram-logo.jpg         # EduGram brand logo
├── server/
│   ├── index.ts                 # Express app entry point & .env loader
│   ├── db.ts                    # SQLite schema & initial seed data
│   ├── auth.ts                  # scrypt password hashing & HMAC token auth
│   ├── gemini.ts                # Google Gemini API client (Text, JSON, Embeddings, Vision)
│   └── routes/
│       ├── auth.ts              # /api/auth/*
│       ├── profile.ts           # /api/profile/*
│       ├── feed.ts              # /api/feed/*
│       ├── opportunities.ts     # /api/opportunities/*
│       ├── messages.ts          # /api/messages/*
│       ├── courses.ts           # /api/courses/*
│       ├── notifications.ts     # /api/notifications/*
│       └── ai.ts                # /api/ai/*
├── src/
│   ├── api/client.ts            # Typed frontend API client
│   ├── components/              # AuthScreen, HomeFeed, OpportunitiesHub, MessagesView, CoursesView, AccountPortfolio
│   ├── data/mockData.ts         # Initial seed dataset
│   └── types/edugram.ts         # Shared TypeScript interfaces
├── android/                     # Capacitor native Android project
├── capacitor.config.ts          # Capacitor configuration
└── .env.example                 # Environment variable template
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your Google Gemini API key (from [Google AI Studio](https://aistudio.google.com/apikey)):
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=4000
```

### 3. Run Frontend & Backend Together
```bash
npm run dev:all
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000` (Health check: `GET /api/health`)

### Demo Account
- **Email:** `atheek@stu.cmb.ac.lk`
- **Password:** `EduGram2026!`

---

## Building the Android APK (Capacitor)

1. *(Optional for physical phone testing over Wi-Fi)* Set your PC's LAN IP in `.env`:
   ```env
   VITE_API_BASE_URL=http://<YOUR_PC_IP>:4000
   ```
2. Build and sync web assets into `android/`:
   ```bash
   npm run cap:sync
   ```
3. Build the debug APK (requires Android SDK / Android Studio):
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`
