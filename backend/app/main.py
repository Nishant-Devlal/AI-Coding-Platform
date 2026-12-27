from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.execute import router as execute_router
from app.database import Base, engine
from app.models.problem import Problem
from app.models.test_case import TestCase
from app.models.submission import Submission
from app.models.user import User
from app.models.contest import Contest
from app.models.contest_participant import ContestParticipant
from app.models.contest_problem import ContestProblem
from app.models.contest_submission import ContestSubmission
from app.api.problems import router as problems_router
from app.api.auth import router as auth_router
from app.api.dashboard import router as dashboard_router
from app.api.progress import router as progress_router
from app.api.contests import router as contests_router


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Coding Platform API",
    description="Backend API for the AI Coding Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(problems_router)
app.include_router(execute_router)
app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(progress_router)
app.include_router(contests_router)

@app.get("/")
def root():
    return {"message": "AI Coding Platform API is running"}

@app.get("/health")
def health():
    return {"status": "healthy"}