import html
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models import BusinessProfile, Invoice
from app.services.invoice_math import (
    invoice_subtotal,
    invoice_tax_amount,
    invoice_tax_rate,
    invoice_total,
    line_total_dollars,
)
from app.services.money import cents_to_dollars

DISCLAIMER = (
    "This document is provided for informational purposes only and does not constitute "
    "tax, legal, or accounting advice. Consult a qualified professional for your situation."
)


def _escape(text: str) -> str:
    return html.escape(text).replace("\n", "<br/>")


def _styles():
    styles = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "Title",
            parent=styles["Heading1"],
            fontSize=22,
            textColor=colors.HexColor("#0d9488"),
            spaceAfter=6,
        ),
        "label": ParagraphStyle(
            "Label",
            parent=styles["Normal"],
            fontSize=9,
            textColor=colors.HexColor("#888888"),
            spaceAfter=4,
        ),
        "body": ParagraphStyle("Body", parent=styles["Normal"], fontSize=10, leading=14),
        "right": ParagraphStyle("Right", parent=styles["Normal"], fontSize=10, alignment=2),
        "disclaimer": ParagraphStyle(
            "Disclaimer",
            parent=styles["Normal"],
            fontSize=8,
            textColor=colors.HexColor("#9ca3af"),
            leading=10,
        ),
    }


def render_invoice_pdf(invoice: Invoice, profile: BusinessProfile) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.6 * inch, bottomMargin=0.6 * inch)
    styles = _styles()
    story = []

    document_label = "Invoice" if invoice.document_type.value == "invoice" else "Quote"
    business_lines = [_escape(profile.business_name)]
    if profile.email:
        contact = _escape(profile.email)
        if profile.phone:
            contact += f" · {_escape(profile.phone)}"
        business_lines.append(contact)
    if profile.address:
        business_lines.append(_escape(profile.address))

    header_data = [
        [
            Paragraph("<br/>".join(business_lines), styles["body"]),
            Paragraph(
                f'<font color="#0d9488" size="18"><b>{document_label}</b></font><br/>'
                f"<b>{_escape(invoice.number)}</b><br/>"
                f"Issue date: {invoice.issue_date.strftime('%d %b %Y')}<br/>"
                + (
                    f"Due date: {invoice.due_date.strftime('%d %b %Y')}"
                    if invoice.due_date
                    else ""
                ),
                styles["right"],
            ),
        ]
    ]
    header_table = Table(header_data, colWidths=[3.5 * inch, 3 * inch])
    header_table.setStyle(
        TableStyle([
            ("LINEBELOW", (0, 0), (-1, 0), 2, colors.HexColor("#0d9488")),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 12),
        ])
    )
    story.extend([header_table, Spacer(1, 0.3 * inch)])

    client_lines = [f"<b>{_escape(invoice.client.name)}</b>"]
    if invoice.client.email:
        client_lines.append(_escape(invoice.client.email))
    if invoice.client.address:
        client_lines.append(_escape(invoice.client.address))

    parties = Table(
        [
            [Paragraph("BILL TO", styles["label"]), Paragraph("STATUS", styles["label"])],
            [
                Paragraph("<br/>".join(client_lines), styles["body"]),
                Paragraph(invoice.status.value.capitalize(), styles["body"]),
            ],
        ],
        colWidths=[3.5 * inch, 3 * inch],
    )
    story.extend([parties, Spacer(1, 0.25 * inch)])

    line_rows = [["Description", "Qty", "Unit price", "Amount"]]
    for item in invoice.line_items:
        unit_price = cents_to_dollars(item.unit_price_cents)
        line_rows.append([
            _escape(item.description),
            f"{item.quantity:.2f}",
            f"{profile.currency} {unit_price:.2f}",
            f"{profile.currency} {line_total_dollars(item.quantity, item.unit_price_cents):.2f}",
        ])

    lines_table = Table(line_rows, colWidths=[3.2 * inch, 0.8 * inch, 1.2 * inch, 1.3 * inch])
    lines_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#f0fdfa")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
            ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e5e7eb")),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])
    )
    story.extend([lines_table, Spacer(1, 0.2 * inch)])

    subtotal = invoice_subtotal(invoice)
    tax_rate = invoice_tax_rate(invoice, profile.tax_rate)
    tax_amount = invoice_tax_amount(invoice, profile.tax_rate)
    total = invoice_total(invoice, profile.tax_rate)

    totals_rows = [["Subtotal", f"{profile.currency} {subtotal:.2f}"]]
    if tax_rate > 0:
        totals_rows.append([f"Tax ({tax_rate:.1f}%)", f"{profile.currency} {tax_amount:.2f}"])
    totals_rows.append(["Total", f"{profile.currency} {total:.2f}"])

    totals_table = Table(totals_rows, colWidths=[1.5 * inch, 1.2 * inch], hAlign="RIGHT")
    totals_table.setStyle(
        TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
            ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
            ("TEXTCOLOR", (0, -1), (-1, -1), colors.HexColor("#0d9488")),
            ("LINEABOVE", (0, -1), (-1, -1), 1.5, colors.HexColor("#0d9488")),
            ("TOPPADDING", (0, -1), (-1, -1), 8),
        ])
    )
    story.extend([totals_table])

    if profile.payment_instructions:
        story.extend([
            Spacer(1, 0.3 * inch),
            Paragraph("PAYMENT INSTRUCTIONS", styles["label"]),
            Paragraph(_escape(profile.payment_instructions), styles["body"]),
        ])

    if invoice.notes:
        story.extend([
            Spacer(1, 0.3 * inch),
            Paragraph("NOTES", styles["label"]),
            Paragraph(_escape(invoice.notes), styles["body"]),
        ])

    story.extend([
        Spacer(1, 0.4 * inch),
        Paragraph(DISCLAIMER, styles["disclaimer"]),
    ])

    doc.build(story)
    return buffer.getvalue()