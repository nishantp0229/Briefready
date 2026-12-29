
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from typing import Literal


app = FastAPI(title="BriefReady API", version="1.0.0")


# Allow the local React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request model
class ReviewRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)

    @field_validator("text")
    @classmethod
    def text_must_not_be_empty(cls, value):
        if not value.strip():
            raise ValueError("Project request cannot be empty.")
        return value


# Finding model
class Point(BaseModel):
    id: str
    category: str
    status: Literal["confirmed", "unclear", "missing"]
    text: str
    quote: str | None


# Question model
class Question(BaseModel):
    id: str
    priority: Literal["High", "Medium", "Low"]
    text: str


# Complete analysis response
class AnalysisResponse(BaseModel):
    points: list[Point]
    questions: list[Question]


# Temporary sample request
SAMPLE_REQUEST = (
    "Hi! We need a modern website for our bakery, ASAP. "
    "It should have a menu page and a contact form. "
    "I will send the photos next week."
)


# Temporary fake analysis data
SAMPLE_RESULT = {
    "points": [
        {
            "id": "p1",
            "category": "Deliverable",
            "status": "confirmed",
            "text": "Website for a bakery",
            "quote": "website for our bakery",
        },
        {
            "id": "p2",
            "category": "Feature",
            "status": "confirmed",
            "text": "Menu page",
            "quote": "a menu page",
        },
        {
            "id": "p3",
            "category": "Feature",
            "status": "confirmed",
            "text": "Contact form",
            "quote": "a contact form",
        },
        {
            "id": "p4",
            "category": "Responsibility",
            "status": "confirmed",
            "text": "Client will send photos",
            "quote": "I will send the photos next week",
        },
        {
            "id": "p5",
            "category": "Design",
            "status": "unclear",
            "text": "Visual style is not defined",
            "quote": "modern",
        },
        {
            "id": "p6",
            "category": "Deadline",
            "status": "unclear",
            "text": "No actual date given",
            "quote": "ASAP",
        },
        {
            "id": "p7",
            "category": "Content",
            "status": "missing",
            "text": "Who writes the page text?",
            "quote": None,
        },
        {
            "id": "p8",
            "category": "Acceptance",
            "status": "missing",
            "text": "What counts as done?",
            "quote": None,
        },
    ],
    "questions": [
        {
            "id": "q1",
            "priority": "High",
            "text": "What date do you need the website to be live?",
        },
        {
            "id": "q2",
            "priority": "High",
            "text": "What should be finished for you to consider the project complete?",
        },
        {
            "id": "q3",
            "priority": "Medium",
            "text": "Who will write the text for each page?",
        },
        {
            "id": "q4",
            "priority": "Medium",
            "text": "Can you share two or three websites whose style you like?",
        },
    ],
}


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

    # Fake mode: only the sample request is supported
    if request.text.strip() != SAMPLE_REQUEST:
        raise HTTPException(
            status_code=400,
            detail="Fake API mode only supports the bakery sample request."
        )

    return SAMPLE_RESULT
