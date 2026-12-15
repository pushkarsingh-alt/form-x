# AGENTS.md — FormX Developer & Agent Guide

This document establishes the project scope, architectural rules, coding standards, and milestone boundaries for developers and AI agents working on **FormX**.

---

## 1. Project Overview & Academic Purpose

**FormX** is a form creation and response collection platform whose primary academic mission is to demonstrate **Formal Language and Automata Theory** in an applied, tangible software project.

Instead of delegating validation to native runtime regular expression engines (`RegExp`), FormX validates field inputs through a **custom-built, theoretical automata engine** that demonstrates:
1. **Regular Expression Parsing & AST Construction**
2. **Thompson's Construction** (translating regex ASTs into Non-deterministic Finite Automata with $\epsilon$-transitions)
3. **$\epsilon$-Closure Computation**
4. **Subset Construction / Powerset Construction** (converting NFA to Deterministic Finite Automata)
5. **DFA Simulation & Acceptance Checking** (validating candidate input strings against the automaton)

---

## 2. Project Scope & Features

### Core Planned Features (Future Milestones)
- **Admin Authentication:** Simple, secure admin login using JWT and bcrypt.
- **Form Management:** Form creation, title/description editing, question configuration, closing/opening forms.
- **Custom Regex Validation:** Admin specifies regular expression patterns for text inputs to be validated by the custom automata engine.
- **Public Form Access:** Shareable public URLs for respondents to fill out and submit responses.
- **Response Validation:** Real-time and/or submission-time field validation powered by the custom automata package.
- **Response Management & Export:** Viewing collected responses per form and exporting responses to CSV.

### Scope Boundaries / Forbidden "Anti-Features"
To maintain focus on the academic core and ensure codebase simplicity, **NEVER** introduce:
- **No AI / LLM features:** Do not add AI assistants, prompt builders, or LLM-based form generators.
- **No native regex validation for custom patterns:** The custom automata engine must be the validator for custom regex patterns. JavaScript's built-in `RegExp` should never replace or shortcut the automata engine.
- **No real-time collaboration / WebSockets:** Form editing is single-user admin; do not introduce Socket.io, WebSockets, or CRDTs.
- **No file uploads / cloud storage:** Do not add S3, Multer, or file input questions.
- **No external analytics or tracking:** No Google Analytics, telemetry, or complex telemetry infrastructure.
- **No complex build systems:** Keep npm workspaces. Do not introduce Turborepo, Nx, Docker swarms, or microservices.
- **No TypeScript:** The project strictly uses standard modern JavaScript (ES modules).

---

## 3. Architecture Principles

FormX is structured as a lightweight monorepo with three isolated packages:

```text
FormX/
├── client/     # Frontend (React + Vite + Tailwind CSS + React Router)
├── server/     # Backend REST API (Node.js + Express + MongoDB/Mongoose)
└── automata/   # Theoretical Engine (Pure JavaScript + Vitest)
```

### Architectural Isolation
1. **`automata/` is standalone and zero-dependency:**
   - Must never depend on `express`, `mongoose`, or `react`.
   - Contains pure algorithms and theoretical data structures (State, Transition, NFA, DFA, AST).
   - Designed to run equally well in both Node.js (server) and the browser (client).
   - Fully testable in isolation using Vitest.

2. **`server/` is a lean REST API:**
   - Express handles HTTP routing, request parsing, and error responses.
   - Interacts with MongoDB via Mongoose.
   - Consumes the `automata` package for backend validation checks.

3. **`client/` is a clean Single Page Application (SPA):**
   - Built with Vite for rapid development.
   - Styled with utility-first Tailwind CSS.
   - Routed using React Router.
   - Communicates with `/api` endpoints via simple `fetch` calls.

---

## 4. Coding Conventions

- **Language:** Standard JavaScript with ECMAScript Modules (`import` / `export`). Use `"type": "module"` in `package.json`.
- **Formatting:** Clean, consistent indentation (2 spaces), readable variable and function names.
- **Comments & Documentation:** Document theoretical algorithms clearly, referencing textbook automata theory concepts (e.g., Thompson's construction base cases, $\epsilon$-closure, subset construction transition tables).
- **Error Handling:**
  - In `server`: Use structured JSON responses (`{ error: 'Descriptive message' }`) and appropriate HTTP status codes (400 for validation errors, 401 for unauthorized, 404 for not found, 500 for internal errors).
  - In `automata`: Throw custom, informative Error types (e.g., `RegexSyntaxError`, `AutomataError`) with character position indicators where applicable.
- **Dependencies:** Minimize third-party dependencies. Prefer native modern Node.js and browser APIs.

---

## 5. Milestone Cadence & Rules for AI Agents

- **Milestone Discipline:** Strictly implement only what is requested in the active milestone tag.
  - *Tag 1:* Initial setup and development environment only. No auth, no DB models, no automata algorithms.
  - *Future tags:* Follow explicit task instructions one tag at a time.
- **Git Restrictions:** Do **NOT** create git commits or tags unless explicitly directed by the user.
- **Preserve Existing Work:** Never blindly overwrite user files; inspect existing directories before modifying.
