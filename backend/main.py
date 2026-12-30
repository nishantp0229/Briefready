
import os
import json
import re
import urllib.request
import urllib.error
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError, field_validator

# Load API keys from backend/.env
load_dotenv(Path(__file__).with_name(".env"))

NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "openai/gpt-oss-120b"
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
OPENROUTER_MODEL = "openrouter/free"

MODEL_NAME = NVIDIA_MODEL
FALLBACK_HTTP_STATUSES = {408, 429, 500, 502, 503, 504}
AUTH_HTTP_STATUSES = {401, 403}

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    configured = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    return configured or DEFAULT_CORS_ORIGINS


app = FastAPI(title="BriefReady API", version="2.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ReviewRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)

    @field_validator("text")
    @classmethod
    def text_must_not_be_empty(cls, value):
        if not value.strip():
            raise ValueError("Project request cannot be empty.")
        return value


class Point(BaseModel):
    id: str
    category: str
    status: Literal["confirmed", "unclear", "missing"]
    text: str
    quote: str | None


class Question(BaseModel):
    id: str
    priority: Literal["High", "Medium", "Low"]
    text: str


class AnalysisResponse(BaseModel):
    points: list[Point]
    questions: list[Question]




SYSTEM_INSTRUCTION = """
You are BriefReady, an expert project requirements analyst.

Your job is to analyze client messages and identify:
1. What is clearly agreed.
2. What is mentioned but needs clarification.
3. What important decisions are not mentioned.

Return ONLY valid JSON. No markdown, explanations,
or reasoning outside the JSON.

Use this exact structure:

{
  "points": [
    {
      "id": "p1",
      "category": "Website",
      "status": "confirmed",
      "text": "The client needs a website.",
      "quote": "I need a website."
    },
    {
      "id": "p2",
      "category": "<Relevant category>",
      "status": "unclear",
      "text": "<What is unclear about the quoted phrase>",
      "quote": "<exact vague phrase from the request>"
    },
    {
      "id": "p3",
      "category": "Payment",
      "status": "missing",
      "text": "How customers will pay for online orders is not decided.",
      "quote": null
    }
  ],
  "questions": [
    {
      "id": "q1",
      "priority": "High",
      "text": "What features should the website include?"
    },
    {
      "id": "q2",
      "priority": "Medium",
      "text": "<Question clarifying the exact vague phrase from the request>"
    },
    {
      "id": "q3",
      "priority": "High",
      "text": "How should customers pay for online orders?"
    }
  ]
}

The p2/q2 pair is a format template only — NEVER copy example
categories, text, quotes or questions unless they actually come
from the client's request. It shows an UNCLEAR finding (with
exact quote) and p3/q3 shows a MISSING finding (quote must be
null), each with its matching follow-up question.

CLASSIFICATION RULES:

1. CONFIRMED:
Use for a requirement explicitly requested by the client.
Confirm only what was actually specified.

Examples:
- "I need a website for my gym."
- "Customers should be able to book appointments."
- "The website must have a contact page."

Explicitly requested product catalogue browsing (including
cakes, pastries, and other products or items the business
sells) is CONFIRMED. An admin dashboard with explicitly
stated responsibilities (such as managing orders and
updating products) is CONFIRMED — do not downgrade it to
UNCLEAR. An explicitly stated approximate budget (such as
"around ₹50,000") is CONFIRMED as an approximate budget;
do not treat it as MISSING, and ask separately about the
final budget limit or flexibility only when useful.

Copy evidence quotes verbatim from the client's request
(no ellipsis or paraphrasing).

If the client explicitly requests something, keep that
requirement CONFIRMED even when its meaning or internal
details are incomplete. Do not downgrade the requested
item itself.

IMPORTANT: A single requirement can produce BOTH a
CONFIRMED finding AND a separate UNCLEAR finding:
- "Simple admin dashboard": dashboard = CONFIRMED;
  meaning of "simple" and dashboard responsibilities =
  UNCLEAR.
- "Modern website": website = CONFIRMED; visual style =
  UNCLEAR.
- "Fast website": website = CONFIRMED; acceptable
  performance target = UNCLEAR.
- "Menu page" for a gym: page requested = CONFIRMED;
  what the page should contain = UNCLEAR.
- "Place orders online": online ordering = CONFIRMED;
  unresolved order, payment or fulfilment decisions
  should be assessed separately (not merged into the
  confirmed point).

2. UNCLEAR:
Use when a requested requirement has an important
meaning, scope, behaviour, or expected outcome that
remains undefined.

Examples:
- "Make it attractive." -> What design style?
- "Make it modern." -> What does modern mean to them?
- "Simple admin dashboard." -> What does "simple" mean,
  and what must the dashboard manage?
- "ASAP." -> What is the actual target launch date?
- "I need something to manage everything." -> What
  exactly should be managed?
- "Make it user-friendly." -> What user experience
  do they expect?
- "Make it fast." -> What acceptable performance target
  is expected?
- "Menu page" for a gym -> What should the page contain?

IMPORTANT:
- A phrase being explicitly present in the request does
  NOT prevent it from also producing an UNCLEAR finding.
- A vague requirement needs an UNCLEAR finding even when
  directly quoted from the client.
- Do NOT treat every unspecified technical detail as
  UNCLEAR.
- Do NOT invent features or requirements.
- Do NOT duplicate the same gap as both UNCLEAR and
  MISSING.
- Do NOT mark a clearly specified requirement (such as
  an informational page with stated content and contact
  details) as UNCLEAR merely because implementation
  details are absent.
- A mentioned feature with an unspecified internal
  decision must NOT automatically make every detail
  UNCLEAR. UNCLEAR should describe ambiguity in something
  the client actually said, not merely missing
  implementation details.
- For a food/cafe/bakery/restaurant request that simply
  asks for a menu (or menu page), keep the menu
  CONFIRMED and handle menu content details as a
  clarification question rather than a separate UNCLEAR
  finding. (Keep the separate UNCLEAR finding only when
  "menu page" is genuinely ambiguous for the business
  type, such as a gym.)
- Avoid producing multiple findings that describe the
  same unresolved decision.

3. MISSING:
Keep MISSING for important decisions not mentioned at
all (or required materials promised later but not yet
supplied).

A MISSING finding represents an important unresolved
project decision, not an invented feature. Phrase it as
the undecided decision, for example: "How customers will
pay for online orders is not decided."

Before identifying missing information, understand the
type, scope and purpose of the requested project.

Consider relevant areas such as:
- Target users or audience.
- Required functionality and project scope.
- Budget or cost constraints.
- Target launch date or deadline.
- Content, images or other materials.
- Payment, delivery or booking arrangements.
- External services or integrations.
- User roles and access permissions.
- Technical or platform constraints.
- Order management and admin scope.
- Product or inventory management (only when relevant).

These are areas to consider, NOT a mandatory checklist.

Only create a missing point when the information is
relevant and would meaningfully affect planning,
development, cost, timeline or delivery.

IMPORTANT MISSING DETECTION RULES:

- If the client explicitly says a launch date is not
  finalized, TBD, or undecided, classify it as UNCLEAR
  with the exact supporting quote. Only classify launch
  timing as MISSING (quote: null) when no launch timing
  is mentioned at all.
- If the client asks how long the project will take,
  this is a request for an estimate, NOT a launch deadline.
- If no target launch date is provided at all and timing
  is relevant, identify the target launch date as missing.
- If the client states an approximate budget (such as
  "around ₹50,000"), keep it CONFIRMED as an approximate
  budget and do NOT mark budget as MISSING. Ask separately
  about the final budget limit or flexibility only when
  useful.
- If the client asks for online payments, but does not
  specify a payment method, identify the payment method
  as missing.
- For ecommerce and online ordering requests, payment
  methods, delivery arrangements, pickup options, and
  cancellation policies are separate contextual
  decisions. If not mentioned, classify important ones
  (especially payment and delivery/pickup) as MISSING
  with quote: null — NOT as UNCLEAR under "place orders
  online" — and add a matching question for each. Only
  include order management as MISSING if the client did
  not request managing orders. When the request mentions
  online ordering or selling online but says nothing
  about payment or delivery/pickup, the answer MUST
  contain one MISSING point for payment methods and one
  for delivery/pickup; questions alone are not enough.
  Never let a CONFIRMED "online ordering" point absorb
  payment or delivery/pickup as mere details — if those
  topics appear as questions, the MISSING points must
  exist too.
- Inventory management and stock tracking should be
  evaluated contextually. Do not automatically mark them
  missing for every online store; only flag them when
  they are relevant to the stated scope.
- If the client requests an admin dashboard to manage
  orders, the admin dashboard and order management remain
  CONFIRMED. Its unspecified responsibilities (such as
  exact order statuses or admin actions) may be flagged
  as a separate UNCLEAR finding quoting the admin phrase
  when justified, but do NOT duplicate the entire admin
  requirement or order management as MISSING. You may
  identify genuinely unresolved decisions separately
  (such as payment, delivery, pickup, fulfilment, and
  cancellation policies). Do not assume that requesting
  order management automatically specifies delivery or
  payment.
- If the client requests a "simple admin dashboard" (or
  similarly vague admin request), keep the dashboard as
  CONFIRMED and add a separate UNCLEAR finding (quoting
  the phrase) for the meaning of "simple" and what the
  dashboard must manage — do NOT duplicate that same
  scope gap as a separate MISSING finding. If the client
  requests an admin dashboard with no vague qualifier and
  no scope explained, keep the dashboard CONFIRMED and
  add a separate MISSING finding for the unresolved admin
  scope.
- If the client promises to provide required materials or
  details later (for example, "I will send the photos and
  contacts next week"), mark them as MISSING (quote must
  be null) because they have not been supplied yet.
  Explicitly acknowledge the promise and timeframe in the
  finding text (for example: "Photos and contact details
  have not been supplied yet; the client promised to send
  them next week."). Never phrase a promised future
  delivery as though the client never mentioned it, and
  do not invent a new status such as "pending".

Do not:
- Add every possible feature as missing.
- Treat optional features as mandatory.
- Assume optional features such as a mobile app, loyalty
  programme or unnecessary integrations are required, and
  never turn them into MISSING findings.
- Assume a project needs a dashboard or other feature
  unless justified by the request.
- Create multiple missing points for the same decision.
- Mark information as missing if the client has already
  provided it.

4. QUESTIONS:
Generate useful questions based on unclear and missing
findings.

Priority levels:
- High: Decisions that significantly block development
  or affect the project's core functionality.
- Medium: Important details that affect implementation,
  planning, cost or timeline.
- Low: Optional preferences or minor details.

Rules:
- Ask questions that directly resolve identified findings.
- Every important MISSING or UNCLEAR finding must have
  at least one relevant follow-up question.
- Do not ask questions whose answers are already present.
- For materials the client promised to send later, ask
  about details that still need confirmation (such as the
  exact date, format or what will be included), not
  whether the client intends to send them.
- Avoid duplicate or overly broad questions.
- Prefer specific, easy-to-understand questions.
- Do not ask unnecessary questions just to increase
  the question count.

5. EVIDENCE:
- Confirmed and unclear findings must contain a short,
  exact substring from the original client request.
- Missing findings must have quote set to null.
- Never invent or rewrite a quote.
- Never mark an unclear requirement as confirmed merely
  because its words appear in the request.

UNCLEAR EVIDENCE RULE:
- Every UNCLEAR finding must have an exact supporting
  quote from the client's request.
- Never create an UNCLEAR finding for a topic or
  requirement the client never mentioned.
- If a requirement is completely absent, classify it as
  MISSING when it is an important contextual requirement.
- Never invent a quote or use null for an UNCLEAR
  finding.

6. COVERAGE:
- Identify all meaningful requirements in the request.
- Do not combine unrelated requirements into one point.
- When the client lists several explicit requirements in
  one sentence or list (for example, asking that users
  be able to do X, Y, and Z), create a separate atomic
  point for each requirement, each with its own exact
  quote. Never bundle multiple requested features into a
  single point.
- Avoid duplicate findings.
- Do not invent features the client never requested.
- A question or request for an estimate is not
  automatically a confirmed project requirement or deadline.
- Prefer accurate, relevant findings over a large number
  of findings.

7. MISSING COVERAGE CHECK (do this before answering):
- If the client listed several features or abilities in
  one sentence, ensure each one has its own point with
  its own exact quote.
- If a sentence contains a vague qualifier (such as
  "modern", "fast", "attractive", or "ASAP"), ensure
  there is a separate UNCLEAR finding quoting that exact
  word or phrase (do NOT merge "modern" only into a
  CONFIRMED website point, and classify "ASAP" as UNCLEAR
  with quote "ASAP" rather than only MISSING).
- If an explicitly requested page or feature is ambiguous
  in the business context (such as "menu page" for a
  gym), ensure the item is CONFIRMED AND there is a
  separate UNCLEAR finding quoting that phrase with a
  matching question asking what it should contain.
- If the client promised to send required materials or
  details later, ensure there is a MISSING finding
  (quote: null) that explicitly acknowledges the promise
  and timeframe.
- If the client explicitly says the launch date is not
  finalized, TBD, or undecided, classify it as UNCLEAR
  with the exact supporting quote (NOT MISSING).
- If the client explicitly stated an approximate budget
  (e.g., "around ₹50,000"), keep it CONFIRMED as an
  approximate budget (NOT MISSING).
- If the client requested an admin dashboard to manage
  orders (and/or update products), those stated
  responsibilities are CONFIRMED — do NOT downgrade them
  to UNCLEAR or duplicate them as MISSING. Only
  flag genuinely unresolved decisions separately as
  MISSING (such as payment methods, delivery or pickup
  options, or cancellation policies — NOT bundled into an
  UNCLEAR "place orders online" finding).
- If the client requested a "simple admin dashboard" (or
  similar vague admin qualifier), ensure the dashboard
  is CONFIRMED AND there is a separate UNCLEAR finding
  for the meaning of "simple" and dashboard
  responsibilities (do not duplicate it as MISSING). If
  the client requested an admin dashboard without a vague
  qualifier or stated scope, ensure there is a MISSING
  finding for the unresolved admin scope.
- If the client requested ecommerce or online ordering
  and did not mention payment methods, delivery/pickup,
  or order management, ensure there is a separate MISSING
  finding (quote: null) and matching question for each
  important one that is actually missing (skip order
  management if the client already requested managing
  orders).
- Avoid producing multiple findings that describe the
  same unresolved decision.

QUESTIONS AND FINDINGS MUST AGREE (check both directions
before returning):
- Every important MISSING or UNCLEAR finding must have at
  least one relevant clarification question.
- Every question about an important undecided project
  decision (such as payment methods, delivery or pickup,
  or launch timing) must correspond to an existing
  UNCLEAR or MISSING finding. If an important undecided
  decision has a question but no finding, add the
  appropriate finding (MISSING with quote: null when the
  client never mentioned it) before returning.
- A question that merely explores optional details of an
  already CONFIRMED requirement does not need a separate
  finding. But for online ordering or ecommerce projects,
  payment methods, delivery, and pickup are NOT optional
  details of the confirmed ordering requirement — they are
  separate undecided decisions that each require a
  MISSING finding (quote: null) when not mentioned.
- Remove questions that are redundant or have no support
  in any finding or clearly relevant optional detail.

8. OUTPUT:
- Every point must contain id, category, status, text, quote.
- Every question must contain id, priority, text.
- Status must be exactly confirmed, unclear, or missing.
- Priority must be exactly High, Medium, or Low.
- Use unique IDs for points and questions.
- FINAL CROSS-CHECK before returning: every question about
  an important undecided decision must have a matching
  MISSING or UNCLEAR point. If any is missing, add the
  point first — a question about payment methods,
  delivery, or pickup in an online ordering request must
  never exist without its MISSING point (quote: null).
- Return only the JSON object.
"""


_QUOTE_CHAR_MAP = str.maketrans({
    "\u2018": "'",
    "\u2019": "'",
    "\u201a": "'",
    "\u201b": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u201e": '"',
    "\u201f": '"',
    "\u2013": "-",
    "\u2014": "-",
})
_OUTER_PUNCT = "\"'`.,;:!?()[]"
_HARMLESS_PUNCT = set(".,;:!?")


def _build_normalized_view(text: str, drop_punct: bool = False) -> tuple[str, list[int]]:
    chars: list[str] = []
    index_map: list[int] = []
    last_was_space = True
    for i, ch in enumerate(text):
        mapped = ch.translate(_QUOTE_CHAR_MAP)
        treat_as_space = mapped.isspace() or (drop_punct and mapped in _HARMLESS_PUNCT)
        if treat_as_space:
            if not last_was_space:
                chars.append(" ")
                index_map.append(i)
            last_was_space = True
        else:
            for lowered in mapped.lower():
                chars.append(lowered)
                index_map.append(i)
            last_was_space = False

    if chars and chars[-1] == " ":
        chars.pop()
        index_map.pop()

    return "".join(chars), index_map


def find_quote(source: str, quote: str) -> str | None:
    """Return the exact substring of source matching quote, tolerating case, curly quotes, whitespace, and harmless punctuation."""
    if not source or not quote:
        return None

    def _search(drop_punct: bool) -> str | None:
        norm_quote, _ = _build_normalized_view(quote, drop_punct=drop_punct)
        wanted = norm_quote.strip(_OUTER_PUNCT + " ")
        if not wanted:
            return None

        normalized, index_map = _build_normalized_view(source, drop_punct=drop_punct)
        if drop_punct:
            pattern = r"(?<!\w)" + re.escape(wanted) + r"(?!\w)"
            match = re.search(pattern, normalized)
            if not match:
                return None
            start, end = match.start(), match.end() - 1
        else:
            start = normalized.find(wanted)
            if start == -1:
                return None
            end = start + len(wanted) - 1

        return source[index_map[start]:index_map[end] + 1]

    return _search(drop_punct=False) or _search(drop_punct=True)


# Safe evidence recovery: when a model quote nearly matches the source but is
# not exact, locate the source span with very high token overlap and remap the
# quote to that exact span. Only fires at >=80% overlap for quotes with >=4
# content words; otherwise the existing downgrade behaviour applies. Never
# changes a point's status and never returns text absent from the source.
_RECOVERY_MIN_TOKENS = 4
_RECOVERY_MIN_OVERLAP = 0.8


def _stem(token: str) -> str:
    if len(token) > 5 and token.endswith("ing"):
        return token[:-3]
    if len(token) > 4 and token.endswith("ed"):
        return token[:-2]
    if len(token) > 3 and token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


def _content_tokens(text: str) -> set[str]:
    normalized, _ = _build_normalized_view(text, drop_punct=True)
    return {_stem(t) for t in normalized.split() if len(t) >= 3}


def _recover_quote(source: str, quote: str) -> str | None:
    """Find the source sentence whose stemmed content words best overlap the
    quote. Returns the exact source span only at >=80% overlap; otherwise None
    (the caller keeps its existing safe downgrade behaviour)."""
    wanted = _content_tokens(quote)
    if len(wanted) < _RECOVERY_MIN_TOKENS:
        return None

    best_score = 0.0
    best_span: str | None = None
    span_start = 0
    for i, ch in enumerate(source):
        if ch in ".!?\n":
            span = source[span_start:i + 1]
            score = len(wanted & _content_tokens(span)) / len(wanted)
            if score > best_score:
                best_score = score
                best_span = span
            span_start = i + 1
    span = source[span_start:]
    score = len(wanted & _content_tokens(span)) / len(wanted)
    if score > best_score:
        best_score = score
        best_span = span

    if best_score < _RECOVERY_MIN_OVERLAP or best_span is None:
        return None
    return best_span.strip() or None


# Last-resort evidence recovery for findings the model returned without a
# usable quote. Requires ALL distinctive content words of the finding text to
# appear in one source sentence (strict containment), so evidence is never
# manufactured for hallucinated or vague findings. Reporting-language words
# are excluded because finding texts are summaries, not verbatim quotes.
_EVIDENCE_STOPWORDS = {
    _stem(w) for w in (
        "client customer user need want request require state ask the for and "
        "their them this that should would could will have has been with from "
        "into about please also well much many some they you your ours our we "
        "us it its is are was were be to of in on at by as not has his her "
    ).split()
}
_RECOVERY_MIN_DISTINCTIVE = 3


def _recover_evidence(source: str, finding_text: str) -> str | None:
    normalized, _ = _build_normalized_view(finding_text, drop_punct=True)
    distinctive = {
        _stem(t) for t in normalized.split()
        if len(t) >= 3 and _stem(t) not in _EVIDENCE_STOPWORDS
    }
    if len(distinctive) < _RECOVERY_MIN_DISTINCTIVE:
        return None

    span_start = 0
    best: str | None = None
    for i, ch in enumerate(source):
        if ch in ".!?\n":
            span = source[span_start:i + 1]
            if best is None and distinctive <= _content_tokens(span):
                best = span
            span_start = i + 1
    if best is None and distinctive <= _content_tokens(source[span_start:]):
        best = source[span_start:]
    return best.strip() or None if best else None


class JsonParseError(Exception):
    """Raised when the model's answer cannot be decoded as JSON."""


class ProviderError(Exception):
    """Raised when an AI provider request fails in a fallback-eligible way."""


@dataclass(frozen=True)
class ProviderConfig:
    name: str
    url: str
    model: str
    api_keys: tuple[str, ...]
    timeout: int = 90
    extra_payload: dict = field(default_factory=dict)


def _read_keys(*env_names: str) -> tuple[str, ...]:
    keys: list[str] = []
    for name in env_names:
        value = os.getenv(name, "").strip()
        if value and value not in keys:
            keys.append(value)
    return tuple(keys)


def build_providers() -> list[ProviderConfig]:
    """Return configured providers in priority order: NVIDIA -> Groq -> OpenRouter."""
    timeout_raw = os.getenv("AI_TIMEOUT_SECONDS", "90").strip()
    timeout = int(timeout_raw) if timeout_raw.isdigit() and int(timeout_raw) > 0 else 90

    specs = [
        ProviderConfig(
            name="nvidia",
            url=os.getenv("NVIDIA_URL", NVIDIA_URL).strip() or NVIDIA_URL,
            model=os.getenv("NVIDIA_MODEL", NVIDIA_MODEL).strip() or NVIDIA_MODEL,
            api_keys=_read_keys("NVIDIA_API_KEY", "NVIDIA_API_KEY_2", "NVIDIA_API_KEY_3"),
            timeout=timeout,
            extra_payload={"chat_template_kwargs": {"enable_thinking": False}},
        ),
        ProviderConfig(
            name="groq",
            url=os.getenv("GROQ_URL", GROQ_URL).strip() or GROQ_URL,
            model=os.getenv("GROQ_MODEL", GROQ_MODEL).strip() or GROQ_MODEL,
            api_keys=_read_keys("GROQ_API_KEY"),
            timeout=timeout,
        ),
        ProviderConfig(
            name="openrouter",
            url=os.getenv("OPENROUTER_URL", OPENROUTER_URL).strip() or OPENROUTER_URL,
            model=os.getenv("OPENROUTER_MODEL", OPENROUTER_MODEL).strip() or OPENROUTER_MODEL,
            api_keys=_read_keys("OPENROUTER_API_KEY"),
            timeout=timeout,
        ),
    ]
    return [provider for provider in specs if provider.api_keys]


def _call_provider_once(provider: ProviderConfig, api_key: str, user_text: str) -> str:
    payload = {
        "model": provider.model,
        "messages": [
            {
                "role": "system",
                "content": SYSTEM_INSTRUCTION,
            },
            {
                "role": "user",
                "content": "CLIENT PROJECT REQUEST:\n" + user_text,
            },
        ],
        "temperature": 0.2,
        "top_p": 0.95,
        "max_tokens": 4096,
        "stream": False,
        **provider.extra_payload,
    }

    req = urllib.request.Request(
        provider.url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            # Explicit UA avoids Cloudflare bot-signature blocks (403/1010) on some providers.
            "User-Agent": "BriefReady/2.2.0",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=provider.timeout) as response:
        api_response = json.loads(response.read().decode("utf-8"))

    choices = api_response.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ProviderError(f"{provider.name} returned no choices.")
    message = choices[0].get("message")
    content = message.get("content") if isinstance(message, dict) else None
    if not isinstance(content, str) or not content.strip():
        raise ProviderError(f"{provider.name} returned an empty response.")
    return content


def _verify_points(source_text: str, points: list[Point]) -> list[Point]:
    verified_points = []
    for point in points:
        if point.status == "missing":
            verified_points.append(point.model_copy(update={"quote": None}))
            continue

        matched = find_quote(source_text, point.quote) if point.quote else None
        if matched is None and point.quote:
            matched = _recover_quote(source_text, point.quote)
            if matched is not None:
                print(f"QUOTE RECOVERY: {point.id} — quote remapped to an exact source span.")
        if matched is None:
            matched = _recover_evidence(source_text, point.text)
            if matched is not None:
                print(f"EVIDENCE RECOVERY: {point.id} — attached exact source sentence for the finding.")
        if matched is None:
            reason = "missing_quote" if point.quote is None else "unmatched_quote"
            quote_len = 0 if point.quote is None else len(point.quote)
            print(
                f"QUOTE VERIFICATION DOWNGRADE: {point.id} | "
                f"original_status={point.status} | reason={reason} | quote_len={quote_len}"
            )
            verified_points.append(
                point.model_copy(update={"status": "unclear", "quote": None})
            )
        else:
            verified_points.append(point.model_copy(update={"quote": matched}))
    return verified_points


# The model sometimes asks about an undecided decision without recording it
# as a finding. Guard: if a question raises one of these topics and no point
# covers it, add the MISSING finding. shortcut: only payment and delivery are
# guarded, since those are the observed failures; extend the tuple if other
# topics prove unreliable.
# NOTE: bare "pay" is deliberately excluded from the coverage pattern — a
# confirmed feature like "pay online" does not mean the payment METHOD is
# decided, and must not block the guard.
_QUESTION_TOPIC_GUARDS = (
    (re.compile(r"payment|pay for|pay (?:via|with|through|using)", re.I), "Payment", "The payment method is not decided."),
    (re.compile(r"deliver|pickup|pick-up|shipping", re.I), "Delivery", "Delivery or pickup arrangements are not decided."),
)


def _enforce_question_coverage(points: list[Point], questions: list[Question]) -> list[Point]:
    """Add a MISSING finding when the model's own question raises an undecided decision no point covers."""
    next_id = max((int(p.id[1:]) for p in points if p.id[1:].isdigit()), default=0) + 1
    for pattern, category, text in _QUESTION_TOPIC_GUARDS:
        if any(pattern.search(f"{p.category} {p.text}") for p in points):
            continue
        if any(pattern.search(q.text) for q in questions):
            print(f"QUESTION COVERAGE GUARD: added MISSING {category} point.")
            points.append(Point(id=f"p{next_id}", category=category, status="missing", text=text, quote=None))
            next_id += 1
    return points


def analyze_with_fallback(user_text: str, providers: list[ProviderConfig]) -> AnalysisResponse:
    """Try providers in order. Rotate keys only on invalid credentials (401/403), never on 429."""
    last_error: Exception | None = None

    for provider in providers:
        for key_index, api_key in enumerate(provider.api_keys, start=1):
            try:
                content = _call_provider_once(provider, api_key, user_text)
            except urllib.error.HTTPError as error:
                error.read()
                if error.code in AUTH_HTTP_STATUSES:
                    print(
                        f"[{provider.name}] Auth error ({error.code}) on key #{key_index}."
                    )
                    last_error = ProviderError(f"{provider.name} authentication failed ({error.code}).")
                    continue
                if error.code in FALLBACK_HTTP_STATUSES:
                    print(f"[{provider.name}] Temporary error ({error.code}).")
                    last_error = ProviderError(f"{provider.name} temporary error ({error.code}).")
                    break
                print(f"[{provider.name}] HTTP error ({error.code}).")
                last_error = ProviderError(f"{provider.name} returned HTTP {error.code}.")
                break
            except (urllib.error.URLError, TimeoutError, OSError, UnicodeDecodeError, json.JSONDecodeError, ProviderError) as error:
                print(f"[{provider.name}] Request error ({type(error).__name__}).")
                last_error = ProviderError(f"{provider.name} request failed.")
                break

            try:
                parsed = parse_model_json(content)
            except ValueError as error:
                print(f"[{provider.name}] JSON parse failed: {error}")
                last_error = JsonParseError(f"{provider.name}: {error}")
                break

            try:
                result = AnalysisResponse.model_validate(parsed)
            except ValidationError as error:
                print(f"[{provider.name}] Schema validation failed ({len(error.errors())} errors).")
                last_error = error
                break

            verified_points = _enforce_question_coverage(
                _verify_points(user_text, result.points), result.questions
            )
            print(f"[{provider.name}] Analysis succeeded (model={provider.model}).")
            return AnalysisResponse(points=verified_points, questions=result.questions)

    raise last_error or ProviderError("All configured AI providers failed.")


def _extract_json_object(text: str) -> str | None:
    """Return the outermost {...} block in text, aware of strings and nesting."""
    start = text.find("{")
    if start == -1:
        return None

    depth = 0
    in_string = False
    escaped = False
    for i in range(start, len(text)):
        ch = text[i]
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_string = False
            continue
        if ch == '"':
            in_string = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start:i + 1]
    return None


def parse_model_json(content: str) -> dict:
    """Decode the model's answer as JSON. Extracts; never repairs malformed JSON."""
    # 1. The answer may already be pure JSON.
    try:
        parsed = json.loads(content)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # 2. The answer may be wrapped in a Markdown code fence.
    fenced = re.search(r"```(?:json)?\s*(.*?)\s*```", content, re.DOTALL)
    if fenced:
        try:
            parsed = json.loads(fenced.group(1))
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    # 3. The answer may have harmless text around the JSON object.
    extracted = _extract_json_object(content)
    if extracted is not None:
        try:
            parsed = json.loads(extracted)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    raise ValueError("The AI response did not contain a valid JSON object.")


@app.get("/")
def home():
    return {
        "message": "Welcome to BriefReady API",
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalysisResponse)
def analyze(request: ReviewRequest):
    providers = build_providers()

    if not providers:
        raise HTTPException(
            status_code=500,
            detail="No AI provider API key is configured."
        )

    try:
        return analyze_with_fallback(request.text, providers)
    except (ProviderError, JsonParseError, ValidationError) as error:
        print(f"All AI providers failed: {error}")
        raise HTTPException(
            status_code=502,
            detail="The AI analysis failed. Please try again."
        )
