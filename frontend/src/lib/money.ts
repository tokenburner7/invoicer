export function formatMoney(amount: number, currency = "USD", locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Round half-up (matches Python Decimal ROUND_HALF_UP). */
function roundHalfUp(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  return sign * Math.floor(abs + 0.5);
}

/** Match backend dollars_to_cents using string decomposition for stable rounding. */
export function dollarsToCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;

  const negative = amount < 0;
  const abs = Math.abs(amount);
  const [whole, frac = ""] = abs.toFixed(10).replace(/\.?0+$/, "").split(".");
  const fracPadded = (frac + "000").slice(0, 3);
  const base = Number(whole) * 100 + Number(fracPadded.slice(0, 2));
  const roundUp = Number(fracPadded[2] ?? "0") >= 5;
  const cents = base + (roundUp ? 1 : 0);
  return negative ? -cents : cents;
}

export function centsToDollars(cents: number): number {
  return roundHalfUp(cents) / 100;
}

export function lineTotalCents(quantity: number, unitPriceCents: number): number {
  return roundHalfUp(quantity * unitPriceCents);
}

export function invoiceTotals(
  lineItems: { quantity: number; unit_price: number }[],
  taxRate: number,
): { subtotal: number; taxAmount: number; total: number } {
  const subtotalCents = lineItems.reduce(
    (sum, item) => sum + lineTotalCents(item.quantity, dollarsToCents(item.unit_price)),
    0,
  );
  const taxAmountCents = roundHalfUp((subtotalCents * taxRate) / 100);
  return {
    subtotal: centsToDollars(subtotalCents),
    taxAmount: centsToDollars(taxAmountCents),
    total: centsToDollars(subtotalCents + taxAmountCents),
  };
}

export function localToday(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dueDateFromIssue(issueDate: string): string {
  const [y, m, d] = issueDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 30);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, "0");
  const nd = String(date.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

export function resolveDueDate(initial: { due_date: string | null } | undefined, issueDate: string): string {
  if (initial !== undefined) {
    return initial.due_date ?? "";
  }
  return dueDateFromIssue(issueDate);
}