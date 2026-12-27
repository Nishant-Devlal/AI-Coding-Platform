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
from app.schemas.contest import ContestResponse, ContestRegistrationResponse
from app.api.auth import get_current_user
from app.models.contest_submission import ContestSubmission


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
    
    
# GET CURRENT USER'S CONTEST PROGRESS
@router.get("/{contest_id}/my-progress")
def get_my_contest_progress(
    contest_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Check contest exists
    contest = db.query(Contest).filter(
        Contest.id == contest_id
    ).first()

    if not contest:
        raise HTTPException(
            status_code=404,
            detail="Contest not found"
        )

    # Check registration
    registration = db.query(ContestParticipant).filter(
        ContestParticipant.contest_id == contest_id,
        ContestParticipant.user_id == current_user.id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=403,
            detail="You are not registered for this contest"
        )

    # Get all assigned problems
    contest_problems = (
        db.query(ContestProblem, Problem)
        .join(Problem, ContestProblem.problem_id == Problem.id)
        .filter(ContestProblem.contest_id == contest_id)
        .all()
    )

    # Get user's submissions
    submissions = (
        db.query(ContestSubmission)
        .filter(
            ContestSubmission.contest_id == contest_id,
            ContestSubmission.user_id == current_user.id
        )
        .order_by(ContestSubmission.created_at.desc())
        .all()
    )

    # Group submissions by problem
    submission_map = {}

    for submission in submissions:
        if submission.problem_id not in submission_map:
            submission_map[submission.problem_id] = []

        submission_map[submission.problem_id].append(submission)

    total_points = 0
    earned_points = 0
    solved_count = 0
    attempted_count = 0

    problem_progress = []

    for contest_problem, problem in contest_problems:

        problem_submissions = submission_map.get(problem.id, [])

        solved = any(
            submission.status == "Accepted"
            for submission in problem_submissions
        )

        attempts = len(problem_submissions)

        points_earned = (
            contest_problem.points if solved else 0
        )

        total_points += contest_problem.points
        earned_points += points_earned

        if solved:
            solved_count += 1

        if attempts > 0:
            attempted_count += 1

        latest_status = (
            "Accepted"
            if solved
            else (
                problem_submissions[0].status
                if problem_submissions
                else "Not Attempted"
            )
        )

        problem_progress.append({
            "problem_id": problem.id,
            "title": problem.title,
            "difficulty": problem.difficulty,
            "points": contest_problem.points,
            "points_earned": points_earned,
            "solved": solved,
            "attempts": attempts,
            "status": latest_status
        })

    return {
        "contest_id": contest_id,
        "total_points": total_points,
        "earned_points": earned_points,
        "total_problems": len(contest_problems),
        "solved_count": solved_count,
        "attempted_count": attempted_count,
        "problems": problem_progress
    }


# GET CONTEST LEADERBOARD
@router.get("/{contest_id}/leaderboard")
def get_contest_leaderboard(
    contest_id: int,
    db: Session = Depends(get_db)
):
    # Check contest exists
    contest = (
        db.query(Contest)
        .filter(Contest.id == contest_id)
        .first()
    )

    if not contest:
        raise HTTPException(
            status_code=404,
            detail="Contest not found"
        )

    # Get all registered participants
    participants = (
        db.query(ContestParticipant, User)
        .join(User, ContestParticipant.user_id == User.id)
        .filter(ContestParticipant.contest_id == contest_id)
        .all()
    )

    # Get contest problems and their assigned points
    contest_problems = (
        db.query(ContestProblem)
        .filter(ContestProblem.contest_id == contest_id)
        .all()
    )

    problem_points = {
        cp.problem_id: cp.points
        for cp in contest_problems
    }

    leaderboard = []

    for participant, user in participants:

        # Get this participant's submissions
        submissions = (
            db.query(ContestSubmission)
            .filter(
                ContestSubmission.contest_id == contest_id,
                ContestSubmission.user_id == user.id
            )
            .order_by(ContestSubmission.created_at.asc())
            .all()
        )

        # Keep only accepted problems, counting each once
        accepted_problems = {}

        for submission in submissions:
            if (
                submission.status == "Accepted"
                and submission.problem_id in problem_points
                and submission.problem_id not in accepted_problems
            ):
                accepted_problems[submission.problem_id] = submission.created_at

        score = sum(
            problem_points[problem_id]
            for problem_id in accepted_problems
        )

        leaderboard.append({
            "user_id": user.id,
            "name": user.name,
            "score": score,
            "solved_count": len(accepted_problems),
            "last_accepted_at": (
                max(accepted_problems.values())
                if accepted_problems else None
            )
        })

    # Sort by score, then earliest time of the last accepted problem
    leaderboard.sort(
        key=lambda item: (
            -item["score"],
            item["last_accepted_at"] or datetime.max
        )
    )

    # Assign ranks
    for index, entry in enumerate(leaderboard, start=1):
        entry["rank"] = index

    return {
        "contest_id": contest_id,
        "total_participants": len(leaderboard),
        "leaderboard": leaderboard
    }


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