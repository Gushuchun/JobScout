# Contributing to AI Job Matcher

Thanks for your interest in contributing!

## Development Setup

```bash
git clone https://github.com/Gushuchun/JobScout.git
cd ai-job-matcher
nvm use          # Requires Node 22
npm install
npm run dev      # Start dev mode
```

## Before Submitting

```bash
npm run format:check   # Ensure code is formatted
npm run lint           # Ensure TypeScript compiles
npm test               # Ensure all 78 tests pass
npm run build          # Ensure build succeeds
```

## Code Style

- TypeScript strict mode
- Prettier for formatting (auto-applied on save recommended)
- Functional components with hooks
- TailwindCSS utility classes (no inline styles in content scripts)
- Tests required for new features

## Project Architecture

See [README.md](README.md#project-structure) for the code layout.

The core AI engine is a lightweight TypeScript ReAct (Reasoning + Acting) loop in `src/background/agent-engine/engine.ts` — about 200 lines replacing what would normally be a Python LangGraph backend.
