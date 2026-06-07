from datetime import date, datetime, timedelta

from email_validator import EmailNotValidError, validate_email
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import DocumentStatus, DocumentType, InvoiceLineItem
from app.services.money import cents_to_dollars
from app.utils.sanitize import sanitize_email_header


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class UserResponse(BaseModel):
    id: int
    email: str

    model_config = {"from_attributes": True}


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)


class SendInvoiceRequest(BaseModel):
    to_email: EmailStr | None = None
    subject: str | None = Field(default=None, max_length=200)
    message: str = Field(default="", max_length=5000)

    @field_validator("subject")
    @classmethod
    def sanitize_subject(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return sanitize_email_header(value)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


MAX_LINE_ITEMS = 100

class LineItemCreate(BaseModel):
    description: str = Field(min_length=1, max_length=500)
    quantity: float = Field(default=1.0, gt=0, le=1_000_000)
    unit_price: float = Field(default=0.0, ge=0, le=1_000_000)


class LineItemResponse(BaseModel):
    id: int
    description: str
    quantity: float
    unit_price: float
    sort_order: int


class ClientCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: str = ""
    address: str = Field(default="", max_length=5000)
    notes: str = Field(default="", max_length=10000)

    @field_validator("email")
    @classmethod
    def validate_client_email(cls, value: str) -> str:
        if not value.strip():
            return ""
        try:
            validate_email(value.strip(), check_deliverability=False)
        except EmailNotValidError as exc:
            raise ValueError("Invalid email address") from exc
        return value.strip()


class ClientResponse(ClientCreate):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class BusinessProfileUpdate(BaseModel):
    business_name: str = Field(default="My Business", max_length=255)
    email: str = ""
    phone: str = Field(default="", max_length=50)
    address: str = Field(default="", max_length=5000)
    tax_rate: float = Field(default=0.0, ge=0, le=100)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    payment_instructions: str = Field(default="", max_length=10000)
    invoice_prefix: str = Field(default="INV", max_length=20)
    quote_prefix: str = Field(default="QUO", max_length=20)

    @field_validator("email")
    @classmethod
    def validate_business_email(cls, value: str) -> str:
        if not value.strip():
            return ""
        try:
            validate_email(value.strip(), check_deliverability=False)
        except EmailNotValidError as exc:
            raise ValueError("Invalid email address") from exc
        return value.strip()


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
    notes: str = Field(default="", max_length=10000)
    tax_rate: float | None = Field(default=None, ge=0, le=100)
    line_items: list[LineItemCreate] = Field(min_length=1, max_length=MAX_LINE_ITEMS)


class InvoiceUpdate(BaseModel):
    client_id: int | None = None
    status: DocumentStatus | None = None
    issue_date: date | None = None
    due_date: date | None = None
    notes: str | None = Field(default=None, max_length=10000)
    tax_rate: float | None = Field(default=None, ge=0, le=100)
    line_items: list[LineItemCreate] | None = Field(default=None, max_length=MAX_LINE_ITEMS)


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