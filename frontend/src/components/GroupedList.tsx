import { Paper } from "./ui/Card";

export function GroupedList({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Paper className={`overflow-hidden divide-y divide-border-subtle ${className}`}>
      {children}
    </Paper>
  );
}

export function GroupedListItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}