# Real Model-Backed QA Evidence

These results were generated through the real `resume.analyze` procedure with temporary persistence isolated from the database. The three scenarios passed structured-output assertions for score range, summary, strengths, weaknesses, section suggestions, and conditional job-match visibility.

| Scenario | Score | Job match visible | Keyword gaps | Summary |
| --- | ---: | :---: | --- | --- |
| early-career designer | 60 | no | — | The resume provides a concise overview of a Junior UX Designer's foundational skills and internship background, but it lacks specific metrics, detailed project contexts, and a structured layout with professional sections. |
| SaaS product designer | 65 | yes | — | The resume establishes a relevant foundation in B2B SaaS product design, covering discovery, prototyping, and design systems. It needs measurable impact and more detail around stakeholder communication and formal research methods. |
| career switcher | 75 | yes | — | The resume shows strong foundational alignment with an Associate Product Manager role through customer empathy, analytical thinking, and cross-functional collaboration, but needs quantitative metrics and expanded product-execution detail. |

## Findings and refinements

The early-career scenario correctly omitted the role-alignment card when no job description was provided. This behavior is enforced server-side as well as requested in the prompt, so a model response cannot accidentally expose an irrelevant match section. The SaaS and career-switcher scenarios both surfaced the match card only when a target role was present.

The model output was structurally usable across all three runs. The app still treats the response as untrusted input: it parses the strict schema, applies the job-match guard, and keeps copyable rewrite text separate from its rationale. During refinement, the UI gained an explicit history-load error state and clipboard failure recovery so users are not left with silent failures. The QA harness is kept as a manual model-backed run rather than part of the default local test command to avoid consuming model calls on every check.

Temporary persistence calls intercepted: 3. No QA resume content was written to the production history table.
