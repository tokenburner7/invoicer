def dollars_to_cents(amount: float) -> int:
    return int(round(amount * 100))


def cents_to_dollars(cents: int) -> float:
    return round(cents / 100, 2)


def line_total_cents(quantity: float, unit_price_cents: int) -> int:
    return int(round(quantity * unit_price_cents))