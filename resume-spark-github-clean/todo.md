# Project TODO

- [x] Define the strict resume feedback JSON contract with overall score, summary, strengths, weaknesses, and section-by-section suggestions
- [x] Add optional job-description matching with alignment score and keyword gaps
- [x] Add one-click LLM rewrite procedure for weak bullets and summary sections
- [x] Add persistent feedback history schema, queries, and UI
- [x] Implement secure server-side LLM calls through the built-in integration
- [x] Build Scandinavian landing page and resume analysis workspace
- [x] Add conditional job-match results only when a job description is provided
- [x] Add copyable rewrite text and polished loading, empty, and error states
- [x] Add Vitest coverage for validation, prompt/structured-output handling, and history behavior
- [x] Test 3–5 realistic resume inputs and refine rough edges
- [x] Write README.md with problem, approach, tech stack, prompt design decisions, and future improvements
- [x] Enforce `jobMatch: null` server-side when no job description is provided and test the guard
- [x] Add explicit history-load and clipboard-copy error handling
- [x] Add Vitest coverage for history retrieval behavior
- [x] Run 3–5 realistic end-to-end resume analysis scenarios through the actual procedure flow and document the outputs as QA evidence
- [x] Run real model-backed resume scenarios through the analysis procedure without mocking the AI payload
- [x] Save a committed QA evidence note summarizing each scenario, job-match visibility, and refinements
- [ ] Create an organized GitHub upload package with fewer than 100 included files while preserving the working app
