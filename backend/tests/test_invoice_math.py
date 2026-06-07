from app.models import DocumentType, Invoice, InvoiceLineItem
from app.services.invoice_math import (
    invoice_subtotal,
    invoice_tax_amount,
    invoice_tax_rate,
    invoice_total,
)


def _invoice_with_items(items: list[tuple[float, int]], tax_rate: float | None = None) -> Invoice:
    invoice = Invoice(
        id=1,
        user_id=1,
        client_id=1,
        document_type=DocumentType.invoice,
        number="INV-0001",
        tax_rate=tax_rate,
    )
    invoice.line_items = [
        InvoiceLineItem(
            invoice_id=1,
            description="Item",
            quantity=qty,
            unit_price_cents=price_cents,
            sort_order=i,
        )
        for i, (qty, price_cents) in enumerate(items)
    ]
    return invoice


def test_subtotal_and_tax():
    invoice = _invoice_with_items([(2, 10000)], tax_rate=20)
    assert invoice_subtotal(invoice) == 200.0
    assert invoice_tax_rate(invoice, 0) == 20.0
    assert invoice_tax_amount(invoice, 0) == 40.0
    assert invoice_total(invoice, 0) == 240.0


def test_default_tax_from_profile():
    invoice = _invoice_with_items([(1, 5000)], tax_rate=None)
    assert invoice_tax_rate(invoice, 10) == 10.0
    assert invoice_total(invoice, 10) == 55.0


def test_zero_tax():
    invoice = _invoice_with_items([(3, 1000)])
    assert invoice_tax_amount(invoice, 0) == 0.0
    assert invoice_total(invoice, 0) == 30.0