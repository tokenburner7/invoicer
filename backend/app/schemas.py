from datetime import date, datetime, timedelta

from pydantic import BaseModel, EmailStr, Field

from app.models import DocumentStatus, DocumentType, InvoiceLineItem
from app.services.money import cents_to_dollars


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str

    model_config = {"from_attributes": True}


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(min_length=8)


class SendInvoiceRequest(BaseModel):
    to_email: EmailStr | None = None
    subject: str | None = None
    message: str = ""


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LineItemCreate(BaseModel):
    description: str
    quantity: float = 1.0
    unit_price: float = 0.0


class LineItemResponse(BaseModel):
    id: int
    description: str
    quantity: float
    unit_price: float
    sort_order: int


class ClientCreate(BaseModel):
    name: str
    email: str = ""
    address: str = ""
    notes: str = ""


class ClientResponse(ClientCreate):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class BusinessProfileUpdate(BaseModel):
    business_name: str = "My Business"
    email: str = ""
    phone: str = ""
    address: str = ""
    tax_rate: float = 0.0
    currency: str = "USD"
    payment_instructions: str = ""
    invoice_prefix: str = "INV"
    quote_prefix: str = "QUO"


class BusinessProfileResponse(BusinessProfileUpdate):
    id: int
    next_invoice_number: int
    next_quote_number: int

    model_config = {"from_attributes": True}


class InvoiceCreate(BaseModel):
    client_id: int
    document_type: DocumentType = DocumentType.invoice
    issue_date: date = Field(default_factory=date.today)
    due_date: date | None = None
    notes: str = ""
    tax_rate: float | None = None
    line_items: list[LineItemCreate]


class InvoiceUpdate(BaseModel):
    client_id: int | None = None
    status: DocumentStatus | None = None
    issue_date: date | None = None
    due_date: date | None = None
    notes: str | None = None
    tax_rate: float | None = None
    line_items: list[LineItemCreate] | None = None


class InvoiceSummary(BaseModel):
    id: int
    number: str
    document_type: DocumentType
    status: DocumentStatus
    issue_date: date
    due_date: date | None
    client_name: str
    total: float
    currency: str
    created_at: datetime

    model_config = {"from_attributes": True}


class InvoiceResponse(BaseModel):
    id: int
    number: str
    document_type: DocumentType
    status: DocumentStatus
    issue_date: date
    due_date: date | None
    notes: str
    tax_rate: float | None
    subtotal: float
    tax_amount: float
    total: float
    currency: str
    client: ClientResponse
    line_items: list[LineItemResponse]
    created_at: datetime


def default_due_date(issue_date: date) -> date:
    return issue_date + timedelta(days=30)


def line_item_to_response(item: InvoiceLineItem) -> LineItemResponse:
    return LineItemResponse(
        id=item.id,
        description=item.description,
        quantity=item.quantity,
        unit_price=cents_to_dollars(item.unit_price_cents),
        sort_order=item.sort_order,
    )