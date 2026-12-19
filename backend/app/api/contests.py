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

# GET ALL CONTESTS
@router.get("/", response_model=list[ContestResponse])
def get_contests(db: Session = Depends(get_db)):
    contests = (
        db.query(Contest)
        .order_by(Contest.start_time.asc())
        .all()
    )
    return contests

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