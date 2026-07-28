# AI Job Matcher

AI-powered job matching browser extension for [BOSS Zhipin](https://www.zhipin.com). Upload your resume, browse jobs normally on BOSS, and get real-time AI match scores — no backend required.

## Features

- **Resume Analysis** — Upload PDF/DOCX/TXT and get AI-powered deep analysis with streaming output
- **Real-time Job Matching** — Browse BOSS search results, click one button to batch-analyze all jobs
- **6-Dimension Scoring** — Skill match, experience match, responsibility match, education match, city commute, salary match
- **Smart Tiering** — Jobs auto-categorized as "Value" (high match) or "Practice" (lower match)
- **Application Tracker** — Track your applications from pending → applied → HR viewed → interviewed → offered
- **Multi-Provider LLM** — Supports DeepSeek, OpenAI, and Zhipu GLM
- **Privacy First** — All data stored locally in your browser (IndexedDB). Your API key stays in Chrome's secure storage.
- **Zero Backend** — No server, no database, no account needed. Just a Chrome extension + your own LLM API key.

## Quick Start

### 1. Install

1. Download the latest `.crx` from [Releases](https://github.com/Gushuchun/JobScout.git)
2. Open `chrome://extensions/`, enable **Developer mode**
3. Drag the `.crx` file into the page

Or build from source:

```bash
git clone https://github.com/Gushuchun/JobScout.git
cd ai-job-matcher
npm install
npm run build
# Load the dist/ directory as an unpacked extension
```

### 2. Configure LLM

1. Click the extension icon → **Settings** tab
2. Choose a provider (DeepSeek recommended), enter your API key
3. Click **Test Connection** → **Enable**

### 3. Upload Resume

1. Go to **Resumes** tab → **Upload**
2. Select a PDF/DOCX/TXT file
3. Click **Analyze** to get AI analysis

### 4. Match Jobs on BOSS

1. Go to [zhipin.com](https://www.zhipin.com/web/geek/job) and log in
2. Search for jobs normally
3. Click the floating **AI Analyze** button at the bottom
4. Match scores appear on each job card

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension Framework | Chrome Manifest V3, CRXJS |
| UI | React 18, TailwindCSS, Lucide Icons |
| AI Engine | Custom TypeScript ReAct Agent (200 LOC) |
| Storage | IndexedDB (idb), chrome.storage.local |
| LLM APIs | DeepSeek, OpenAI, Zhipu GLM (OpenAI-compatible) |
| File Parsing | pdfjs-dist, mammoth.js |
| Testing | Vitest, Testing Library, fake-indexeddb |

## Project Structure

```
src/
├── background/           # Service Worker
│   ├── agent-engine/     # ReAct AI Engine (~200 lines)
│   ├── agents/           # 3 AI agents (analyzer, matcher, filter)
│   ├── tools/            # Agent tools
│   └── db/               # IndexedDB CRUD
├── popup/                # Extension popup UI (React)
│   └── pages/            # 7 pages (Dashboard, Resumes, etc.)
├── sidepanel/            # Side panel UI
├── content/              # Injected into BOSS pages
│   └── ui/               # MatchBadge, BatchBar, ScoreOverlay
└── shared/               # Types, constants, utils
```

## Scripts

```bash
npm run dev          # Dev mode with HMR
npm run build        # Production build
npm test             # Run 78 tests
npm run lint         # TypeScript type check
npm run format       # Prettier format
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).
