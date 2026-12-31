**CodeofDuty Hackathon** · Round 2 · The Build

# BriefReady

Turn vague client requests into clear project plans.

> A client writes:
>
> “We need a modern website for our bakery, ASAP. It should have a menu page and a contact form.”
>
> **Confirmed** say it back · **Unclear** ask what they mean · **Missing** who writes the content?

**Team CRUX**
Nishant · Backend Developer
31 December 2026

- **Live app:** <https://briefready-frontend-zeta.vercel.app/>
- **Backend:** <https://briefready-backend-sage.vercel.app/>
- **Source:** <https://github.com/nishantp0229/Briefready>

| 9/9 | 6/6 | 3 | 1 of 3 |
|---|---|---|---|
| mocked provider tests passed | requirement regression tests passed | AI providers in a fallback chain | Round 3 commitments already implemented |

## 01 Problem and motivation

Freelancers, independent developers and small teams often receive project requests by chat or email. Pages, features, content, deadline or the definition of done may be missing. When the builder guesses, the two sides can end up expecting different results, and the cost appears later as rework, delay or unpaid changes.

### What published research says

- Incomplete or hidden requirements were the most cited problem in Austria (9 of 14) and tied second in Brazil (31 of 74) in the NaPiRE survey.
- 52% of projects completed in the previous 12 months had scope creep or uncontrolled scope changes (PMI, Pulse of the Profession, 2018).

These studies cover software and business projects in general, not only freelance websites.

## 02 Our solution

BriefReady is for developers and freelancers who scope their own work. Paste a client's request and it separates what was said from what still needs an answer, then helps turn that into questions, deliverables and a brief you can edit.

### Before and after

*An illustrative example of intended output, written by us. It is not a capture from the application.*

“We need a modern website for our bakery, ASAP. It should have a menu page and a contact form.”

| Status | Finding | Evidence |
|---|---|---|
| Confirmed | Website for a bakery, with a menu page and contact form | “website for our bakery”, “a menu page and a contact form” |
| Unclear | Visual style | “modern” |
| Unclear | Deadline | “ASAP” |
| Missing | Who provides text and photos | Not stated |
| Missing | Definition of done | Not stated |

**First questions to send:** When do you need it by? Who will provide the menu, text and photos? What must work for you to call it finished?

## 03 What works today: the Round 2 MVP

| Feature | What you can do |
|---|---|
| Request input | Paste a client request and start the analysis |
| Requirement classification | See Confirmed, Unclear and Missing findings |
| Evidence highlighting | Link a finding to its phrase in the original request |
| Deliverables checklist | Track completion, include or exclude items, add your own |
| Client questions | Prioritise, filter, edit, track and add questions |
| Editable project brief | Generate and edit a brief in structured or Markdown view |
| Copy and export | Copy the brief, or download it as Markdown or text |

Also included: input validation (non-empty, up to 12,000 characters), sample request loading, a keyboard shortcut to submit, finding filters and analysis counts, and AI provider fallback.

Browser interactions, mobile layouts and downloads have not all been tested; see section 6.

## 04 Technical architecture

```mermaid
flowchart TD
    A["Client request<br>Pasted by the user"] --> B["React frontend<br>Input, results, brief editing"]
    B -->|"POST /analyze · JSON"| C["FastAPI backend<br>Input validation · response validation · evidence checks"]
    C --> D["NVIDIA NIM<br>primary"]
    D -->|fallback| E["Groq<br>second"]
    E -->|fallback| F["OpenRouter<br>third"]
    D --> G["Validated analysis → project brief<br>Returned to the frontend for review"]
    E --> G
    F --> G
```

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS v4, JavaScript |
| Backend | Python, FastAPI; REST with JSON |
| Hosting | Vercel, with separate frontend and backend projects |
| Source control | Git and GitHub |

| Order | Provider | Configured model |
|---|---|---|
| 1 | NVIDIA NIM | `nvidia/nemotron-3.5-lightning-30b-a3b` |
| 2 | Groq | `openai/gpt-oss-120b` |
| 3 | OpenRouter | `openrouter/free` |

The backend calls chat-completion APIs over HTTP. Fallback happens on eligible errors and failures. `openrouter/free` is an alias, so it does not identify one fixed model.

## 05 How the analysis works, and what we improved

| Step | Detail |
|---|---|
| Request | Client's words |
| Input check | 1 to 12,000 characters |
| AI analysis | Atomic items, classified |
| Verification | Quotes and structure |
| Brief | Questions, deliverables |

| Improvement | The problem | What changed |
|---|---|---|
| Atomic requirement extraction | Several requirements bundled into one finding | They are separated, so each can be checked and questioned on its own |
| Evidence verification and recovery | Weak link between a finding and the client's words | Quotes are checked against the request, with recovery to reconnect findings to source wording |
| Coverage checks | Important decisions left out | Targeted checks cover topics such as payment and delivery or pickup for relevant online-ordering requests |
| Question consistency | Questions drifting from the findings | Client questions are aligned with the identified gaps |
| Response validation | Malformed AI output | Structure is validated before results are returned |
| Provider fallback | One service failing or hitting limits | NVIDIA NIM, then Groq, then OpenRouter |

**About accuracy.** These changes make results easier to check and failures easier to handle. We have not benchmarked classification accuracy, so we quote no accuracy figure. A matching quote proves the words appear in the request, not that they were understood correctly. The user reviews every finding.

**Security measures:** AI credentials are used by the backend, not the frontend; the backend rotates NVIDIA API keys on authentication failures; logging is designed to avoid exposing secrets or client text; and production CORS allows the actual frontend origin.

## 06 Testing and results

### Automated

| Test group | Coverage | Result |
|---|---|---|
| Mocked provider tests, no live API credits used | Fallback, authentication errors, rate limits, server errors, malformed responses, missing keys, validation failures | 9/9 passed |
| Requirement regression tests | Classification and evidence handling | 6/6 passed |
| Frontend logic checks | Quote verification, deliverables, questions, brief generation | Passed |
| Production build | `npm run build` | Successful |
| Vite preview | Main page and review page | HTTP 200 |

### Production API

| Check | Result |
|---|---|
| Backend root endpoint | HTTP 200, “Welcome to BriefReady API” |
| `POST /analyze` with the `text` field | HTTP 200 |

For a bakery request the API returned a bakery website, cake browsing and online ordering as Confirmed; payment method and delivery or pickup as Missing; and three prioritised questions. Evidence quotes matched the request.

### Browser

After we fixed a production CORS setting, the live frontend displayed the bakery analysis with two Confirmed and two Missing findings.

### Not yet tested

- Full browser automation.
- Complete mobile and cross-device checks.
- Every interaction, including downloads.
- Structured user testing.

Frontend and backend were both deployed from commit `2a92adb`.

## 07 Round 1 plan versus Round 2 delivery

| Area | Planned | Delivered |
|---|---|---|
| Stack | React, Tailwind CSS, Python, FastAPI | Kept, built with Vite |
| AI service | Gemini API | NVIDIA NIM with Groq and OpenRouter fallbacks |
| Hosting | Vercel and a Python host | Vercel for both |
| Analysis | Classification with quote checks | Added atomic extraction, evidence recovery and coverage checks |
| AI failures | Retry invalid JSON once, show a message | Response validation, provider fallback, error handling |

## 08 Round 3 roadmap

### Our three commitments from Round 1

| Commitment, in our original words | Status |
|---|---|
| Evidence highlight: “click an item to see its phrase in the original” | Implemented |
| Why it matters: “each question explains what depends on the answer” | Not yet implemented |
| Reply loop: “paste the client's reply to see which gaps are filled” | Not yet implemented |

**Evidence highlight** is in the MVP: select a finding to locate and highlight its source phrase, including repeated phrases, with keyboard cross-linking. In Round 3 we will verify it across devices.

**Why it matters.** Example: “Which payment methods should customers be able to use?” The answer determines the payment gateway, checkout and integration work. We will add a reason to each question, link it to its requirement, explain its priority and validate it so dependencies are not invented.

**Reply loop.** Example: the client replies, “Customers should be able to pay using UPI and credit cards.” The payment gap closes and the brief updates. We will compare the reply with open findings, verify evidence against the reply, update only what it answers, keep vague or conflicting answers open and preserve the user's edits.

### Stretch goals (proposals, not commitments)

| Priority | Goal |
|---|---|
| 1 | Saved projects and brief version history |
| 2 | Detection of conflicting client instructions |
| 3 | Accuracy benchmark: a curated test set measuring precision, recall and evidence-match rate |
| Later | PDF export, project templates, dependency mapping |

Long-term ideas: Hindi and Hinglish support, and client collaboration on shared briefs.

## 09 Limitations, responsible use and team

### Current limitations

- Results depend on external AI providers, their availability and their limits.
- AI can miss or misread requirements. The output is a draft, not an agreed specification.
- Testing gaps are listed in section 6.

**Data handling.** Request text is sent to a third-party AI provider (NVIDIA NIM, Groq or OpenRouter), and that provider's data terms apply. Remove personal or confidential details before pasting.

**Team contribution. Nishant, Backend Developer:** BriefReady — an AI-powered project requirement analyzer that identifies Confirmed, Unclear, and Missing requirements from client requests, links findings to evidence in the original text, generates prioritized questions and deliverables, and creates an editable project brief.

**Other team members:** None — solo project.

**AI assistance.** AI tools helped draft this document and our Round 1 deck, including an early frontend prototype. Tools used to build the product: Claude, OpenCode, ChatGPT

BriefReady's aim is simple: ask before building. Round 2 delivers that workflow as a deployed application, and Round 3 finishes the two commitments still open.
