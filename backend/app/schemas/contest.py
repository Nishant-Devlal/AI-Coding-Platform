from datetime import datetime
from pydantic import BaseModel, ConfigDict

class ContestResponse(BaseModel):
    id: int
    title: str
    description: str | None = None
    start_time: datetime
    end_time: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ContestRegistrationResponse(BaseModel):
    message: str
    contest_id: int