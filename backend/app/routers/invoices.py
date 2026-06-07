from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.config import public_error_message
from app.database import get_db
from app.deps import get_current_user
from app.models import BusinessProfile, DocumentStatus, DocumentType, Invoice, InvoiceLineItem, User
from app.schemas import (
    InvoiceCreate,
    InvoiceResponse,
    InvoiceSummary,
    InvoiceUpdate,
    LineItemCreate,
    SendInvoiceRequest,
    default_due_date,
    line_item_to_response,
)
from app.services.email import EmailNotConfiguredError, send_email
from app.services.invoice_math import invoice_subtotal, invoice_tax_amount, invoice_tax_rate, invoice_total
from app.services.money import cents_to_dollars, dollars_to_cents
from app.services.numbering import allocate_document_number
from app.services.pdf import render_invoice_pdf
from app.services.tenancy import get_owned_client
from app.utils.sanitize import sanitize_email_header, sanitize_filename

router = APIRouter(prefix="/invoices", tags=["invoices"])

MAX_NUMBER_RETRIES = 3

_ALLOWED_STATUS_TRANSITIONS: dict[DocumentStatus, set[DocumentStatus]] = {
    DocumentStatus.draft: {DocumentStatus.draft, DocumentStatus.sent, DocumentStatus.paid},
    DocumentStatus.sent: {DocumentStatus.sent, DocumentStatus.paid, DocumentStatus.draft},
    DocumentStatus.paid: {DocumentStatus.paid, DocumentStatus.draft},
}


def _validate_status_transition(current: DocumentStatus, new: DocumentStatus) -> None:
    allowed = _ALLOWED_STATUS_TRANSITIONS.get(current, {current})
    if new not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change status from {current.value} to {new.value}",
        )


def _validate_dates(issue_date: date, due_date: date | None) -> None:
    if due_date is not None and due_date < issue_date:
        raise HTTPException(status_code=400, detail="Due date cannot be before issue date")


def _load_invoice(db: Session, invoice_id: int, user_id: int) -> Invoice | None:
    return (
        db.query(Invoice)
        .options(joinedload(Invoice.client), joinedload(Invoice.line_items))
        .filter(Invoice.id == invoice_id, Invoice.user_id == user_id)
        .first()
    )


def _to_response(invoice: Invoice, profile: BusinessProfile) -> InvoiceResponse:
    default_tax_rate = profile.tax_rate
    return InvoiceResponse(
        id=invoice.id,
        number=invoice.number,
        document_type=invoice.document_type,
        status=invoice.status,
        issue_date=invoice.issue_date,
        due_date=invoice.due_date,
        notes=invoice.notes,
        tax_rate=invoice.tax_rate,
        subtotal=invoice_subtotal(invoice),
        tax_amount=invoice_tax_amount(invoice, default_tax_rate),
        total=invoice_total(invoice, default_tax_rate),
        currency=profile.currency,
        client=invoice.client,
        line_items=[line_item_to_response(item) for item in invoice.line_items],
        created_at=invoice.created_at,
    )


def _add_line_items(invoice: Invoice, line_items, db: Session) -> None:
    for index, item in enumerate(line_items):
        db.add(
            InvoiceLineItem(
                invoice_id=invoice.id,
                description=item.description,
                quantity=item.quantity,
                unit_price_cents=dollars_to_cents(item.unit_price),
                sort_order=index,
            )
        )


def _create_invoice_record(
    db: Session,
    user: User,
    profile: BusinessProfile,
    payload: InvoiceCreate,
) -> Invoice:
    if not payload.line_items:
        raise HTTPException(status_code=400, detail="At least one line item is required")

    get_owned_client(db, user.id, payload.client_id)

    if "due_date" in payload.model_fields_set:
        due_date = payload.due_date
    else:
        due_date = default_due_date(payload.issue_date)

    _validate_dates(payload.issue_date, due_date)

    invoice: Invoice | None = None
    for attempt in range(MAX_NUMBER_RETRIES):
        try:
            number = allocate_document_number(db, profile, payload.document_type)
            invoice = Invoice(
                user_id=user.id,
                client_id=payload.client_id,
                document_type=payload.document_type,
                number=number,
                issue_date=payload.issue_date,
                due_date=due_date,
                notes=payload.notes,
                tax_rate=payload.tax_rate,
            )
            db.add(invoice)
            db.flush()
            _add_line_items(invoice, payload.line_items, db)
            db.commit()
            break
        except IntegrityError as exc:
            db.rollback()
            if "uq_invoices_user_number" not in str(exc.orig).lower():
                raise HTTPException(status_code=409, detail="Database constraint violation") from exc
            if attempt == MAX_NUMBER_RETRIES - 1:
                raise HTTPException(
                    status_code=409,
                    detail="Could not allocate a unique document number. Please retry.",
                ) from exc
            db.refresh(profile)

    if invoice is None:
        raise HTTPException(status_code=500, detail="Failed to create invoice")

    return _load_invoice(db, invoice.id, user.id)


@router.get("", response_model=list[InvoiceSummary])
def list_invoices(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[InvoiceSummary]:
    profile = user.profile
    invoices = (
        db.query(Invoice)
        .options(joinedload(Invoice.client))
        .filter(Invoice.user_id == user.id)
        .order_by(Invoice.created_at.desc())
        .all()
    )

    return [
        InvoiceSummary(
            id=inv.id,
            number=inv.number,
            document_type=inv.document_type,
            status=inv.status,
            issue_date=inv.issue_date,
            due_date=inv.due_date,
            client_name=inv.client.name,
            total=invoice_total(inv, profile.tax_rate),
            currency=profile.currency,
            created_at=inv.created_at,
        )
        for inv in invoices
    ]


@router.post("", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    payload: InvoiceCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> InvoiceResponse:
    profile = user.profile
    if not profile:
        raise HTTPException(status_code=500, detail="Business profile missing")
    invoice = _create_invoice_record(db, user, profile, payload)
    return _to_response(invoice, profile)


@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> InvoiceResponse:
    invoice = _load_invoice(db, invoice_id, user.id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return _to_response(invoice, user.profile)


@router.put("/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(
    invoice_id: int,
    payload: InvoiceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> InvoiceResponse:
    invoice = _load_invoice(db, invoice_id, user.id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if payload.client_id is not None:
        get_owned_client(db, user.id, payload.client_id)
        invoice.client_id = payload.client_id

    if "status" in payload.model_fields_set and payload.status is not None:
        _validate_status_transition(invoice.status, payload.status)
        invoice.status = payload.status

    if "notes" in payload.model_fields_set:
        invoice.notes = payload.notes or ""

    if "issue_date" in payload.model_fields_set:
        invoice.issue_date = payload.issue_date

    if "due_date" in payload.model_fields_set:
        invoice.due_date = payload.due_date

    if "tax_rate" in payload.model_fields_set:
        invoice.tax_rate = payload.tax_rate

    _validate_dates(invoice.issue_date, invoice.due_date)

    if payload.line_items is not None:
        if not payload.line_items:
            raise HTTPException(status_code=400, detail="At least one line item is required")
        invoice.line_items.clear()
        db.flush()
        _add_line_items(invoice, payload.line_items, db)

    db.commit()
    invoice = _load_invoice(db, invoice.id, user.id)
    return _to_response(invoice, user.profile)


@router.delete("/{invoice_id}", status_code=204)
def delete_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    invoice = _load_invoice(db, invoice_id, user.id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    db.delete(invoice)
    db.commit()


@router.post("/{invoice_id}/duplicate", response_model=InvoiceResponse, status_code=201)
def duplicate_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> InvoiceResponse:
    source = _load_invoice(db, invoice_id, user.id)
    if not source:
        raise HTTPException(status_code=404, detail="Invoice not found")

    profile = user.profile
    if not profile:
        raise HTTPException(status_code=500, detail="Business profile missing")

    today = date.today()
    payload = InvoiceCreate(
        client_id=source.client_id,
        document_type=source.document_type,
        issue_date=today,
        due_date=default_due_date(today) if source.due_date is not None else None,
        notes=source.notes,
        tax_rate=source.tax_rate,
        line_items=[
            LineItemCreate(
                description=item.description,
                quantity=item.quantity,
                unit_price=cents_to_dollars(item.unit_price_cents),
            )
            for item in source.line_items
        ],
    )
    invoice = _create_invoice_record(db, user, profile, payload)
    return _to_response(invoice, profile)


@router.post("/{invoice_id}/send")
def send_invoice(
    invoice_id: int,
    payload: SendInvoiceRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    invoice = _load_invoice(db, invoice_id, user.id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    to_email = payload.to_email or invoice.client.email
    if not to_email:
        raise HTTPException(status_code=400, detail="No recipient email. Add client email or provide to_email.")

    profile = user.profile
    pdf_bytes = render_invoice_pdf(invoice, profile)
    label = "Invoice" if invoice.document_type == DocumentType.invoice else "Quote"
    subject = payload.subject or sanitize_email_header(
        f"{label} {invoice.number} from {profile.business_name}"
    )
    body = payload.message or (
        f"Hi {invoice.client.name},\n\n"
        f"Please find attached {label.lower()} {invoice.number}.\n\n"
        f"Thank you,\n{profile.business_name}"
    )

    try:
        send_email(
            to_email=to_email,
            subject=subject,
            body=body,
            attachment=(
                f"{sanitize_filename(invoice.number)}.pdf",
                pdf_bytes,
                "application/pdf",
            ),
        )
        if invoice.status == DocumentStatus.draft:
            invoice.status = DocumentStatus.sent
        db.commit()
    except EmailNotConfiguredError as exc:
        db.rollback()
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=502,
            detail=public_error_message(f"Failed to send email: {exc}"),
        ) from exc

    return {"message": f"Sent to {to_email}"}


@router.get("/{invoice_id}/pdf")
def download_pdf(
    invoice_id: int,
    inline: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    invoice = _load_invoice(db, invoice_id, user.id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    pdf_bytes = render_invoice_pdf(invoice, user.profile)
    filename = f"{sanitize_filename(invoice.number)}.pdf"
    disposition = "inline" if inline else "attachment"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'{disposition}; filename="{filename}"'},
    )