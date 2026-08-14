# Resume Spark

Resume Spark is a small AI-powered resume feedback workspace for people who want a sharper, more targeted application without losing their own voice. A user pastes a resume, optionally adds a target job description, and receives a structured review with a score, strengths, weaknesses, section-level suggestions, keyword gaps, and copyable rewrites.

## Problem

Resume feedback is often vague, inconsistent, or disconnected from the role a person is applying for. Resume Spark focuses the experience on a small set of decisions a user can act on immediately: what is working, what is unclear, what evidence is missing, which job language is absent, and how one weak line could be rewritten without inventing experience.

## Core flow

The user starts on a landing page that explains the product in one sentence and leads into the workspace. The workspace accepts resume text and an optional job description. The user signs in before analysis so the result can be saved to their private history. The server sends the content to the built-in LLM integration, parses the strict JSON response, enforces the no-job-description behavior, saves the result, and returns it to the UI. The user can then request a one-click rewrite for a section suggestion and copy the returned text directly into their resume.

## Tech stack

| Layer | Choice | Why it fits this mini-app |
| --- | --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, shadcn/ui | Fast, responsive interface with accessible primitives |
| Backend | Node.js, Express, tRPC 11 | Typed procedures keep the browser/server contract close together |
| AI | Built-in server-side `invokeLLM` integration | Keeps credentials off the client and supports JSON Schema responses |
| Persistence | MySQL/TiDB through Drizzle ORM | Stores user-owned analysis history with typed queries |
| Auth | Manus OAuth scaffold | Provides protected procedures and session handling out of the box |
| Testing | Vitest | Covers procedure behavior without requiring live model calls |

## Structured output contract

Every analysis is required to include the five core fields: `overallScore`, `summary`, `strengths`, `weaknesses`, and `sectionSuggestions`. Each section suggestion includes a section name, priority, observation, next action, and example language. The response also includes `jobMatch`, which is an object containing an alignment score, summary, matched keywords, and keyword gaps when a job description is supplied; otherwise the server forcibly sets it to `null` even if the model returns an unexpected object.

The rewrite procedure returns a second strict object with `rewrittenText` and `rationale`. The rewritten text is intentionally separated from the explanation so the UI can present it as copyable resume-ready content.

## Prompt design decisions

The analysis prompt uses a role-specific system instruction rather than a loose request for “feedback.” It establishes the evaluation dimensions—clarity, evidence, impact, relevance, and scanability—so the score is anchored to consistent criteria. It also instructs the model to analyze only supplied material and never invent employers, metrics, technologies, credentials, or achievements. This is important because a resume coach should improve framing without fabricating evidence.

The prompt is conditional. When a target role is present, the model is explicitly asked to compare the resume against it and populate the job-match object. When the role is absent, the prompt asks for `null`, and the server applies the same rule after parsing as a defensive guarantee. Both analysis and rewrite requests use JSON Schema with `strict: true`, which makes the API contract explicit and reduces UI branching around malformed responses.

The rewrite prompt receives the original text, the section name, and limited resume context. It asks for better specificity and impact while preserving truth. The model is not allowed to add unverified numbers or responsibilities. This produces a rewrite users can copy without confusing creative drafting with factual claims.

## Visual direction

The interface uses a minimalist Scandinavian direction: pale cool gray backgrounds, generous spacing, black Space Grotesk headings, restrained DM Sans body copy, and soft blue/blush accents. The geometric shapes stay behind the content as low-contrast forms, while the feedback results use blue and pink cards to distinguish strengths, weaknesses, and role alignment without adding visual noise.

## Testing

The repository includes seven passing Vitest tests. The suite checks the required structured analysis fields, server-side enforcement of `jobMatch: null`, preservation of job-match data when a role is supplied, copyable rewrite payloads, short-input validation, authenticated history retrieval, and the existing session logout behavior.

The following realistic scenarios were used as acceptance cases during refinement:

| Scenario | Expected behavior |
| --- | --- |
| Early-career designer resume with no job description | Returns core feedback and hides role alignment entirely |
| Product designer resume plus SaaS product-design role | Shows alignment score, matched keywords, and keyword gaps |
| Operations resume with generic “responsible for” bullets | Surfaces specificity and evidence weaknesses, then offers a rewrite |
| Career-switcher resume with transferable projects | Keeps suggestions grounded in supplied projects rather than inventing experience |
| Very short or empty input | Disables analysis and returns a clear validation message |

The project was validated with `pnpm test`, `pnpm check`, and `pnpm build`. The interface was also checked at desktop and mobile-oriented responsive breakpoints through the live preview.

## Future improvements

With more time, the next improvements would be streaming progress for long analyses, a resume upload parser for PDF and DOCX, richer history detail pages, edit-and-retry controls for individual suggestions, and a version comparison view that shows how a score changes after edits. A production launch would also benefit from rate limits, deletion controls for stored resume text, and more explicit privacy messaging around AI processing.

## Local development

```bash
pnpm install
pnpm dev
pnpm test
pnpm check
pnpm build
```

The project is designed for the managed full-stack web environment. Server-side model credentials are injected by the platform and are never placed in client code or committed to `.env` files.
