from app.models import Invoice
from app.services.money import cents_to_dollars, line_total_cents


def invoice_subtotal_cents(invoice: Invoice) -> int:
    return sum(
        line_total_cents(item.quantity, item.unit_price_cents) for item in invoice.line_items
    )


def invoice_tax_rate(invoice: Invoice, default_tax_rate: float) -> float:
    return invoice.tax_rate if invoice.tax_rate is not None else default_tax_rate


def invoice_tax_amount_cents(invoice: Invoice, default_tax_rate: float) -> int:
    rate = invoice_tax_rate(invoice, default_tax_rate)
    return int(round(invoice_subtotal_cents(invoice) * rate / 100))


def invoice_total_cents(invoice: Invoice, default_tax_rate: float) -> int:
    return invoice_subtotal_cents(invoice) + invoice_tax_amount_cents(invoice, default_tax_rate)


def invoice_subtotal(invoice: Invoice) -> float:
    return cents_to_dollars(invoice_subtotal_cents(invoice))


def invoice_tax_amount(invoice: Invoice, default_tax_rate: float) -> float:
    return cents_to_dollars(invoice_tax_amount_cents(invoice, default_tax_rate))


def invoice_total(invoice: Invoice, default_tax_rate: float) -> float:
    return cents_to_dollars(invoice_total_cents(invoice, default_tax_rate))


def line_total_dollars(quantity: float, unit_price_cents: int) -> float:
    return cents_to_dollars(line_total_cents(quantity, unit_price_cents))