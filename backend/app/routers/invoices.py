from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user
from app.models import BusinessProfile, DocumentType, Invoice, InvoiceLineItem, User
from app.schemas import (
    InvoiceCreate,
    InvoiceResponse,
    InvoiceSummary,
    InvoiceUpdate,
    default_due_date,
    line_item_to_response,
)
from app.services.invoice_math import invoice_subtotal, invoice_tax_amount, invoice_tax_rate, invoice_total
from app.services.money import dollars_to_cents
from app.services.pdf import render_invoice_pdf
from app.services.tenancy import get_owned_client

router = APIRouter(prefix="/invoices", tags=["invoices"])


def _allocate_number(profile: BusinessProfile, document_type: DocumentType) -> str:
    if document_type == DocumentType.invoice:
        number = f"{profile.invoice_prefix}-{profile.next_invoice_number:04d}"
        profile.next_invoice_number += 1
    else:
        number = f"{profile.quote_prefix}-{profile.next_quote_number:04d}"
        profile.next_quote_number += 1
    return number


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
        tax_rate=invoice_tax_rate(invoice, default_tax_rate),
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
    if not payload.line_items:
        raise HTTPException(status_code=400, detail="At least one line item is required")

    get_owned_client(db, user.id, payload.client_id)

    profile = db.query(BusinessProfile).filter(BusinessProfile.user_id == user.id).first()
    number = _allocate_number(profile, payload.document_type)
    due_date = payload.due_date if payload.due_date is not None else default_due_date(payload.issue_date)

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
    invoice = _load_invoice(db, invoice.id, user.id)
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

    for field in ("status", "issue_date", "due_date", "notes", "tax_rate"):
        value = getattr(payload, field)
        if value is not None:
            setattr(invoice, field, value)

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
    filename = f"{invoice.number}.pdf"
    disposition = "inline" if inline else "attachment"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'{disposition}; filename="{filename}"'},
    )