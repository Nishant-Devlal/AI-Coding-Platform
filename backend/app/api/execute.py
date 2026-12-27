import time
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.test_case import TestCase
from app.models.submission import Submission
from app.models.problem import Problem
from app.schemas.submission import RunRequest, RunResponse, SubmitRequest, SubmitResponse
from app.services.code_executor import execute_code, execute_function_code
from app.api.auth import get_current_user
from app.models.user import User
from datetime import datetime, timezone
from app.models.contest import Contest
from app.models.contest_problem import ContestProblem
from app.models.contest_participant import ContestParticipant
from app.models.contest_submission import ContestSubmission

router = APIRouter(prefix="/api", tags=["Execution"])

# Execute one test case using the appropriate execution mode
def execute_test_case(problem, request, test_case):
    if problem.execution_mode == "function":
        return execute_function_code(
            language=request.language,
            code=request.code,
            input_data=test_case.input,
            function_name=problem.function_name
        )

    else:
        return execute_code(
            language=request.language,
            code=request.code,
            input_data=test_case.input
        )

# RUN CODE
@router.post("/run", response_model=RunResponse)
def run_code(request: RunRequest, db: Session = Depends(get_db)):
    problem = (
        db.query(Problem)
        .filter(Problem.id == request.problem_id)
        .first()
    )

    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    test_cases = (
        db.query(TestCase)
        .filter(TestCase.problem_id == request.problem_id)
        .order_by(TestCase.id)
        .all()
    )

    results = []
    passed = 0

    for index, test_case in enumerate(test_cases, start=1):
        execution = execute_test_case(problem, request, test_case)
        actual_output = execution["stdout"].strip()
        expected_output = test_case.expected_output.strip()
        test_passed = (execution["success"] and actual_output == expected_output)

        if test_passed:
            passed += 1

        if not test_case.is_hidden:
            results.append({
                "test_case": index,
                "passed": test_passed,
                "input": test_case.input,
                "expected_output": expected_output,
                "actual_output": (actual_output if execution["success"] else execution["stderr"])
            })

        else:
            results.append({
                "test_case": index,
                "passed": test_passed
            })

    return {
        "success": passed == len(test_cases),
        "passed": passed,
        "total": len(test_cases),
        "results": results
    }

# SUBMIT CODE
@router.post("/submit", response_model=SubmitResponse)
def submit_code(request: SubmitRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    problem = (
        db.query(Problem)
        .filter(Problem.id == request.problem_id)
        .first()
    )

    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    test_cases = (
        db.query(TestCase)
        .filter(TestCase.problem_id == request.problem_id)
        .order_by(TestCase.id)
        .all()
    )

    if not test_cases:
        raise HTTPException(status_code=404, detail="No test cases found for this problem")

    passed = 0
    status = "Accepted"

    start_time = time.perf_counter()

    for test_case in test_cases:
        execution = execute_test_case(problem, request, test_case)

        if not execution["success"]:
            if "Time Limit Exceeded" in execution["stderr"]:
                status = "Time Limit Exceeded"
            else:
                status = "Runtime Error"
            break

        actual_output = execution["stdout"].strip()
        expected_output = test_case.expected_output.strip()

        if actual_output == expected_output:
            passed += 1

        else:
            status = "Wrong Answer"

    runtime = time.perf_counter() - start_time

    if passed == len(test_cases):
        status = "Accepted"

    submission = Submission(
        problem_id=request.problem_id,
        user_id=current_user.id,
        language=request.language,
        code=request.code,
        status=status,
        passed=passed,
        total=len(test_cases),
        runtime=f"{runtime:.3f}s"
    )

    db.add(submission)
    db.commit()
    db.refresh(submission)

    return {
        "success": status == "Accepted",
        "status": status,
        "passed": passed,
        "total": len(test_cases),
        "runtime": runtime
    }

# GET ALL SUBMISSIONS
@router.get("/submissions")
def get_submissions(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    submissions = (
        db.query(Submission, Problem.title)
        .join(Problem, Submission.problem_id == Problem.id)
        .filter(Submission.user_id == current_user.id)
        .order_by(Submission.created_at.desc())
        .all()
    )

    return [
        {
            "id": submission.id,
            "problem_id": submission.problem_id,
            "problem_title": problem_title,
            "language": submission.language,
            "code": submission.code,
            "status": submission.status,
            "passed": submission.passed,
            "total": submission.total,
            "runtime": submission.runtime,
            "created_at": submission.created_at
        }
        for submission, problem_title in submissions
    ]

# GET SINGLE SUBMISSION
@router.get("/submissions/{submission_id}")
def get_submission(submission_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = (
        db.query(Submission, Problem.title)
        .join(Problem, Submission.problem_id == Problem.id)
        .filter(Submission.id == submission_id,
                Submission.user_id == current_user.id)
        .first()
    )

    if not result:
        raise HTTPException(status_code=404, detail="Submission not found")

    submission, problem_title = result

    return {
        "id": submission.id,
        "problem_id": submission.problem_id,
        "problem_title": problem_title,
        "language": submission.language,
        "code": submission.code,
        "status": submission.status,
        "passed": submission.passed,
        "total": submission.total,
        "runtime": submission.runtime,
        "created_at": submission.created_at
    }
    
    
# SUBMIT CODE FOR A CONTEST
@router.post("/contests/{contest_id}/submit")
def submit_contest_code(
    contest_id: int,
    request: SubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # 1. Check whether contest exists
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

    # 2. Check contest time
    now = datetime.now(timezone.utc)

    start_time = contest.start_time
    end_time = contest.end_time

    if start_time.tzinfo is None:
        start_time = start_time.replace(tzinfo=timezone.utc)

    if end_time.tzinfo is None:
        end_time = end_time.replace(tzinfo=timezone.utc)

    if now < start_time:
        raise HTTPException(
            status_code=403,
            detail="Contest has not started yet"
        )

    if now >= end_time:
        raise HTTPException(
            status_code=403,
            detail="Contest has ended"
        )

    # 3. Check user registration
    registration = (
        db.query(ContestParticipant)
        .filter(
            ContestParticipant.contest_id == contest_id,
            ContestParticipant.user_id == current_user.id
        )
        .first()
    )

    if not registration:
        raise HTTPException(
            status_code=403,
            detail="You are not registered for this contest"
        )

    # 4. Check whether problem belongs to contest
    contest_problem = (
        db.query(ContestProblem)
        .filter(
            ContestProblem.contest_id == contest_id,
            ContestProblem.problem_id == request.problem_id
        )
        .first()
    )

    if not contest_problem:
        raise HTTPException(
            status_code=404,
            detail="Problem does not belong to this contest"
        )

    # 5. Fetch problem
    problem = (
        db.query(Problem)
        .filter(Problem.id == request.problem_id)
        .first()
    )

    if not problem:
        raise HTTPException(
            status_code=404,
            detail="Problem not found"
        )

    # 6. Fetch test cases
    test_cases = (
        db.query(TestCase)
        .filter(TestCase.problem_id == request.problem_id)
        .order_by(TestCase.id)
        .all()
    )

    if not test_cases:
        raise HTTPException(
            status_code=404,
            detail="No test cases found"
        )

    # 7. Execute solution
    passed = 0
    status = "Accepted"

    start_time_execution = time.perf_counter()

    for test_case in test_cases:

        execution = execute_test_case(
            problem,
            request,
            test_case
        )

        if not execution["success"]:
            if "Time Limit Exceeded" in execution["stderr"]:
                status = "Time Limit Exceeded"
            else:
                status = "Runtime Error"

            break

        actual_output = execution["stdout"].strip()
        expected_output = test_case.expected_output.strip()

        if actual_output == expected_output:
            passed += 1
        else:
            status = "Wrong Answer"

    runtime = time.perf_counter() - start_time_execution

    if passed == len(test_cases):
        status = "Accepted"

    # 8. Award points only for accepted submissions
    points_awarded = (
        contest_problem.points
        if status == "Accepted"
        else 0
    )

    # 9. Save contest submission
    submission = ContestSubmission(
        contest_id=contest_id,
        problem_id=request.problem_id,
        user_id=current_user.id,
        language=request.language,
        code=request.code,
        status=status,
        passed=passed,
        total=len(test_cases),
        runtime=f"{runtime:.3f}s",
        points_awarded=points_awarded
    )

    db.add(submission)
    db.commit()
    db.refresh(submission)

    return {
        "success": status == "Accepted",
        "status": status,
        "passed": passed,
        "total": len(test_cases),
        "runtime": round(runtime, 3),
        "points_awarded": points_awarded
    }