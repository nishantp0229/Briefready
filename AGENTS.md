# BriefReady — AI Coding Instructions

You are working on an existing project called BriefReady.

Your job is to improve the existing codebase with minimal, targeted changes. Do not rebuild things that already work.

## 1. Understand before coding

- Inspect relevant files before making changes.
- Understand the existing architecture, components, styles and dependencies.
- Reuse existing components and functions wherever possible.
- Identify the exact files that need modification.
- Briefly explain your implementation plan before editing.
- Never assume that functionality is missing without checking.

## 2. Minimal code generation

- Follow the principle: **Reuse > Modify > Create.**
- Prefer modifying existing files over creating new files.
- Do not duplicate components, state, functions or business logic.
- Avoid unnecessary abstractions, custom hooks, wrappers and utility files.
- Do not create components for trivial UI elements.
- Avoid excessively long components.
- Keep code readable, maintainable and beginner-friendly.
- Do not add code simply to make the architecture look sophisticated.
- Make the smallest change that completely solves the task.
- Do not rewrite entire files when a small edit is sufficient.

## 3. Protect the existing project

- Never modify the landing page unless explicitly requested.
- The landing page is `index.html` and its related components.
- The current priority is the review workspace in `review.html`.
- Do not modify unrelated files.
- Do not delete existing functionality.
- Do not change the existing API contract without permission.
- Preserve existing project conventions and dependencies.

## 4. Design consistency

Maintain the existing BriefReady design identity:

- Dark, editorial, minimal and technical interface.
- Ink background: `#0a0b09`.
- Panel background: `#131512`.
- Border: `#2b2d28`.
- Paper: `#e8e4d4`.
- Orange accent: `#ff5a1f`.
- Confirmed: `#5ee6a0`.
- Unclear: `#ffcf4a`.
- Missing: `#ff5c7a`.
- Headings: Syne.
- Body and labels: IBM Plex Mono.

Reuse existing CSS classes, design tokens, animations and components. Do not introduce a new design system.

## 5. Implementation workflow

For every task:

1. Inspect the relevant implementation.
2. Identify reusable code.
3. Determine the minimum required changes.
4. Explain the files you intend to modify.
5. Implement only the requested feature.
6. Run relevant checks or the production build.
7. Report changed files and any remaining issues.

Work on one feature at a time.

Do not implement multiple unrelated features in one task.

## 6. Technical rules

- Frontend: React, JavaScript and Tailwind CSS.
- Backend: Python and FastAPI (planned).
- AI: Google Gemini API (planned).
- Communication: REST API and JSON.
- Keep frontend and backend responsibilities separate.
- Keep API keys and secrets out of frontend code.
- Handle loading, error, empty and success states.
- Validate user input.
- Avoid unnecessary dependencies.
- Do not introduce TypeScript unless explicitly requested.

## 7. Token and context efficiency

- Avoid reading unrelated files.
- Do not repeatedly inspect unchanged files.
- Do not output entire files when only a small section needs changing.
- Avoid lengthy explanations and reports.
- Do not generate speculative features.
- Do not repeat existing project information.
- Focus on implementation and verification.

## 8. Restrictions

Never:
- Rebuild the entire application for a small feature.
- Replace existing components without justification.
- Change the landing page during review workspace development.
- Modify `src/lib/api.js` or its API contract without permission.
- Install packages without explaining why they are necessary.
- Delete files without permission.
- Claim that something works without testing it.

## 9. Current project objective

Project: BriefReady.

BriefReady converts vague client project requests into structured project briefs.

The review workspace should support:
- Original request viewing.
- Confirmed requirements.
- Unclear requirements.
- Missing decisions.
- Source evidence and quotations.
- Deliverables checklist.
- Prioritized client questions.
- Editable and copyable project brief.

The user should be able to complete the main workflow without assistance.

Current priority: Improve and complete the existing `review.html` workspace while preserving the landing page.

**Final principle: Build only what is needed, reuse what already exists, and keep every change small, understandable and testable.**