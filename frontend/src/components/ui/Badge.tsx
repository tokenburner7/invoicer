const styles: Record<string, string> = {
  draft: "bg-surface text-ink-muted",
  sent: "bg-blue-50 text-blue-700",
  paid: "bg-green-50 text-green-700",
};

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status] ?? styles.draft}`}
    >
      {status}
    </span>
  );
}