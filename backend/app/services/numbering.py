from sqlalchemy.orm import Session

from app.models import BusinessProfile, DocumentType


def allocate_document_number(
    db: Session,
    profile: BusinessProfile,
    document_type: DocumentType,
) -> str:
    locked = (
        db.query(BusinessProfile)
        .filter(BusinessProfile.id == profile.id)
        .with_for_update()
        .one()
    )

    if document_type == DocumentType.invoice:
        number = f"{locked.invoice_prefix}-{locked.next_invoice_number:04d}"
        locked.next_invoice_number += 1
    else:
        number = f"{locked.quote_prefix}-{locked.next_quote_number:04d}"
        locked.next_quote_number += 1

    return number