export function Card({
  children,
  className = "",
  padding = true,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <div
      className={`rounded-[var(--radius)] border border-border-subtle bg-paper ${padding ? "p-6" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export function Paper({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--radius)] bg-paper shadow-[var(--shadow-paper)] ${className}`}
      style={{ boxShadow: "var(--shadow-paper)" }}
    >
      {children}
    </div>
  );
}