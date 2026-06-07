from decimal import Decimal, ROUND_HALF_UP


def dollars_to_cents(amount: float) -> int:
    cents = (Decimal(str(amount)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return int(cents)


def cents_to_dollars(cents: int) -> float:
    return round(cents / 100, 2)


def line_total_cents(quantity: float, unit_price_cents: int) -> int:
    total = (Decimal(str(quantity)) * unit_price_cents).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return int(total)