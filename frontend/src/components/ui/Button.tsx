import Link from "next/link";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40",
  secondary:
    "bg-paper text-ink border border-border hover:bg-surface active:scale-[0.98] disabled:opacity-40",
  ghost:
    "text-ink-muted hover:text-ink hover:bg-surface active:scale-[0.98] disabled:opacity-40",
  danger:
    "bg-paper text-red-600 border border-red-200 hover:bg-red-50 active:scale-[0.98] disabled:opacity-40",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  href?: string;
}

function buttonClass(variant: Variant, size: "sm" | "md", className: string) {
  const sizeClass = size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-sm";
  return `inline-flex items-center justify-center rounded-[var(--radius-sm)] font-medium transition-all duration-150 ${variants[variant]} ${sizeClass} ${className}`;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", href, children, ...props }, ref) => {
    const classes = buttonClass(variant, size, className);

    if (href) {
      return (
        <Link href={href} className={classes}>
          {children}
        </Link>
      );
    }

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";