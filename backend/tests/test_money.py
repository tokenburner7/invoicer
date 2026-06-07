from app.services.money import dollars_to_cents, line_total_cents


def test_dollars_to_cents_common_amounts():
    assert dollars_to_cents(19.99) == 1999
    assert dollars_to_cents(3.35) == 335
    assert dollars_to_cents(0.01) == 1


def test_dollars_to_cents_float_edge_cases():
    assert dollars_to_cents(2.675) == 268
    assert dollars_to_cents(1.005) == 101


def test_line_total_cents_fractional_quantity():
    assert line_total_cents(1.5, 335) == 503