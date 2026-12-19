from sqlalchemy import Column, Integer, ForeignKey, UniqueConstraint
from app.database import Base

class ContestProblem(Base):
    __tablename__ = "contest_problems"
    id = Column(Integer, primary_key=True, index=True)
    
    contest_id = Column(
        Integer,
        ForeignKey("contests.id", ondelete="CASCADE"),
        nullable=False
    )

    problem_id = Column(
        Integer,
        ForeignKey("problems.id", ondelete="CASCADE"),
        nullable=False
    )

    points = Column(Integer, nullable=False, default=100)

    __table_args__ = (
        UniqueConstraint(
            "contest_id",
            "problem_id",
            name="unique_contest_problem"
        ),
    )