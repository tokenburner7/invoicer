from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Client


def get_owned_client(db: Session, user_id: int, client_id: int) -> Client:
    client = db.query(Client).filter(Client.id == client_id, Client.user_id == user_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client