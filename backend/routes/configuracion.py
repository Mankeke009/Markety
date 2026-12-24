from fastapi import APIRouter, Request

from ..db import Session, Store
from ..domain import Business
from ..security import authorize

router = APIRouter(prefix="/api")

@router.post("/validate-business")
def validate_business(data: Business):
    return {"ok": True}

@router.put("/business")
def update(data: Business, request: Request):
    with Session.begin() as db:
        authorize(request,db)
        db.get(Store,1).settings = data.model_dump(mode="json")
    return {"ok":True}
