import { formatMoney } from "@/lib/money";

export function Money({
  amount,
  currency = "USD",
  className = "",
  emphasis = false,
}: {
  amount: number;
  currency?: string;
  className?: string;
  emphasis?: boolean;
}) {
  return (
    <span
      className={`tabular-nums ${emphasis ? "font-semibold" : ""} ${className}`}
    >
      {formatMoney(amount, currency)}
    </span>
  );
}