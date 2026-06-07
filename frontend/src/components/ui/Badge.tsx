const styles: Record<string, string> = {
  draft: "text-ink-muted font-normal",
  sent: "text-ink font-medium",
  paid: "text-ink font-semibold",
};

const dots: Record<string, string> = {
  draft: "bg-ink-faint",
  sent: "bg-ink-muted",
  paid: "bg-ink",
};

export function Badge({ status }: { status: string }) {
  const key = status in styles ? status : "draft";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 text-xs capitalize ${styles[key]}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dots[key]}`} aria-hidden />
      {status}
    </span>
  );
}