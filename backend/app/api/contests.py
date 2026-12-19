from pydantic import BaseModel, Field
from app.models.problem import Problem
from app.models.contest_problem import ContestProblem
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.contest import Contest
from app.models.contest_participant import ContestParticipant
from app.models.user import User
from app.schemas.contest import (ContestResponse, ContestRegistrationResponse)
from app.api.auth import get_current_user

router = APIRouter(prefix="/api/contests", tags=["Contests"])

class ContestProblemCreate(BaseModel):
    problem_id: int
    points: int = Field(default=100, gt=0)

# GET ALL CONTESTS
@router.get("/", response_model=list[ContestResponse])
def get_contests(db: Session = Depends(get_db)):
    contests = (
        db.query(Contest)
        .order_by(Contest.start_time.asc())
        .all()
    )
    return contests

# GET ALL PROBLEMS ASSIGNED TO A CONTEST
@router.get("/{contest_id}/problems")
def get_contest_problems(contest_id: int, db: Session = Depends(get_db)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()

    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")

    now = datetime.now(timezone.utc)
    start_time = contest.start_time

    if start_time.tzinfo is None:
        start_time = start_time.replace(tzinfo=timezone.utc)

    # Do not reveal problems before the contest starts
    if now < start_time:
        raise HTTPException(status_code=403, detail="Contest problems will be available when the contest starts.")

    results = (
        db.query(ContestProblem, Problem)
        .join(Problem, ContestProblem.problem_id == Problem.id)
        .filter(ContestProblem.contest_id == contest_id)
        .all()
    )

    return [
        {
            "id": problem.id,
            "title": problem.title,
            "description": problem.description,
            "difficulty": problem.difficulty,
            "topics": problem.topics,
            "points": contest_problem.points
        }
        for contest_problem, problem in results
    ]

# ASSIGN A PROBLEM TO A CONTEST
@router.post("/{contest_id}/problems")
def add_contest_problem(contest_id: int, request: ContestProblemCreate, db: Session = Depends(get_db)):
    contest = db.query(Contest).filter(Contest.id == contest_id).first()

    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")

    problem = db.query(Problem).filter(Problem.id == request.problem_id).first()

    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    existing = db.query(ContestProblem).filter(
        ContestProblem.contest_id == contest_id,
        ContestProblem.problem_id == request.problem_id).first()

    if existing:
        raise HTTPException(status_code=400, detail="Problem already assigned to this contest")

    contest_problem = ContestProblem(
        contest_id=contest_id,
        problem_id=request.problem_id,
        points=request.points
    )

    db.add(contest_problem)
    db.commit()
    db.refresh(contest_problem)

    return {
        "message": "Problem successfully added to contest",
        "contest_id": contest_id,
        "problem_id": request.problem_id,
        "points": request.points
    }

# GET CONTESTS REGISTERED BY CURRENT USER
@router.get("/my-registrations")
def get_my_registrations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    registrations = (
        db.query(ContestParticipant)
        .filter(ContestParticipant.user_id == current_user.id)
        .all()
    )
    return {
        "registered_contest_ids": [registration.contest_id for registration in registrations]
    }

# GET CONTEST DETAILS
@router.get("/{contest_id}", response_model=ContestResponse)
def get_contest(contest_id: int, db: Session = Depends(get_db)):
    contest = (
        db.query(Contest)
        .filter(Contest.id == contest_id)
        .first()
    )
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")
    return contest

# REGISTER FOR A CONTEST
@router.post("/{contest_id}/register", response_model=ContestRegistrationResponse)
def register_for_contest(
    contest_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contest = (db.query(Contest)
               .filter(Contest.id == contest_id)
               .first())

    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found")

    now = datetime.now(timezone.utc)
    start_time = contest.start_time

    if start_time.tzinfo is None:
        start_time = start_time.replace(tzinfo=timezone.utc)

    if now >= start_time:
        raise HTTPException(status_code=400, detail="Registration for this contest is closed")

    existing_registration = (
        db.query(ContestParticipant)
        .filter(
            ContestParticipant.contest_id == contest_id,
            ContestParticipant.user_id == current_user.id)
        .first()
    )

    if existing_registration:
        raise HTTPException(status_code=400, detail="You are already registered for this contest")

    participant = ContestParticipant(contest_id=contest_id, user_id=current_user.id)
    db.add(participant)
    db.commit()

    return {
        "message": "Successfully registered for the contest",
        "contest_id": contest_id
    }